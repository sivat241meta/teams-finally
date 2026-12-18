/**
 * Team membership comes from the Teamwork Graph API.
 *
 * Important platform fact: Atlassian documents Teamwork Graph calls with `api.asUser()` only, so
 * background jobs cannot read membership. Our design:
 *   1. Whenever a signed-in user opens any Teams, Finally view, we refresh a membership cache
 *      (as that user) in Forge storage.
 *   2. Background jobs (event trigger, 5-minute sweep) read the cache and write issue indexes as the app.
 *
 * Storage keys:
 *   team:<uuid>        -> { id, name, avatar, members: [{ accountId, name }], refreshedAt }
 *   teams:index        -> [uuid, ...]   every team we know about
 *   teams:reindex      -> [uuid, ...]   teams whose membership changed; the sweep re-indexes their issues
 *   sync:last          -> ISO timestamp of the last membership refresh
 */
import api from '@forge/api';
import { kvs } from '@forge/kvs';
import { teamAriFromId, teamIdFromAri, membersChanged, USER_ARI_PREFIX } from './logic';
import { getTeamFieldId, jqlFieldRef, searchIssues } from './jira';

const USER_TEAMS_QUERY = `
  query teamsFinally_userTeams($userId: ID!, $first: Int) {
    atlassianUserInTeams(userId: $userId, first: $first) {
      edges { node { __typename ... on AtlassianTeam { id displayName smallAvatarImageUrl } } }
    }
  }`;

const TEAM_MEMBERS_QUERY = `
  query teamsFinally_teamMembers($teamAri: ID!, $first: Int, $after: String) {
    atlassianTeamMembers(teamAri: $teamAri, first: $first, after: $after) {
      edges { node { __typename ... on AtlassianUser { accountId name } } }
      pageInfo { hasNextPage endCursor }
    }
  }`;

/** Small sleep helper for retries. */
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Runs a Teamwork Graph query as the signed-in user and returns `data`.
 *
 * Teamwork Graph can answer HTTP 200 with a retryable error such as PERMISSION_RATE_LIMITED
 * ("Permission checks are temporarily unavailable"). We retry those with back-off, and we throw on any
 * remaining error so callers never mistake a failed call for "this team has no members".
 */
async function twg(query, variables, cloudId) {
  // The Teamwork Graph gateway needs to know which site the query is for (documented X-Query-Context header).
  const headers = cloudId ? { 'X-Query-Context': `ari:cloud:jira::site/${cloudId}` } : undefined;
  const delays = [500, 1200, 2500, 4000];
  let lastError = 'unknown error';
  for (let attempt = 0; attempt <= delays.length; attempt += 1) {
    const res = await api.asUser().requestTeamworkGraph(query, variables, undefined, undefined, headers);
    let body = {};
    try {
      body = await res.json();
    } catch (e) {
      body = {};
    }
    const errors = body.errors || [];
    if (res.ok && errors.length === 0) return body.data || {};
    lastError = errors.length ? errors.map((e) => e.message).join('; ') : `HTTP ${res.status}`;
    const retryable =
      res.status === 429 ||
      res.status >= 500 ||
      errors.some((e) => (e.extensions && (e.extensions.retryable || e.extensions.code === 'PERMISSION_RATE_LIMITED')));
    if (!retryable || attempt === delays.length) break;
    await pause(delays[attempt] + Math.floor(Math.random() * 300));
  }
  throw new Error(`Teamwork Graph: ${lastError.slice(0, 300)}`);
}

/** Teams the given user belongs to, as [{ id, name, avatar }]. */
export async function fetchUserTeams(accountId, cloudId) {
  const data = await twg(USER_TEAMS_QUERY, { userId: `${USER_ARI_PREFIX}${accountId}`, first: 25 }, cloudId);
  const edges = (data.atlassianUserInTeams && data.atlassianUserInTeams.edges) || [];
  return edges
    .map((e) => e && e.node)
    .filter((n) => n && n.id)
    .map((n) => ({ id: teamIdFromAri(n.id), name: n.displayName || 'Unnamed team', avatar: n.smallAvatarImageUrl || null }));
}

/** Members of one team, as [{ accountId, name }] (up to 300). */
export async function fetchTeamMembers(teamId, cloudId) {
  const members = [];
  let after = null;
  for (let page = 0; page < 12; page += 1) {
    const data = await twg(TEAM_MEMBERS_QUERY, { teamAri: teamAriFromId(teamId), first: 25, after }, cloudId);
    const conn = data.atlassianTeamMembers || {};
    for (const edge of conn.edges || []) {
      const node = edge && edge.node;
      if (node && node.accountId) members.push({ accountId: node.accountId, name: node.name || 'Unknown' });
    }
    if (!conn.pageInfo || !conn.pageInfo.hasNextPage) break;
    after = conn.pageInfo.endCursor;
  }
  return members;
}

