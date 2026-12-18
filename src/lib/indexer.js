/**
 * The indexer keeps the `teamsFinally` issue property up to date.
 * Jira indexes that property (see manifest.yml), which is what makes these JQL searches work:
 *   teamMember = currentUser()     teamName = "Legal"     teamCount > 1     teamId = "<uuid>"
 *
 * It runs as the app (api.asApp()) because it is called from background jobs.
 */
import api from '@forge/api';
import { kvs } from '@forge/kvs';
import { buildIndexDoc, addedTeamIds, teamIdFromAri, PROPERTY_KEY, jqlString, isBotLike } from './logic';
import { getIssue, getTeamFieldId, setIndexProperty, notifyUsers, postMentionComment, searchIssues, jqlFieldRef } from './jira';
import { loadTeamCache, rememberTeams } from './teams';

export async function getSettings() {
  return { notify: true, ...((await kvs.get('settings')) || {}) };
}

/**
 * Re-computes and stores the index for one issue.
 *
 * @param {string} issueIdOrKey
 * @param {object} opts
 *   - alsoInvolves: replace the "Also involves" teams with this list (from the issue panel)
 *   - notify: email members of teams that were just added (default false)
 *   - actorAccountId: the person who made the change (never emailed about their own change)
 *   - cache: optional pre-loaded team cache (saves storage reads during bulk work)
 */
export async function indexIssue(issueIdOrKey, opts = {}) {
  const app = api.asApp();
  const teamFieldId = await getTeamFieldId(app);
  const issue = await getIssue(app, issueIdOrKey, teamFieldId);
  const previous = (issue.properties && issue.properties[PROPERTY_KEY]) || null;

  const rawTeam = teamFieldId ? issue.fields[teamFieldId] : null;
  const primaryTeam = rawTeam && rawTeam.id ? { id: teamIdFromAri(rawTeam.id), name: rawTeam.name || rawTeam.title } : null;
  const alsoInvolves = opts.alsoInvolves !== undefined ? opts.alsoInvolves : (previous && previous.alsoInvolves) || [];

  // Nothing to do for issues that never had a team and still have none.
  if (!primaryTeam && !alsoInvolves.length && !previous) return { key: issue.key, skipped: true };

  // Make sure every team on the issue is known to the cache (members are filled in on the next sync).
  await rememberTeams([primaryTeam, ...alsoInvolves].filter(Boolean));
  const cache = opts.cache || (await loadTeamCache());
  const doc = buildIndexDoc(primaryTeam, alsoInvolves, cache);
  await setIndexProperty(app, issue.key, doc);

  let notified = 0;
  let notifyChannel = null;
  const added = addedTeamIds(previous, doc);
  if (opts.notify && added.length && (await getSettings()).notify) {
    const recipients = new Map();
    for (const teamId of added) {
      for (const m of (cache[teamId] && cache[teamId].members) || []) {
        if (!isBotLike(m)) recipients.set(m.accountId, m);
      }
    }
    if (opts.actorAccountId) recipients.delete(opts.actorAccountId);
    const names = added.map((id) => (cache[id] && cache[id].name) || 'your team').join(' + ');
    const summary = issue.fields.summary || '';
    const subject = `[${names}] New work for your team: ${issue.key} ${summary}`.slice(0, 250);
    const text = `${issue.key} "${summary}" now involves ${names}. You are getting this because you are a member of ${names}. Sent by Teams, Finally.`;
    const html = `<p><b>${escapeHtml(issue.key)}</b> “${escapeHtml(summary)}” now involves <b>${escapeHtml(names)}</b>.</p><p>You are getting this because you are a member of ${escapeHtml(names)}.</p><p style="color:#6B778C">Sent by Teams, Finally</p>`;
    if (recipients.size) {
      try {
        await notifyUsers(app, issue.key, [...recipients.keys()], subject, text, html);
        notified = recipients.size;
        notifyChannel = 'email';
      } catch (e) {
        // Many test and demo sites switch Jira's outgoing email off. Fall back to an @mention comment,
        // which reaches people through Jira's in-app notifications.
        console.warn(`Email notification failed for ${issue.key} (${e.message}); falling back to @mentions`);
        try {
          await postMentionComment(app, issue.key, [...recipients.values()], names);
          notified = recipients.size;
          notifyChannel = 'mention';
        } catch (e2) {
          console.warn(`Mention fallback failed for ${issue.key}: ${e2.message}`);
        }
      }
    }
  }
  return { key: issue.key, teams: doc.teamNames, members: doc.members.length, notified, notifyChannel, membersKnown: doc.membersKnown };
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/**
 * Background sweep (every 5 minutes):
 *  1. re-index issues of teams whose membership changed
 *  2. index issues that have a Team but no index yet (first install / back-fill)
 *  3. catch up on issues updated in the last 10 minutes (covers missed events and app-made edits)
 * Each step is capped so one run stays well inside the function time limit.
 */
export async function sweep({ budget = 120, teams = [] } = {}) {
  const app = api.asApp();
  const cache = await loadTeamCache();
  const teamFieldId = await getTeamFieldId(app);
  const done = new Set();
  const stats = { membershipReindexed: 0, backfilled: 0, caughtUp: 0 };

  const run = async (jql, counterKey) => {
    if (done.size >= budget) return;
    let issues;
    try {
      issues = await searchIssues(app, jql, ['summary'], Math.min(100, budget - done.size));
    } catch (e) {
      console.warn(`Sweep search failed (${jql}): ${e.message}`);
      return;
    }
    const todo = issues.filter((issue) => !done.has(issue.key));
    todo.forEach((issue) => done.add(issue.key));
    // Index five issues at a time.
    for (let i = 0; i < todo.length; i += 5) {
      await Promise.all(
        todo.slice(i, i + 5).map(async (issue) => {
          try {
            await indexIssue(issue.key, { cache });
            stats[counterKey] += 1;
          } catch (e) {
            console.warn(`Index failed for ${issue.key}: ${e.message}`);
          }
        })
      );
    }
  };

  // Teams whose membership changed: explicit ones (from a manual sync) plus the shared queue.
  const queue = (await kvs.get('teams:reindex')) || [];
  const toProcess = [...new Set([...teams, ...queue])];
  const processed = [];
  for (const teamId of toProcess) {
    if (done.size >= budget) break;
    await run(`teamId = ${jqlString(teamId)}`, 'membershipReindexed');
    processed.push(teamId);
  }
  // Remove only what we processed: another sync may have queued more teams in the meantime.
  const latest = (await kvs.get('teams:reindex')) || [];
  await kvs.set('teams:reindex', latest.filter((id) => !processed.includes(id)));

  if (teamFieldId) {
    const teamRef = jqlFieldRef(teamFieldId);
    await run(`${teamRef} is not EMPTY AND teamCount is EMPTY ORDER BY updated DESC`, 'backfilled');
    await run(`(${teamRef} is not EMPTY OR teamCount > 0) AND updated >= -10m ORDER BY updated DESC`, 'caughtUp');
  }
  await kvs.set('sweep:last', { at: new Date().toISOString(), ...stats });
  return stats;
}
