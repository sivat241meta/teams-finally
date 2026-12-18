/**
 * One-click sample data for demos and judges.
 *
 * Creates 15 work items in a project the admin picks, spread over three real teams from the site,
 * with a deliberately uneven workload (one overloaded person, some unassigned and overdue work, some
 * items that involve two teams). Everything is labelled `teams-finally-sample` so it can be removed.
 */
import api, { route } from '@forge/api';
import { kvs } from '@forge/kvs';
import { getTeamFieldId } from './jira';
import { indexIssue } from './indexer';
import { loadTeamCache, cachedUserTeamIds } from './teams';
import { isBotLike } from './logic';

export const SAMPLE_LABEL = 'teams-finally-sample';

// [summary, teamSlot, assigneeSlot (index into team members, null = unassigned), dueInDays, alsoInvolvesSlot]
const PLAN = [
  ['Renew SSL certificates for the customer portal', 0, 0, -3, null],
  ['Fix timeout on the expense approval screen', 0, 0, -1, null],
  ['Update the new-joiner laptop checklist', 0, 0, 4, null],
  ['Review access for contractors leaving this month', 0, 0, 6, 2],
  ['Document the incident review process', 0, 1, 9, null],
  ['Triage backlog of support emails', 0, null, 2, null],
  ['Prepare quarterly service health report', 0, null, 12, null],
  ['Design refreshed onboarding portal page', 1, 0, 5, 0],
  ['Accessibility fixes for the request form', 1, 0, -2, null],
  ['Translate help-centre articles to Spanish', 1, 1, 10, null],
  ['Plan the 2027 roadmap workshop', 1, null, 14, null],
  ['Clean up unused dashboard widgets', 1, null, 8, 0],
  ['Review the vendor data-processing agreement', 2, 0, 3, null],
  ['Update the remote-work policy page', 2, 1, 15, 1],
  ['Answer audit questions about ticket retention', 2, null, -4, null],
];

function isoDay(offsetDays) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

/** Projects where the signed-in user can create work items. */
export async function listProjects() {
  const res = await api.asUser().requestJira(route`/rest/api/3/project/search?action=create&maxResults=50&orderBy=name`);
  if (!res.ok) throw new Error(`Listing projects failed (${res.status})`);
  const data = await res.json();
  return (data.values || []).map((p) => ({ key: p.key, name: p.name, type: p.projectTypeKey }));
}

/**
 * Picks three teams for the demo, preferring teams that make the story clear:
 *  - the signed-in user's own teams first,
 *  - at least 2 real (non-bot) people, ideally 3-8,
 *  - a name no other team uses (so `teamName = "..."` counts are exact),
 *  - clearly different people from the teams already picked.
 */
async function pickTeams(accountId) {
  const cache = await loadTeamCache();
  const mine = await cachedUserTeamIds(accountId);
  const nameCount = {};
  Object.values(cache).forEach((t) => {
    const key = String(t.name || '').toLowerCase();
    nameCount[key] = (nameCount[key] || 0) + 1;
  });
  const people = (t) => (Array.isArray(t.members) ? t.members.filter((m) => !isBotLike(m)) : []);
  const candidates = Object.values(cache)
    .filter((t) => t && t.name && people(t).length >= 2 && nameCount[String(t.name).toLowerCase()] === 1)
    .map((t) => ({ ...t, members: people(t) }))
    .sort((a, b) => {
      const mineDiff = Number(mine.includes(b.id)) - Number(mine.includes(a.id));
      if (mineDiff) return mineDiff;
      const fit = (t) => (t.members.length >= 3 && t.members.length <= 8 ? 0 : 1);
      return fit(a) - fit(b) || a.members.length - b.members.length || a.name.localeCompare(b.name);
    });
  const overlap = (a, b) => {
    const setA = new Set(a.members.map((m) => m.accountId));
    const shared = b.members.filter((m) => setA.has(m.accountId)).length;
    return shared / Math.min(a.members.length, b.members.length);
  };
  const picked = [];
  for (const team of candidates) {
    if (picked.length === 3) break;
    if (picked.every((p) => overlap(p, team) < 0.6)) picked.push(team);
  }
  // Fall back to any remaining candidates if the site has few distinct teams.
  for (const team of candidates) {
    if (picked.length === 3) break;
    if (!picked.includes(team)) picked.push(team);
  }
  return { teams: picked, mine };
}

