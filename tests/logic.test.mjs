// Unit tests for the pure helpers in src/lib/logic.js (no Forge APIs needed).
// Run (Node 22+): node --test 'tests/*.test.mjs'   or just: node --test
// Note: `node --test tests/` does not work on Node 22+ (a directory is not a test file or glob).
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import {
  PROPERTY_KEY,
  TEAM_ARI_PREFIX,
  teamIdFromAri,
  teamAriFromId,
  dedupeTeams,
  buildIndexDoc,
  addedTeamIds,
  membersChanged,
  computeWorkload,
  jqlString,
  findTeamByName,
} from '../src/lib/logic.js';

// Made-up teams and people. Ids look like real team UUIDs but are not real.
const LEGAL = '11111111-1111-4111-8111-111111111111';
const WIZARDS = '22222222-2222-4222-8222-222222222222';
const SUPPORT = '33333333-3333-4333-8333-333333333333';
const NEW_TEAM = '44444444-4444-4444-8444-444444444444';

const ari = (id) => `ari:cloud:identity::team/${id}`;

const CACHE = {
  [LEGAL]: { id: LEGAL, name: 'Legal', members: [{ accountId: 'acc-asha' }, { accountId: 'acc-ben' }] },
  [WIZARDS]: { id: WIZARDS, name: 'Front End Wizards', members: [{ accountId: 'acc-ben' }, { accountId: 'acc-chen' }] },
  // A team the app has seen on an issue but whose members are not synced yet.
  [SUPPORT]: { id: SUPPORT, name: 'Support', members: null },
};

const FIXED_NOW = new Date('2026-12-18T10:00:00.000Z');

describe('constants', () => {
  test('property key and ARI prefix match the manifest and Teamwork Graph format', () => {
    assert.equal(PROPERTY_KEY, 'teamsFinally');
    assert.equal(TEAM_ARI_PREFIX, 'ari:cloud:identity::team/');
  });
});

describe('teamIdFromAri / teamAriFromId', () => {
  test('strips the ARI prefix', () => {
    assert.equal(teamIdFromAri(ari(LEGAL)), LEGAL);
  });

  test('leaves a bare UUID unchanged', () => {
    assert.equal(teamIdFromAri(LEGAL), LEGAL);
  });

  test('returns null for empty input', () => {
    assert.equal(teamIdFromAri(null), null);
    assert.equal(teamIdFromAri(undefined), null);
    assert.equal(teamIdFromAri(''), null);
  });

  test('builds the ARI from a bare UUID', () => {
    assert.equal(teamAriFromId(LEGAL), ari(LEGAL));
  });

  test('does not double-prefix an ARI', () => {
    assert.equal(teamAriFromId(ari(LEGAL)), ari(LEGAL));
  });

  test('round-trips', () => {
    assert.equal(teamIdFromAri(teamAriFromId(WIZARDS)), WIZARDS);
  });

  test('returns null for empty input', () => {
    assert.equal(teamAriFromId(null), null);
    assert.equal(teamAriFromId(''), null);
  });
});

describe('dedupeTeams', () => {
  test('handles null and undefined lists', () => {
    assert.deepEqual(dedupeTeams(null), []);
    assert.deepEqual(dedupeTeams(undefined), []);
  });

  test('drops empty entries and entries without an id', () => {
    assert.deepEqual(dedupeTeams([null, undefined, {}, { name: 'No id' }, { id: LEGAL, name: 'Legal' }]), [
      { id: LEGAL, name: 'Legal' },
    ]);
  });

  test('treats an ARI and a bare UUID as the same team and keeps the first one', () => {
    const result = dedupeTeams([
      { id: ari(LEGAL), name: 'Legal' },
      { id: WIZARDS, name: 'Front End Wizards' },
      { id: LEGAL, name: 'Legal (duplicate)' },
    ]);
    assert.deepEqual(result, [
      { id: LEGAL, name: 'Legal' },
      { id: WIZARDS, name: 'Front End Wizards' },
    ]);
  });

  test('fills in a name when it is missing', () => {
    assert.deepEqual(dedupeTeams([{ id: LEGAL }]), [{ id: LEGAL, name: 'Unnamed team' }]);
  });

  test('keeps only id and name', () => {
    assert.deepEqual(dedupeTeams([{ id: LEGAL, name: 'Legal', members: [1, 2], avatar: 'x' }]), [{ id: LEGAL, name: 'Legal' }]);
  });
});

