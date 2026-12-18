/**
 * Teams, Finally: every Forge function the manifest points at lives here.
 *
 *  - resolver           : backend for the global page and the issue panel (runs per user request)
 *  - onIssueEvent       : product trigger for issue created / updated (re-indexes when the Team field changes)
 *  - onSweep            : scheduled trigger every 5 minutes (back-fill, catch-up, membership changes)
 *  - action*            : Rovo agent actions, also exposed as MCP tools
 */
import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';
import { kvs } from '@forge/kvs';
import { refreshTeams, loadTeamCache } from './lib/teams';
import { indexIssue, sweep, getSettings } from './lib/indexer';
import { pulseForUser, myTeamsWork, teamWorkload, teamByName, rebalancePlanForTeam } from './lib/pulse';
import { listProjects, loadSample, removeSample } from './lib/sample';
import { getIssue, getTeamFieldId, userHasPermission } from './lib/jira';
import { teamIdFromAri, jqlString, PROPERTY_KEY, isBotLike, rankAssignees } from './lib/logic';

const resolver = new Resolver();

/** Wraps a resolver so the UI always receives either data or { error } (never an unhandled crash). */
const safe = (fn) => async (req) => {
  try {
    return await fn(req);
  } catch (e) {
    console.error(e);
    return { error: e.message || String(e) };
  }
};

/** Drops the signed-in user's cached Workload numbers after anything that changes them. */
async function clearPulseCache(req) {
  await kvs.delete(`pulse:cache:${req.context.accountId}`).catch(() => null);
}

async function isAdmin() {
  return userHasPermission(api.asUser(), 'ADMINISTER');
}

// ---------------------------------------------------------------- global page

resolver.define(
  'bootstrap',
  safe(async (req) => {
    const accountId = req.context.accountId;
    const lastSync = await kvs.get('sync:last');
    const knownTeams = (await kvs.get('teams:index')) || [];
    const firstRun = !lastSync || knownTeams.length === 0;
    let sync = { skipped: true, lastSync: lastSync || null };
    // Only the very first visit waits for a team sync; later visits load instantly from the cache
    // and the page refreshes teams in the background (see refreshTeamsIfDue).
    if (firstRun) {
      try {
        sync = await refreshTeams(accountId, { force: true, cloudId: req.context.cloudId });
        // Keep the first visit well inside the resolver time limit; the 5-minute sweep indexes the rest.
        await sweep({ budget: 20, teams: Object.keys(await loadTeamCache()) });
      } catch (e) {
        sync = { error: e.message };
      }
    }
    const syncDue = !firstRun && (!lastSync || Date.now() - Date.parse(lastSync) > 10 * 60 * 1000);
    const [admin, settings, teamFieldId, lastSweep, sample] = await Promise.all([
      isAdmin().catch(() => false),
      getSettings(),
      getTeamFieldId(api.asApp()).catch(() => null),
      kvs.get('sweep:last'),
      kvs.get('sample:last'),
    ]);
    return { accountId, isAdmin: admin, firstRun, syncDue, sync, settings, teamFieldId, lastSweep: lastSweep || null, sample: sample || null };
  })
);

/** Background refresh the page triggers after it has rendered (throttled to every 10 minutes). */
resolver.define(
  'refreshTeamsIfDue',
  safe(async (req) => {
    const sync = await refreshTeams(req.context.accountId, { cloudId: req.context.cloudId });
    if (sync.skipped) return sync;
    const stats = await sweep({ budget: 30, teams: sync.changedTeams || [] });
    return { ...sync, reindexed: stats.membershipReindexed + stats.backfilled + stats.caughtUp };
  })
);

resolver.define(
  'syncTeams',
  safe(async (req) => {
    const sync = await refreshTeams(req.context.accountId, { force: true, cloudId: req.context.cloudId });
    // A manual sync rebuilds the index straight away (up to 60 work items) for every synced team,
    // so results are correct without waiting for the 5-minute background sweep.
    const syncedTeams = Object.keys(await loadTeamCache());
    const stats = await sweep({ budget: 60, teams: syncedTeams });
    await clearPulseCache(req);
    return { ...sync, reindexed: stats.membershipReindexed + stats.backfilled + stats.caughtUp };
  })
);