/** Reads every cached team into a map { uuid: team }. */
export async function loadTeamCache() {
  const ids = (await kvs.get('teams:index')) || [];
  const cache = {};
  await Promise.all(
    ids.map(async (id) => {
      const team = await kvs.get(`team:${id}`);
      if (team) cache[id] = team;
    })
  );
  return cache;
}

/** Adds team ids to a stored list without duplicates. */
async function addToList(key, ids) {
  if (!ids.length) return;
  const current = (await kvs.get(key)) || [];
  const merged = [...new Set([...current, ...ids])];
  await kvs.set(key, merged);
}

/** Remembers that a team exists (e.g. seen on an issue) even before we know its members. */
export async function rememberTeams(teams) {
  const fresh = [];
  for (const team of teams) {
    if (!team || !team.id) continue;
    const existing = await kvs.get(`team:${team.id}`);
    if (!existing) {
      await kvs.set(`team:${team.id}`, { id: team.id, name: team.name || 'Unnamed team', avatar: team.avatar || null, members: null, refreshedAt: null });
      fresh.push(team.id);
    }
  }
  await addToList('teams:index', fresh);
}

/**
 * Refreshes the membership cache as the signed-in user.
 * Discovers teams from (a) the user's own teams and (b) the Team field on recent issues.
 *
 * @param {string} accountId     the signed-in user
 * @param {object} opts.force    refresh even if the last sync was recent
 * @returns summary { teams, changedTeams, skipped }
 */
export async function refreshTeams(accountId, { force = false, cloudId } = {}) {
  const last = await kvs.get('sync:last');
  if (!force && last && Date.now() - Date.parse(last) < 10 * 60 * 1000) {
    return { skipped: true, lastSync: last };
  }

  // (a) the signed-in user's own teams
  let myTeams = [];
  let myTeamsError = null;
  try {
    myTeams = await fetchUserTeams(accountId, cloudId);
    await kvs.set(`user:${accountId}:teams`, myTeams.map((t) => t.id));
  } catch (e) {
    // Keep going: we can still refresh the teams found on work items.
    myTeamsError = e.message;
    console.warn(`Could not read the user's teams: ${e.message}`);
  }

  // (b) teams used on issues the user can see (Jira's Team field)
  const discovered = [];
  const fieldId = await getTeamFieldId(api.asUser());
  if (fieldId) {
    const issues = await searchIssues(api.asUser(), `${jqlFieldRef(fieldId)} is not EMPTY ORDER BY updated DESC`, [fieldId], 200);
    for (const issue of issues) {
      const team = issue.fields && issue.fields[fieldId];
      if (team && team.id) discovered.push({ id: teamIdFromAri(team.id), name: team.name || team.title });
    }
  }
  await rememberTeams([...myTeams, ...discovered]);

  // (c) refresh members of every known team (at most 25 per sync to stay inside time limits)
  const ids = ((await kvs.get('teams:index')) || []).slice(0, 25);
  const changedTeams = [];
  const failedTeams = [];
  const byId = Object.fromEntries([...myTeams, ...discovered].map((t) => [t.id, t]));
  // Fetch members two teams at a time: gentle on Teamwork Graph's permission service, still fast.
  for (let i = 0; i < ids.length; i += 2) {
    await Promise.all(
      ids.slice(i, i + 2).map(async (id) => {
        const old = (await kvs.get(`team:${id}`)) || { id };
        let members;
        try {
          members = await fetchTeamMembers(id, cloudId);
        } catch (e) {
          console.warn(`Could not read members of team ${id}: ${e.message}`);
          failedTeams.push(id);
          return;
        }
        // Re-index a team's tickets when its members were loaded for the first time or changed.
        if (!old.members || membersChanged(old.members, members)) changedTeams.push(id);
        await kvs.set(`team:${id}`, {
          id,
          name: (byId[id] && byId[id].name) || old.name || 'Unnamed team',
          avatar: (byId[id] && byId[id].avatar) || old.avatar || null,
          members,
          refreshedAt: new Date().toISOString(),
        });
      })
    );
  }
  await addToList('teams:reindex', changedTeams);
  const now = new Date().toISOString();
  await kvs.set('sync:last', now);
  return { skipped: false, teams: ids.length, myTeams: myTeams.length, changedTeams, failedTeams, lastSync: now, error: myTeamsError || undefined };
}

/** The signed-in user's team ids from the last refresh (empty if never synced). */
export async function cachedUserTeamIds(accountId) {
  return (await kvs.get(`user:${accountId}:teams`)) || [];
}