describe('buildIndexDoc', () => {
  test('primary team plus "Also involves": ids, names, members and counts', () => {
    const doc = buildIndexDoc({ id: ari(LEGAL), name: 'Legal' }, [{ id: WIZARDS, name: 'Front End Wizards' }], CACHE, FIXED_NOW);
    assert.equal(doc.v, 1);
    assert.deepEqual(doc.primaryTeam, { id: LEGAL, name: 'Legal' });
    assert.deepEqual(doc.alsoInvolves, [{ id: WIZARDS, name: 'Front End Wizards' }]);
    assert.deepEqual(doc.teamIds, [LEGAL, WIZARDS]);
    assert.deepEqual(doc.teamNames, ['Legal', 'Front End Wizards']);
    assert.deepEqual(doc.teamNamesLower, ['legal', 'front end wizards']);
    assert.equal(doc.teamCount, 2);
    assert.equal(doc.membersKnown, true);
    assert.deepEqual(doc.unknownTeams, []);
    assert.equal(doc.indexedAt, '2026-12-18T10:00:00.000Z');
  });

  test('members are the union of all teams, without duplicates, sorted', () => {
    const doc = buildIndexDoc({ id: LEGAL, name: 'Legal' }, [{ id: WIZARDS, name: 'Front End Wizards' }], CACHE, FIXED_NOW);
    // acc-ben is in both teams but appears once.
    assert.deepEqual(doc.members, ['acc-asha', 'acc-ben', 'acc-chen']);
  });

  test('sortName is the primary team name', () => {
    const doc = buildIndexDoc({ id: WIZARDS, name: 'Front End Wizards' }, [{ id: LEGAL, name: 'Legal' }], CACHE, FIXED_NOW);
    assert.equal(doc.sortName, 'Front End Wizards');
  });

  test('without a primary team, sortName is the first "Also involves" team', () => {
    const doc = buildIndexDoc(null, [{ id: LEGAL, name: 'Legal' }, { id: WIZARDS, name: 'Front End Wizards' }], CACHE, FIXED_NOW);
    assert.equal(doc.primaryTeam, null);
    assert.equal(doc.sortName, 'Legal');
    assert.equal(doc.teamCount, 2);
  });

  test('the primary team is not repeated in "Also involves"', () => {
    const doc = buildIndexDoc({ id: ari(LEGAL), name: 'Legal' }, [{ id: LEGAL, name: 'Legal' }, { id: WIZARDS, name: 'Front End Wizards' }], CACHE, FIXED_NOW);
    assert.deepEqual(doc.alsoInvolves, [{ id: WIZARDS, name: 'Front End Wizards' }]);
    assert.deepEqual(doc.teamIds, [LEGAL, WIZARDS]);
    assert.equal(doc.teamCount, 2);
  });

  test('a team missing from the cache makes membersKnown false and is listed in unknownTeams', () => {
    const doc = buildIndexDoc({ id: LEGAL, name: 'Legal' }, [{ id: NEW_TEAM, name: 'Brand New Team' }], CACHE, FIXED_NOW);
    assert.equal(doc.membersKnown, false);
    assert.deepEqual(doc.unknownTeams, [NEW_TEAM]);
    // The unknown team still counts and keeps the name given by the caller.
    assert.deepEqual(doc.teamNames, ['Legal', 'Brand New Team']);
    assert.equal(doc.teamCount, 2);
    // Members of the known team are still indexed.
    assert.deepEqual(doc.members, ['acc-asha', 'acc-ben']);
  });

  test('a cached team whose members were never synced (members: null) is also unknown', () => {
    const doc = buildIndexDoc({ id: SUPPORT, name: 'Old name' }, [], CACHE, FIXED_NOW);
    assert.equal(doc.membersKnown, false);
    assert.deepEqual(doc.unknownTeams, [SUPPORT]);
    assert.deepEqual(doc.members, []);
    // The cached name wins over the name passed in.
    assert.deepEqual(doc.teamNames, ['Support']);
  });

  test('the cached team name wins over a stale name on the issue', () => {
    const doc = buildIndexDoc({ id: LEGAL, name: 'Legal (old)' }, [], CACHE, FIXED_NOW);
    assert.deepEqual(doc.teamNames, ['Legal']);
    assert.equal(doc.sortName, 'Legal');
  });

  test('no teams at all gives an empty but valid document', () => {
    const doc = buildIndexDoc(null, [], CACHE, FIXED_NOW);
    assert.deepEqual(doc.teamIds, []);
    assert.deepEqual(doc.teamNames, []);
    assert.deepEqual(doc.members, []);
    assert.equal(doc.teamCount, 0);
    assert.equal(doc.sortName, '');
    assert.equal(doc.membersKnown, true);
  });

  test('alsoInvolves may be undefined', () => {
    const doc = buildIndexDoc({ id: LEGAL, name: 'Legal' }, undefined, CACHE, FIXED_NOW);
    assert.deepEqual(doc.alsoInvolves, []);
    assert.equal(doc.teamCount, 1);
  });

  test('ignores members without an accountId', () => {
    const cache = { [LEGAL]: { name: 'Legal', members: [{ accountId: 'acc-1' }, {}, null, { accountId: '' }] } };
    const doc = buildIndexDoc({ id: LEGAL, name: 'Legal' }, [], cache, FIXED_NOW);
    assert.deepEqual(doc.members, ['acc-1']);
    assert.equal(doc.membersKnown, true);
  });

  test('the document is plain JSON (safe to store as an issue property)', () => {
    const doc = buildIndexDoc({ id: LEGAL, name: 'Legal' }, [{ id: WIZARDS, name: 'Front End Wizards' }], CACHE, FIXED_NOW);
    assert.deepEqual(JSON.parse(JSON.stringify(doc)), doc);
  });
});