resolver.define(
  'listTeams',
  safe(async (req) => {
    const cache = await loadTeamCache();
    const mine = new Set((await kvs.get(`user:${req.context.accountId}:teams`)) || []);
    return Object.values(cache)
      .map((t) => ({
        id: t.id,
        name: t.name,
        memberCount: Array.isArray(t.members) ? t.members.length : null,
        refreshedAt: t.refreshedAt || null,
        isMine: mine.has(t.id),
      }))
      .sort((a, b) => Number(b.isMine) - Number(a.isMine) || a.name.localeCompare(b.name));
  })
);

resolver.define(
  'getPulse',
  safe(async (req) => {
    // Per-user cache for 3 minutes so revisiting the page is instant; Refresh always recomputes.
    const accountId = req.context.accountId;
    const key = `pulse:cache:${accountId}`;
    const force = Boolean(req.payload && req.payload.force);
    if (!force) {
      const cached = await kvs.get(key);
      if (cached && cached.generatedAt && Date.now() - Date.parse(cached.generatedAt) < 3 * 60 * 1000) {
        return { ...cached, cached: true };
      }
    }
    const fresh = await pulseForUser(api.asUser(), accountId);
    await kvs.set(key, fresh);
    return fresh;
  })
);

resolver.define(
  'getMyTeamsWork',
  safe(async () => myTeamsWork(api.asUser()))
);

resolver.define(
  'listProjects',
  safe(async () => listProjects())
);

resolver.define(
  'loadSample',
  safe(async (req) => {
    if (!(await isAdmin())) return { error: 'Only Jira admins can load sample data.' };
    if (!req.payload || !req.payload.projectKey) return { error: 'Pick a project first.' };
    await clearPulseCache(req);
    return loadSample(req.context.accountId, req.payload.projectKey);
  })
);

resolver.define(
  'removeSample',
  safe(async (req) => {
    if (!(await isAdmin())) return { error: 'Only Jira admins can remove sample data.' };
    await clearPulseCache(req);
    return removeSample();
  })
);

resolver.define(
  'saveSettings',
  safe(async (req) => {
    if (!(await isAdmin())) return { error: 'Only Jira admins can change notification settings.' };
    const next = { ...(await getSettings()), notify: Boolean(req.payload && req.payload.notify) };
    await kvs.set('settings', next);
    return next;
  })
);

// ---------------------------------------------------------------- rebalance (Workload tab + Rovo)

