/**
 * Team Pulse: workload numbers per team, used by the global page, the Rovo agent and MCP tools.
 * Always called with the signed-in user's client so people only see issues they are allowed to see.
 */
import { kvs } from '@forge/kvs';
import { computeWorkload, jqlString, findTeamByName, isBotLike, planRebalance } from './logic';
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
  // A team with nobody in it has no meaningful pressure score (the work belongs to a stale team).
  if (!people.length) stats.pressure = null;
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
  ].slice(0, 25);

  // Count each team's open work, five teams at a time (fast, but gentle on Jira's search API).
  const results = [];
  for (let i = 0; i < ordered.length; i += 5) {
    const batch = await Promise.all(
      ordered.slice(i, i + 5).map(async (team) => {
        try {
          const workload = await teamWorkload(userClient, team);
          workload.isMine = mine.includes(team.id);
          return workload;
        } catch (e) {
          console.warn(`Workload failed for team ${team.id}: ${e.message}`);
          return null;
        }
      })
    );
    results.push(...batch.filter(Boolean));
  }

  // Order: busy real teams (by pressure), then the user's quiet teams, then teams with no members.
  const tier = (w) => (w.memberCount > 0 && w.open > 0 ? 0 : w.memberCount > 0 ? 1 : 2);
  const visible = results
    .filter((w) => w.isMine || w.open > 0)
    .sort(
      (a, b) =>
        tier(a) - tier(b) ||
        (b.pressure ?? -1) - (a.pressure ?? -1) ||
        b.open - a.open ||
        Number(b.isMine) - Number(a.isMine) ||
        a.name.localeCompare(b.name)
    )
    .slice(0, limit);
  const generatedAt = new Date().toISOString();
  await kvs.set(`pulse:last:${accountId}`, generatedAt);
  return { teams: visible, generatedAt };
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

/**
 * Rebalance plan for one team: which open items to move from the busiest people to the least busy.
 * Read-only; applying the plan happens in applyRebalance (index.js) after the user confirms.
 */
export async function rebalancePlanForTeam(userClient, team) {
  const jql = `teamId = ${jqlString(team.id)} AND statusCategory != Done ORDER BY duedate DESC`;
  const issues = await searchIssues(userClient, jql, ISSUE_FIELDS, 200);
  const people = (team.members || []).filter((m) => !isBotLike(m));
  const stats = computeWorkload(issues, people, todayIso());
  const plan = planRebalance(
    stats.people,
    issues.map((i) => ({
      key: i.key,
      summary: i.fields.summary,
      duedate: i.fields.duedate || null,
      assigneeId: i.fields.assignee ? i.fields.assignee.accountId : null,
      inProgress: Boolean(i.fields.status && i.fields.status.statusCategory && i.fields.status.statusCategory.key === 'indeterminate'),
    }))
  );
  return { teamId: team.id, teamName: team.name, ...plan };
}