describe('addedTeamIds', () => {
  test('with no previous document, every team is new', () => {
    assert.deepEqual(addedTeamIds(null, { teamIds: [LEGAL, WIZARDS] }), [LEGAL, WIZARDS]);
  });

  test('returns only the teams that were added', () => {
    assert.deepEqual(addedTeamIds({ teamIds: [LEGAL] }, { teamIds: [LEGAL, WIZARDS] }), [WIZARDS]);
  });

  test('removing a team adds nothing', () => {
    assert.deepEqual(addedTeamIds({ teamIds: [LEGAL, WIZARDS] }, { teamIds: [LEGAL] }), []);
  });

  test('no change adds nothing', () => {
    assert.deepEqual(addedTeamIds({ teamIds: [LEGAL] }, { teamIds: [LEGAL] }), []);
  });

  test('handles missing documents and fields', () => {
    assert.deepEqual(addedTeamIds(null, null), []);
    assert.deepEqual(addedTeamIds({}, {}), []);
    assert.deepEqual(addedTeamIds({ teamIds: [LEGAL] }, undefined), []);
  });
});

describe('membersChanged', () => {
  const a = { accountId: 'acc-a' };
  const b = { accountId: 'acc-b' };
  const c = { accountId: 'acc-c' };

  test('same people in a different order is not a change', () => {
    assert.equal(membersChanged([a, b], [b, a]), false);
  });

  test('someone joined', () => {
    assert.equal(membersChanged([a], [a, b]), true);
  });

  test('someone left', () => {
    assert.equal(membersChanged([a, b], [a]), true);
  });

  test('one person swapped for another (same size)', () => {
    assert.equal(membersChanged([a, b], [a, c]), true);
  });

  test('empty and missing lists are equal', () => {
    assert.equal(membersChanged(null, undefined), false);
    assert.equal(membersChanged([], []), false);
    assert.equal(membersChanged(null, []), false);
  });

  test('extra fields such as names do not matter', () => {
    assert.equal(membersChanged([{ accountId: 'acc-a', name: 'Old' }], [{ accountId: 'acc-a', name: 'New' }]), false);
  });
});

