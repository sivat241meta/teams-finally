/**
 * Team Pulse: workload numbers per team, used by the global page, the Rovo agent and MCP tools.
 * Always called with the signed-in user's client so people only see issues they are allowed to see.
 */
import { kvs } from '@forge/kvs';
import { computeWorkload, jqlString, findTeamByName, isBotLike } from './logic';
import { searchIssues } from './jira';
import { loadTeamCache, cachedUserTeamIds } from './teams';

const ISSUE_FIELDS = ['summary', 'assignee', 'duedate', 'status', 'priority', 'project'];

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

/** Workload for one team. `team` is a cache entry { id, name, members }. */
export async function teamWorkload(userClient, team) {
  const jql = `teamId = ${jqlString(team.id)} AND statusCategory != Done ORDER BY duedate ASC, updated DESC`;
  const issues = await searchIssues(userClient, jql, ISSUE_FIELDS, 200);
  const people = (team.members || []).filter((m) => !isBotLike(m));
  const stats = computeWorkload(issues, people, todayIso());
  return {
    id: team.id,
    name: team.name,
    avatar: team.avatar || null,
    memberCount: (team.members || []).length,
    membersKnown: Array.isArray(team.members),
    jql,
    ...stats,
    sample: issues.slice(0, 8).map((i) => ({
      key: i.key,
      summary: i.fields.summary,
      assignee: i.fields.assignee ? i.fields.assignee.displayName : null,
      duedate: i.fields.duedate || null,
      status: i.fields.status ? i.fields.status.name : null,
    })),
  };
}

/**
 * Workload for the signed-in user's teams first, then other known teams that have open work.
 * @returns { teams: [...], generatedAt }
 */
export async function pulseForUser(userClient, accountId, { limit = 8 } = {}) {
  const cache = await loadTeamCache();
  const mine = await cachedUserTeamIds(accountId);
  const ordered = [
    ...mine.map((id) => cache[id]).filter(Boolean),
    ...Object.values(cache).filter((t) => !mine.includes(t.id)),
  ];
  const results = [];
  for (const team of ordered) {
    if (results.length >= limit) break;
    const workload = await teamWorkload(userClient, team);
    workload.isMine = mine.includes(team.id);
    // Only show other teams when they actually have open work.
    if (workload.isMine || workload.open > 0) results.push(workload);
  }
  const generatedAt = new Date().toISOString();
  await kvs.set(`pulse:last:${accountId}`, generatedAt);
  return { teams: results, generatedAt };
}

/** Open work for every team the signed-in user belongs to. */
export async function myTeamsWork(userClient, max = 50) {
  const jql = 'teamMember = currentUser() AND statusCategory != Done ORDER BY updated DESC';
  const issues = await searchIssues(userClient, jql, [...ISSUE_FIELDS], max);
  return {
    jql,
    issues: issues.map((i) => ({
      key: i.key,
      summary: i.fields.summary,
      status: i.fields.status ? i.fields.status.name : null,
      assignee: i.fields.assignee ? i.fields.assignee.displayName : null,
      duedate: i.fields.duedate || null,
      project: i.fields.project ? i.fields.project.key : null,
    })),
  };
}

/** Looks up a team by (part of) its name in the cache. */
export async function teamByName(name) {
  return findTeamByName(await loadTeamCache(), name);
}
