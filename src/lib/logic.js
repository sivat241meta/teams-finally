/**
 * Pure helper functions (no Forge APIs) so they can be unit tested with `node --test`.
 *
 * Vocabulary used across the app:
 *  - "team ref"   : { id, name } where id is the Atlassian team UUID (not the ARI).
 *  - "index doc"  : the JSON we store in the `teamsFinally` issue property. Jira indexes
 *                   some of its fields (see manifest.yml -> jira:entityProperty) so JQL works.
 */

export const PROPERTY_KEY = 'teamsFinally';
export const TEAM_ARI_PREFIX = 'ari:cloud:identity::team/';
export const USER_ARI_PREFIX = 'ari:cloud:identity::user/';

/** Turns a team ARI (or a bare UUID) into the bare UUID that Jira's Team field uses. */
export function teamIdFromAri(idOrAri) {
  if (!idOrAri) return null;
  const text = String(idOrAri);
  return text.includes('/') ? text.split('/').pop() : text;
}

/** Turns a bare team UUID into the ARI form that the Teamwork Graph API expects. */
export function teamAriFromId(id) {
  const bare = teamIdFromAri(id);
  return bare ? `${TEAM_ARI_PREFIX}${bare}` : null;
}

/** Removes empty entries and duplicates (by id) while keeping the first occurrence's order. */
export function dedupeTeams(teams) {
  const seen = new Set();
  const result = [];
  for (const team of teams || []) {
    if (!team || !team.id) continue;
    const id = teamIdFromAri(team.id);
    if (seen.has(id)) continue;
    seen.add(id);
    result.push({ id, name: team.name || 'Unnamed team' });
  }
  return result;
}

/**
 * Builds the issue-property document for one issue.
 *
 * @param {object|null} primaryTeam  value of Jira's own Team field ({ id, name }) or null
 * @param {Array} alsoInvolves       extra teams chosen in our "Also involves" picker
 * @param {object} teamCache         map of team id -> { name, members: [{ accountId }] }
 */
export function buildIndexDoc(primaryTeam, alsoInvolves, teamCache, now = new Date()) {
  const teams = dedupeTeams([primaryTeam, ...(alsoInvolves || [])]);
  const members = new Set();
  const unknownTeams = [];
  for (const team of teams) {
    const cached = teamCache[team.id];
    if (!cached || !Array.isArray(cached.members)) {
      unknownTeams.push(team.id);
      continue;
    }
    for (const member of cached.members) {
      if (member && member.accountId) members.add(member.accountId);
    }
  }
  const teamNames = teams.map((t) => (teamCache[t.id] && teamCache[t.id].name) || t.name);
  return {
    v: 1,
    primaryTeam: primaryTeam && primaryTeam.id ? { id: teamIdFromAri(primaryTeam.id), name: primaryTeam.name } : null,
    alsoInvolves: dedupeTeams(alsoInvolves).filter((t) => !primaryTeam || t.id !== teamIdFromAri(primaryTeam.id)),
    teamIds: teams.map((t) => t.id),
    teamNames,
    // Lower-cased copy so people can search names without worrying about case.
    teamNamesLower: teamNames.map((n) => String(n).toLowerCase()),
    members: [...members].sort(),
    teamCount: teams.length,
    sortName: teamNames.length ? String(teamNames[0]) : '',
    membersKnown: unknownTeams.length === 0,
    unknownTeams,
    indexedAt: now.toISOString(),
  };
}

/** Which team ids are new in `next` compared with `previous` (used to decide who to notify). */
export function addedTeamIds(previousDoc, nextDoc) {
  const before = new Set((previousDoc && previousDoc.teamIds) || []);
  return ((nextDoc && nextDoc.teamIds) || []).filter((id) => !before.has(id));
}

/** True when the member list of a team changed (order does not matter). */
export function membersChanged(oldMembers, newMembers) {
  const a = new Set((oldMembers || []).map((m) => m.accountId));
  const b = new Set((newMembers || []).map((m) => m.accountId));
  if (a.size !== b.size) return true;
  for (const id of a) if (!b.has(id)) return true;
  return false;
}

/**
 * Turns a list of open issues for one team into workload numbers.
 *
 * @param {Array} issues   Jira issues with fields.assignee and fields.duedate
 * @param {Array} members  team members [{ accountId, name }]
 * @param {string} today   YYYY-MM-DD used to decide what is overdue
 */