/** Assigns one work item as the signed-in user (Jira checks the user's Assign permission itself). */
async function assignAsUser(issueKey, accountId) {
  const res = await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}/assignee`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ accountId }),
  });
  if (!res.ok) {
    const detail = (await res.text().catch(() => '')).slice(0, 160);
    throw new Error(`Could not assign ${issueKey} (${res.status}) ${detail}`);
  }
}

/**
 * Re-computes the plan on the server (never trusts the client's list) and applies only the moves
 * whose keys the user confirmed.
 */
async function applyRebalanceForTeam(team, confirmedKeys) {
  const plan = await rebalancePlanForTeam(api.asUser(), team);
  const wanted = confirmedKeys ? new Set(confirmedKeys) : null;
  const applied = [];
  const failed = [];
  for (const move of plan.moves) {
    if (wanted && !wanted.has(move.key)) continue;
    try {
      await assignAsUser(move.key, move.to.accountId);
      applied.push(move);
    } catch (e) {
      failed.push({ ...move, error: e.message });
    }
  }
  return { teamName: team.name, applied, failed };
}

resolver.define(
  'getRebalancePlan',
  safe(async (req) => {
    const cache = await loadTeamCache();
    const team = cache[req.payload && req.payload.teamId];
    if (!team) return { error: 'Unknown team. Sync teams and try again.' };
    return rebalancePlanForTeam(api.asUser(), team);
  })
);

resolver.define(
  'applyRebalance',
  safe(async (req) => {
    const cache = await loadTeamCache();
    const team = cache[req.payload && req.payload.teamId];
    if (!team) return { error: 'Unknown team. Sync teams and try again.' };
    const keys = (req.payload && req.payload.keys) || [];
    if (!keys.length) return { error: 'Nothing selected to move.' };
    const result = await applyRebalanceForTeam(team, keys);
    await clearPulseCache(req);
    return result;
  })
);

// ---------------------------------------------------------------- who should take this? (issue panel + Rovo)

/** Open-work count per person (as the signed-in user, so only visible work is counted). */
async function openLoads(accountIds) {
  const loads = {};
  for (let i = 0; i < accountIds.length; i += 5) {
    await Promise.all(
      accountIds.slice(i, i + 5).map(async (id) => {
        const res = await api.asUser().requestJira(route`/rest/api/3/search/approximate-count`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jql: `assignee = ${jqlString(id)} AND statusCategory != Done` }),
        });
        loads[id] = res.ok ? (await res.json()).count || 0 : 0;
      })
    );
  }
  return loads;
}

/** Ranks the members of the issue's teams by current open work. */
async function assigneeSuggestion(issueKey) {
  const view = await issueTeamsView(issueKey);
  const issue = await getIssue(api.asUser(), issueKey, null);
  const currentId = issue.fields.assignee ? issue.fields.assignee.accountId : null;
  const seen = new Map();
  for (const team of view.teams) {
    for (const m of team.members) {
      if (isBotLike(m)) continue;
      if (!seen.has(m.accountId)) seen.set(m.accountId, { accountId: m.accountId, name: m.name, teams: [] });
      seen.get(m.accountId).teams.push(team.name);
    }
  }
  const candidates = [...seen.values()].slice(0, 20);
  const ranked = rankAssignees(candidates, await openLoads(candidates.map((c) => c.accountId)), currentId);
  return {
    issueKey: view.issueKey,
    currentAssignee: issue.fields.assignee ? { accountId: currentId, name: issue.fields.assignee.displayName } : null,
    suggestions: ranked.slice(0, 5),
    canAssign: await userHasPermission(api.asUser(), 'ASSIGN_ISSUES', view.issueKey).catch(() => false),
  };
}

resolver.define(
  'getAssigneeSuggestion',
  safe(async (req) => {
    const key = contextIssueKey(req);
    if (!key) return { error: 'No work item in context.' };
    return assigneeSuggestion(key);
  })
);

resolver.define(
  'assignSuggested',
  safe(async (req) => {
    const key = contextIssueKey(req);
    if (!key) return { error: 'No work item in context.' };
    const target = req.payload && req.payload.accountId;
    const current = await assigneeSuggestion(key);
    if (!current.suggestions.some((s) => s.accountId === target)) {
      return { error: 'That person is not on a team for this work item.' };
    }
    await assignAsUser(current.issueKey, target);
    await clearPulseCache(req);
    return assigneeSuggestion(key);
  })
);

// ---------------------------------------------------------------- issue panel

/** Builds everything the issue panel shows for the issue in the current context. */
async function issueTeamsView(issueKey) {
  const user = api.asUser();
  const teamFieldId = await getTeamFieldId(api.asApp());
  // Reading as the user doubles as a permission check: it fails if they cannot see the issue.
  const issue = await getIssue(user, issueKey, teamFieldId);
  const doc = (issue.properties && issue.properties[PROPERTY_KEY]) || {};
  const raw = teamFieldId ? issue.fields[teamFieldId] : null;
  const primaryTeam = raw && raw.id ? { id: teamIdFromAri(raw.id), name: raw.name || raw.title } : null;
  const alsoInvolves = doc.alsoInvolves || [];
  const cache = await loadTeamCache();
  const teamRefs = [primaryTeam, ...alsoInvolves].filter(Boolean);
  const teams = teamRefs.map((t) => {
    const cached = cache[t.id];
    return {
      id: t.id,
      name: (cached && cached.name) || t.name,
      members: (cached && cached.members) || [],
      membersKnown: Boolean(cached && Array.isArray(cached.members)),
    };
  });
  const canEdit = await userHasPermission(user, 'EDIT_ISSUES', issue.key).catch(() => false);
  const options = Object.values(cache)
    .filter((t) => !primaryTeam || t.id !== primaryTeam.id)
    .map((t) => ({ id: t.id, name: t.name }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return {
    issueKey: issue.key,
    primaryTeam,
    alsoInvolves,
    teams,
    options,
    canEdit,
    needsSync: teams.some((t) => !t.membersKnown),
    jql: {
      myTeams: 'teamMember = currentUser() AND statusCategory != Done',
      thisTicketTeams: teams.length ? teams.map((t) => `teamId = ${jqlString(t.id)}`).join(' OR ') : '',
    },
  };
}

function contextIssueKey(req) {
  const ext = req.context.extension || {};
  return (ext.issue && (ext.issue.key || ext.issue.id)) || null;
}

resolver.define(
  'getIssueTeams',
  safe(async (req) => {
    const key = contextIssueKey(req);
    if (!key) return { error: 'No work item in context.' };
    return issueTeamsView(key);
  })
);

resolver.define(
  'saveAlsoInvolves',
  safe(async (req) => {
    const key = contextIssueKey(req);
    if (!key) return { error: 'No work item in context.' };
    if (!(await userHasPermission(api.asUser(), 'EDIT_ISSUES', key))) {
      return { error: 'You need permission to edit this work item.' };
    }
    const cache = await loadTeamCache();
    const ids = [...new Set(((req.payload && req.payload.teamIds) || []).map(teamIdFromAri))];
    const alsoInvolves = ids.filter((id) => cache[id]).map((id) => ({ id, name: cache[id].name }));
    const result = await indexIssue(key, { alsoInvolves, notify: true, actorAccountId: req.context.accountId, cache });
    await clearPulseCache(req);
    return { ...(await issueTeamsView(key)), notified: result.notified || 0, notifyChannel: result.notifyChannel || null };
  })
);

export const resolverHandler = resolver.getDefinitions();
export { resolverHandler as resolver };

// ---------------------------------------------------------------- background jobs

/** Product trigger: issue created or updated (events caused by this app are filtered out). */
export async function onIssueEvent(event) {
  try {
    const key = event.issue && (event.issue.key || event.issue.id);
    if (!key) return;
    const isCreate = event.eventType === 'avi:jira:created:issue';
    if (!isCreate) {
      const teamFieldId = await getTeamFieldId(api.asApp());
      const items = (event.changelog && event.changelog.items) || [];
      const teamChanged = items.some((item) => item.fieldId === teamFieldId || /^team$/i.test(item.field || ''));
      if (!teamChanged) return;
    }
    await indexIssue(key, { notify: true, actorAccountId: event.atlassianId });
  } catch (e) {
    console.error(`onIssueEvent failed: ${e.message}`);
  }
}

/** Scheduled trigger: every five minutes. */
export async function onSweep() {
  try {
    const stats = await sweep({ budget: 150 });
    console.log(`Sweep done: ${JSON.stringify(stats)}`);
  } catch (e) {
    console.error(`Sweep failed: ${e.message}`);
  }
}

// ---------------------------------------------------------------- Rovo actions / MCP tools

/** Site URL for links in agent answers (cached). */
async function siteUrl() {
  const cached = await kvs.get('cfg:baseUrl');
  if (cached) return cached;
  const res = await api.asApp().requestJira(route`/rest/api/3/serverInfo`);
  const data = await res.json();
  if (data.baseUrl) await kvs.set('cfg:baseUrl', data.baseUrl);
  return data.baseUrl || '';
}

function accountIdFrom(payload, context) {
  return (
    (context && context.principal && context.principal.accountId) ||
    (context && context.accountId) ||
    (payload && payload.context && payload.context.accountId) ||
    null
  );
}

function searchLink(base, jql) {
  return `${base}/issues/?jql=${encodeURIComponent(jql)}`;
}

async function knownTeamNames() {
  return Object.values(await loadTeamCache()).map((t) => t.name).sort();
}

/** Action: workload for one team. Input: teamName. */
export async function actionTeamWorkload(payload) {
  try {
    const team = await teamByName(payload && payload.teamName);
    if (!team) {
      return { found: false, message: `No team called "${payload && payload.teamName}". Known teams: ${(await knownTeamNames()).join(', ')}` };
    }
    const base = await siteUrl();
    const w = await teamWorkload(api.asUser(), team);
    return {
      team: w.name,
      openWorkItems: w.open,
      overdue: w.overdue,
      unassigned: w.unassigned,
      perPerson: w.people.map((p) => `${p.name}: ${p.open}`),
      rebalanceSuggestion: w.hint ? `Move about ${w.hint.move} items from ${w.hint.from.name} (${w.hint.from.open}) to ${w.hint.to.name} (${w.hint.to.open}).` : 'Workload is reasonably even.',
      examples: w.sample.map((i) => ({ key: i.key, summary: i.summary, assignee: i.assignee || 'Unassigned', due: i.duedate, url: `${base}/browse/${i.key}` })),
      searchUrl: searchLink(base, w.jql),
      note: 'Counts are exact results of a Jira search, not estimates.',
    };
  } catch (e) {
    return { error: e.message };
  }
}

/** Action: open work for every team the user belongs to. Input: limit (optional). */
export async function actionMyTeamsWork(payload) {
  try {
    const limit = Math.min(50, Math.max(1, Number((payload && payload.limit) || 20)));
    const base = await siteUrl();
    const result = await myTeamsWork(api.asUser(), limit);
    return {
      count: result.issues.length,
      items: result.issues.map((i) => ({ ...i, url: `${base}/browse/${i.key}` })),
      searchUrl: searchLink(base, result.jql),
      jql: result.jql,
    };
  } catch (e) {
    return { error: e.message };
  }
}

/** Action: rank the user's teams (and other active teams) by workload pressure. */
export async function actionOverloadedTeams(payload, context) {
  try {
    const accountId = accountIdFrom(payload, context);
    const base = await siteUrl();
    const pulse = await pulseForUser(api.asUser(), accountId, { limit: 10 });
    const ranked = [...pulse.teams].sort((a, b) => (b.pressure ?? -1) - (a.pressure ?? -1));
    return {
      teams: ranked.map((t) => ({
        team: t.name,
        yourTeam: Boolean(t.isMine),
        pressureScore: t.pressure === null ? 'n/a: this team has no members in Atlassian Teams' : t.pressure,
        open: t.open,
        overdue: t.overdue,
        unassigned: t.unassigned,
        busiestPerson: t.busiest ? `${t.busiest.name} (${t.busiest.open})` : null,
        rebalanceSuggestion: t.hint ? `Move about ${t.hint.move} from ${t.hint.from.name} to ${t.hint.to.name}` : null,
        searchUrl: searchLink(base, t.jql),
      })),
      note: 'pressureScore weighs open, overdue (x3) and unassigned (x2) work per team member. Counts are exact.',
    };
  } catch (e) {
    return { error: e.message };
  }
}

/** Action: who is on a team. Input: teamName. */
export async function actionTeamMembers(payload) {
  try {
    const team = await teamByName(payload && payload.teamName);
    if (!team) {
      return { found: false, message: `No team called "${payload && payload.teamName}". Known teams: ${(await knownTeamNames()).join(', ')}` };
    }
    return {
      team: team.name,
      memberCount: (team.members || []).length,
      members: (team.members || []).map((m) => m.name),
      lastRefreshed: team.refreshedAt,
    };
  } catch (e) {
    return { error: e.message };
  }
}

/** Action: suggest how to even out one team's workload (read-only). Input: teamName. */
export async function actionSuggestRebalance(payload) {
  try {
    const team = await teamByName(payload && payload.teamName);
    if (!team) return { found: false, message: `No team called "${payload && payload.teamName}". Known teams: ${(await knownTeamNames()).join(', ')}` };
    const base = await siteUrl();
    const plan = await rebalancePlanForTeam(api.asUser(), team);
    return {
      team: team.name,
      suggestedMoves: plan.moves.map((m) => ({ key: m.key, summary: m.summary, from: m.from.name, to: m.to.name, url: `${base}/browse/${m.key}` })),
      before: plan.before.map((p) => `${p.name}: ${p.open}`),
      after: plan.after.map((p) => `${p.name}: ${p.open}`),
      note: plan.moves.length ? 'Ask the user to confirm before applying these moves with apply-rebalance.' : 'The team is already balanced.',
    };
  } catch (e) {
    return { error: e.message };
  }
}

/** Action: apply the suggested moves for one team, as the user (UPDATE). Input: teamName. */
export async function actionApplyRebalance(payload) {
  try {
    const team = await teamByName(payload && payload.teamName);
    if (!team) return { found: false, message: `No team called "${payload && payload.teamName}".` };
    const result = await applyRebalanceForTeam(team, null);
    return {
      team: team.name,
      moved: result.applied.map((m) => `${m.key} ${m.from.name} → ${m.to.name}`),
      failed: result.failed.map((m) => `${m.key}: ${m.error}`),
    };
  } catch (e) {
    return { error: e.message };
  }
}

/** Action: who on the work item's teams has the least open work. Input: issueKey. */
export async function actionSuggestAssignee(payload) {
  try {
    const key = (payload && (payload.issueKey || (payload.context && payload.context.jira && payload.context.jira.issueKey))) || null;
    if (!key) return { error: 'Which work item? Give an issue key such as PROC-151.' };
    const s = await assigneeSuggestion(String(key).toUpperCase());
    return {
      issueKey: s.issueKey,
      currentAssignee: s.currentAssignee ? s.currentAssignee.name : 'Unassigned',
      bestFit: s.suggestions[0] ? `${s.suggestions[0].name} (${s.suggestions[0].open} open)` : null,
      ranked: s.suggestions.map((x) => `${x.name}: ${x.open} open (${x.teams.join(', ')})`),
    };
  } catch (e) {
    return { error: e.message };
  }
}