async function issueTypeFor(projectKey) {
  const res = await api.asUser().requestJira(route`/rest/api/3/issue/createmeta/${projectKey}/issuetypes`);
  if (!res.ok) throw new Error(`Reading issue types failed (${res.status})`);
  const data = await res.json();
  const types = (data.issueTypes || data.values || []).filter((t) => !t.subtask);
  const preferred = types.find((t) => /^(task|service request|request)$/i.test(t.name)) || types[0];
  if (!preferred) throw new Error(`No usable work type in ${projectKey}`);
  return preferred.id;
}

/** Bulk-creates issues; returns [{ ok, key, error }] in the same order as `issueUpdates`. */
async function bulkCreate(issueUpdates) {
  const res = await api.asUser().requestJira(route`/rest/api/3/issue/bulk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ issueUpdates }),
  });
  const data = await res.json();
  const results = issueUpdates.map(() => ({ ok: false }));
  (data.issues || []).forEach((created, i) => {
    // The API returns created issues in order, skipping failed elements; map errors by failedElementNumber.
    results[i] = { ok: true, key: created.key };
  });
  if ((data.errors || []).length) {
    // Rebuild the mapping precisely when some elements failed.
    const failed = new Map(data.errors.map((e) => [e.failedElementNumber, e]));
    let createdIndex = 0;
    for (let i = 0; i < issueUpdates.length; i += 1) {
      if (failed.has(i)) {
        const err = failed.get(i);
        results[i] = { ok: false, error: JSON.stringify((err.elementErrors && err.elementErrors.errors) || err).slice(0, 200) };
      } else {
        results[i] = { ok: true, key: data.issues[createdIndex].key };
        createdIndex += 1;
      }
    }
  }
  return results;
}

/**
 * Creates the sample work items and indexes them.
 * @returns { created: [...], expected: {...}, warnings: [...] }
 */
export async function loadSample(accountId, projectKey) {
  const { teams, mine } = await pickTeams(accountId);
  if (teams.length < 2) {
    throw new Error('Need at least 2 teams with 2+ members. Open "Sync teams" first, or create teams at home.atlassian.com.');
  }
  while (teams.length < 3) teams.push(teams[teams.length - 1]);
  const teamFieldId = await getTeamFieldId(api.asUser());
  const issueTypeId = await issueTypeFor(projectKey);
  const warnings = [];

  const build = (row, { withTeam, withAssignee }) => {
    const [summary, teamSlot, assigneeSlot, due] = row;
    const team = teams[teamSlot];
    const fields = {
      project: { key: projectKey },
      issuetype: { id: issueTypeId },
      summary,
      labels: [SAMPLE_LABEL],
      duedate: isoDay(due),
    };
    if (withTeam && teamFieldId) fields[teamFieldId] = team.id;
    if (withAssignee && assigneeSlot !== null && team.members[assigneeSlot]) {
      fields.assignee = { accountId: team.members[assigneeSlot].accountId };
    }
    return { fields };
  };

  // Try the richest version first, then fall back field by field for items Jira rejects
  // (for example when the Team field is not on the project's create screen).
  let results = await bulkCreate(PLAN.map((row) => build(row, { withTeam: true, withAssignee: true })));
  const attempts = [
    { withTeam: true, withAssignee: false },
    { withTeam: false, withAssignee: true },
    { withTeam: false, withAssignee: false },
  ];
  const teamFieldUsed = PLAN.map(() => true);
  for (const attempt of attempts) {
    const retry = results.map((r, i) => (r.ok ? null : i)).filter((i) => i !== null);
    if (!retry.length) break;
    const retried = await bulkCreate(retry.map((i) => build(PLAN[i], attempt)));
    retry.forEach((planIndex, j) => {
      if (retried[j].ok) {
        results[planIndex] = retried[j];
        teamFieldUsed[planIndex] = attempt.withTeam;
      }
    });
  }
  if (results.some((r) => !r.ok)) warnings.push(`${results.filter((r) => !r.ok).length} items could not be created: ${results.find((r) => !r.ok).error}`);
  if (teamFieldUsed.some((used, i) => results[i].ok && !used)) {
    warnings.push('The Team field is not on this project\'s create screen, so some teams were recorded as "Also involves" instead.');
  }

  // Index every created item (as the app); add "Also involves" teams where the plan says so.
  const created = [];
  const cache = await loadTeamCache();
  await Promise.all(
    PLAN.map(async (row, i) => {
      if (!results[i].ok) return;
      const team = teams[row[1]];
      const extra = row[4] !== null ? teams[row[4]] : null;
      const also = [];
      if (!teamFieldUsed[i]) also.push({ id: team.id, name: team.name });
      if (extra && extra.id !== team.id) also.push({ id: extra.id, name: extra.name });
      // Some projects give new work items a default assignee (often the project lead). The plan wants
      // some items unassigned, so clear the assignee explicitly (skipped where unassigned work isn't allowed).
      if (row[2] === null) {
        await api
          .asUser()
          .requestJira(route`/rest/api/3/issue/${results[i].key}/assignee`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ accountId: null }),
          })
          .catch(() => null);
      }
      await indexIssue(results[i].key, { alsoInvolves: also, cache, notify: false });
      created.push({ key: results[i].key, summary: row[0], teams: [team.name, ...(extra && extra.id !== team.id ? [extra.name] : [])] });
    })
  );

  // Expected numbers for JUDGES.md, computed from what we just created.
  const myTeamIds = new Set(mine);
  const inMyTeams = PLAN.filter((row, i) => {
    if (!results[i].ok) return false;
    const ids = [teams[row[1]].id, ...(row[4] !== null ? [teams[row[4]].id] : [])];
    return ids.some((id) => myTeamIds.has(id));
  }).length;
  const perTeam = teams.map((t, slot) => ({
    name: t.name,
    items: PLAN.filter((row, i) => results[i].ok && (row[1] === slot || (row[4] !== null && teams[row[4]].id === t.id && teams[row[1]].id !== t.id))).length,
  }));
  const expected = {
    jql: `teamMember = currentUser() AND labels = ${SAMPLE_LABEL}`,
    myTeamsCount: inMyTeams,
    multiTeamJql: `teamCount > 1 AND labels = ${SAMPLE_LABEL}`,
    multiTeamCount: PLAN.filter((row, i) => results[i].ok && row[4] !== null && teams[row[4]].id !== teams[row[1]].id).length,
    perTeam,
    busiest: `${teams[0].members[0].name} (${teams[0].name})`,
  };
  await kvs.set('sample:last', { projectKey, created: created.map((c) => c.key), expected, at: new Date().toISOString() });
  return { created: created.sort((a, b) => a.key.localeCompare(b.key, undefined, { numeric: true })), expected, warnings, teams: teams.map((t) => t.name) };
}

/** Deletes every sample work item (only ones with our label). */
export async function removeSample() {
  const res = await api.asUser().requestJira(route`/rest/api/3/search/jql`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jql: `labels = ${SAMPLE_LABEL}`, maxResults: 100, fields: ['summary'] }),
  });
  const data = await res.json();
  let removed = 0;
  const issues = data.issues || [];
  // Delete five at a time so cleanup finishes in a few seconds.
  for (let i = 0; i < issues.length; i += 5) {
    const results = await Promise.all(
      issues.slice(i, i + 5).map((issue) => api.asUser().requestJira(route`/rest/api/3/issue/${issue.key}`, { method: 'DELETE' }))
    );
    removed += results.filter((r) => r.ok).length;
  }
  await kvs.delete('sample:last');
  return { removed };
}