export function computeWorkload(issues, members, today) {
  const load = new Map();
  for (const member of members || []) {
    load.set(member.accountId, { accountId: member.accountId, name: member.name || 'Unknown', open: 0 });
  }
  let unassigned = 0;
  let overdue = 0;
  let assignedOutsideTeam = 0;
  for (const issue of issues || []) {
    const fields = issue.fields || {};
    if (fields.duedate && fields.duedate < today) overdue += 1;
    const assignee = fields.assignee;
    if (!assignee || !assignee.accountId) {
      unassigned += 1;
      continue;
    }
    if (!load.has(assignee.accountId)) {
      assignedOutsideTeam += 1;
      continue;
    }
    load.get(assignee.accountId).open += 1;
  }
  const people = [...load.values()].sort((x, y) => y.open - x.open || x.name.localeCompare(y.name));
  const busiest = people[0] || null;
  const lightest = people.length ? people[people.length - 1] : null;
  let hint = null;
  if (busiest && lightest && busiest.accountId !== lightest.accountId && busiest.open >= 4 && busiest.open >= 2 * Math.max(1, lightest.open)) {
    const move = Math.floor((busiest.open - lightest.open) / 2);
    hint = { from: busiest, to: lightest, move };
  }
  return {
    open: (issues || []).length,
    overdue,
    unassigned,
    assignedOutsideTeam,
    people,
    busiest,
    lightest,
    hint,
    // A simple 0-100 pressure score used to rank teams: overdue and unassigned work weigh most.
    pressure: Math.min(100, Math.round(((issues || []).length + 3 * overdue + 2 * unassigned) / Math.max(1, (members || []).length) * 10)),
  };
}

/** Escapes a value for use inside double quotes in JQL. */
export function jqlString(value) {
  return `"${String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

/** Finds a cached team by name, ignoring case and extra spaces. Returns the best match or null. */
export function findTeamByName(teamCache, name) {
  if (!name) return null;
  const wanted = String(name).trim().toLowerCase();
  // Teams without a name can't be matched by name (and must not match the text "undefined").
  const teams = Object.values(teamCache || {}).filter((t) => t && t.name);
  const norm = (t) => String(t.name).trim().toLowerCase();
  return teams.find((t) => norm(t) === wanted) || teams.find((t) => norm(t).includes(wanted)) || null;
}

/** Accounts that look like bots or integrations: never assigned sample work, never suggested for rebalancing. */
export function isBotLike(member) {
  return /(^|[\s_-])bot($|[\s_-])|^config-|automation|integration/i.test(String((member && member.name) || ''));
}

/**
 * Plans which open work items to move so a team's load evens out.
 *
 * Repeatedly takes one item from the busiest person (who still has a movable item) and gives it to the
 * least-busy person, until everyone is within one item of each other or `maxMoves` is reached.
 * Items not yet started and with the latest due dates are moved first (least disruptive).
 *
 * @param {Array} people  team members [{ accountId, name, open }]
 * @param {Array} issues  open team work [{ key, summary, duedate, assigneeId, inProgress }]
 * @returns { moves: [{ key, summary, duedate, from:{accountId,name}, to:{accountId,name} }], before, after }
 */
export function planRebalance(people, issues, { maxMoves = 6 } = {}) {
  const byId = new Map((people || []).map((p) => [p.accountId, { accountId: p.accountId, name: p.name, open: p.open }]));
  const before = [...byId.values()].map((p) => ({ ...p }));
  const pool = new Map();
  for (const issue of issues || []) {
    if (!issue.assigneeId || !byId.has(issue.assigneeId)) continue;
    if (!pool.has(issue.assigneeId)) pool.set(issue.assigneeId, []);
    pool.get(issue.assigneeId).push(issue);
  }
  for (const list of pool.values()) {
    list.sort((a, b) => Number(Boolean(a.inProgress)) - Number(Boolean(b.inProgress)) || String(b.duedate || '9999-12-31').localeCompare(String(a.duedate || '9999-12-31')));
  }
  const moves = [];
  while (moves.length < maxMoves && byId.size > 1) {
    const ranked = [...byId.values()].sort((a, b) => b.open - a.open || a.name.localeCompare(b.name));
    const lightest = ranked[ranked.length - 1];
    const donor = ranked.find((p) => p.open - lightest.open > 1 && (pool.get(p.accountId) || []).length > 0);
    if (!donor) break;
    const item = pool.get(donor.accountId).shift();
    moves.push({
      key: item.key,
      summary: item.summary,
      duedate: item.duedate || null,
      from: { accountId: donor.accountId, name: donor.name },
      to: { accountId: lightest.accountId, name: lightest.name },
    });
    donor.open -= 1;
    lightest.open += 1;
  }
  const after = [...byId.values()].map((p) => ({ ...p })).sort((a, b) => b.open - a.open || a.name.localeCompare(b.name));
  return { moves, before: before.sort((a, b) => b.open - a.open || a.name.localeCompare(b.name)), after };
}

/** Ranks candidate assignees by how much open work they already have (fewest first). */
export function rankAssignees(candidates, loads, currentAssigneeId) {
  return (candidates || [])
    .map((c) => ({ ...c, open: loads[c.accountId] ?? 0, isCurrent: c.accountId === currentAssigneeId }))
    .sort((a, b) => a.open - b.open || a.name.localeCompare(b.name));
}