describe('computeWorkload', () => {
  const TODAY = '2026-12-18';
  const MEMBERS = [
    { accountId: 'acc-asha', name: 'Asha' },
    { accountId: 'acc-ben', name: 'Ben' },
    { accountId: 'acc-chen', name: 'Chen' },
  ];
  const issue = (assigneeId, duedate) => ({
    fields: { assignee: assigneeId ? { accountId: assigneeId } : null, duedate: duedate || null },
  });

  test('counts open, overdue, unassigned and assigned-outside-team work', () => {
    const issues = [
      issue('acc-asha', '2026-12-17'), // overdue
      issue('acc-asha', '2026-12-18'), // due today: not overdue
      issue('acc-ben', null), // no due date
      issue(null, '2026-12-01'), // unassigned AND overdue
      issue(null, '2026-12-30'), // unassigned
      issue('acc-outsider', '2026-12-20'), // assigned to someone not in the team
    ];
    const w = computeWorkload(issues, MEMBERS, TODAY);
    assert.equal(w.open, 6);
    assert.equal(w.overdue, 2);
    assert.equal(w.unassigned, 2);
    assert.equal(w.assignedOutsideTeam, 1);
    // The outsider is not added to the team's people list.
    assert.deepEqual(
      w.people.map((p) => [p.name, p.open]),
      [
        ['Asha', 2],
        ['Ben', 1],
        ['Chen', 0],
      ]
    );
  });

  test('an assignee object without an accountId counts as unassigned', () => {
    const w = computeWorkload([{ fields: { assignee: {} } }, { fields: {} }, {}], MEMBERS, TODAY);
    assert.equal(w.unassigned, 3);
    assert.equal(w.open, 3);
  });

  test('people are sorted by open work (most first), then by name', () => {
    const issues = [issue('acc-chen'), issue('acc-ben'), issue('acc-chen'), issue('acc-asha')];
    const w = computeWorkload(issues, MEMBERS, TODAY);
    assert.deepEqual(
      w.people.map((p) => p.name),
      ['Chen', 'Asha', 'Ben']
    );
    assert.equal(w.busiest.name, 'Chen');
    assert.equal(w.lightest.name, 'Ben');
  });

  test('members without a name show as "Unknown"', () => {
    const w = computeWorkload([], [{ accountId: 'acc-x' }], TODAY);
    assert.equal(w.people[0].name, 'Unknown');
  });

  test('rebalance hint triggers when one person has 4+ items and at least double the lightest', () => {
    const issues = [issue('acc-asha'), issue('acc-asha'), issue('acc-asha'), issue('acc-asha'), issue('acc-asha'), issue('acc-ben')];
    const w = computeWorkload(issues, MEMBERS, TODAY);
    assert.ok(w.hint, 'expected a hint');
    assert.equal(w.hint.from.name, 'Asha');
    assert.equal(w.hint.to.name, 'Chen'); // Chen has 0, the lightest
    assert.equal(w.hint.move, 2); // floor((5 - 0) / 2)
  });

  test('rebalance hint at the exact threshold: 4 items vs 2', () => {
    const members = MEMBERS.slice(0, 2);
    const issues = [issue('acc-asha'), issue('acc-asha'), issue('acc-asha'), issue('acc-asha'), issue('acc-ben'), issue('acc-ben')];
    const w = computeWorkload(issues, members, TODAY);
    assert.ok(w.hint);
    assert.equal(w.hint.move, 1);
  });

  test('no hint when the busiest person has fewer than 4 items', () => {
    const issues = [issue('acc-asha'), issue('acc-asha'), issue('acc-asha')];
    const w = computeWorkload(issues, MEMBERS, TODAY);
    assert.equal(w.busiest.open, 3);
    assert.equal(w.hint, null);
  });

  test('no hint when work is fairly even (busiest less than double the lightest)', () => {
    const members = MEMBERS.slice(0, 2);
    const issues = [...Array(5)].map(() => issue('acc-asha')).concat([...Array(3)].map(() => issue('acc-ben')));
    const w = computeWorkload(issues, members, TODAY);
    assert.equal(w.busiest.open, 5);
    assert.equal(w.lightest.open, 3);
    assert.equal(w.hint, null);
  });

  test('no hint for a one-person team', () => {
    const issues = [...Array(6)].map(() => issue('acc-asha'));
    const w = computeWorkload(issues, MEMBERS.slice(0, 1), TODAY);
    assert.equal(w.busiest.accountId, w.lightest.accountId);
    assert.equal(w.hint, null);
  });

  test('empty team and no issues', () => {
    const w = computeWorkload([], [], TODAY);
    assert.equal(w.open, 0);
    assert.deepEqual(w.people, []);
    assert.equal(w.busiest, null);
    assert.equal(w.lightest, null);
    assert.equal(w.hint, null);
    assert.equal(w.pressure, 0);
  });

  test('handles missing inputs', () => {
    const w = computeWorkload(undefined, undefined, TODAY);
    assert.equal(w.open, 0);
    assert.equal(w.hint, null);
  });

  test('pressure weighs overdue and unassigned work and is capped at 100', () => {
    // (open 2 + 3 x overdue 1 + 2 x unassigned 1) / 3 members x 10 = 23.3 -> 23
    const w = computeWorkload([issue('acc-asha', '2026-12-01'), issue(null)], MEMBERS, TODAY);
    assert.equal(w.pressure, 23);
    const many = [...Array(40)].map(() => issue(null, '2026-01-01'));
    assert.equal(computeWorkload(many, MEMBERS, TODAY).pressure, 100);
  });
});

describe('jqlString', () => {
  test('wraps a plain value in double quotes', () => {
    assert.equal(jqlString('Legal'), '"Legal"');
  });

  test('escapes double quotes', () => {
    assert.equal(jqlString('The "A" Team'), '"The \\"A\\" Team"');
  });

  test('escapes backslashes', () => {
    assert.equal(jqlString('R\\D'), '"R\\\\D"');
  });

  test('escapes a backslash before a quote so the quote cannot close the string', () => {
    // Input: a\"  ->  "a\\\""
    assert.equal(jqlString('a\\"'), '"a\\\\\\""');
  });

  test('turns non-strings into strings', () => {
    assert.equal(jqlString(42), '"42"');
  });

  test('a team UUID is passed through unchanged inside quotes', () => {
    assert.equal(`teamId = ${jqlString(LEGAL)}`, `teamId = "${LEGAL}"`);
  });
});

describe('findTeamByName', () => {
  const cache = {
    a: { id: 'a', name: 'Legal Ops' },
    b: { id: 'b', name: 'Legal' },
    c: { id: 'c', name: 'Front End Wizards' },
  };

  test('exact match ignores case and surrounding spaces', () => {
    assert.equal(findTeamByName(cache, '  LEGAL ').id, 'b');
  });

  test('an exact match beats an earlier partial match', () => {
    // "Legal Ops" comes first in the cache but "Legal" is an exact match.
    assert.equal(findTeamByName(cache, 'legal').id, 'b');
  });

  test('falls back to a partial match', () => {
    assert.equal(findTeamByName(cache, 'wizards').id, 'c');
    assert.equal(findTeamByName(cache, 'ops').id, 'a');
  });

  test('returns null when nothing matches', () => {
    assert.equal(findTeamByName(cache, 'Finance'), null);
  });

  test('returns null for an empty name or an empty cache', () => {
    assert.equal(findTeamByName(cache, ''), null);
    assert.equal(findTeamByName(cache, null), null);
    assert.equal(findTeamByName(null, 'Legal'), null);
    assert.equal(findTeamByName({}, 'Legal'), null);
  });

  // Known bug (logic.js not changed here): a cached team with no name is compared as the text
  // "undefined", so any search that is part of that word ("fin", "in", "def") matches it.
  // Teams seen only on an issue can be stored without a name (teams.js rememberTeams).
  test('a team without a name does not match unrelated searches', () => {
    const withNameless = { x: { id: 'x' }, f: { id: 'f', name: 'Finance' } };
    assert.equal(findTeamByName(withNameless, 'fin').id, 'f');
  });
});
