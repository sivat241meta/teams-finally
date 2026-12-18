import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planRebalance, rankAssignees } from '../src/lib/logic.js';

const people = [
  { accountId: 'c', name: 'Cassi', open: 4 },
  { accountId: 'k', name: 'Kevin', open: 1 },
  { accountId: 's', name: 'Siva', open: 0 },
];
const issues = [
  { key: 'P-1', summary: 'a', duedate: '2026-12-15', assigneeId: 'c' },
  { key: 'P-2', summary: 'b', duedate: '2026-12-17', assigneeId: 'c' },
  { key: 'P-3', summary: 'c', duedate: '2026-12-22', assigneeId: 'c' },
  { key: 'P-4', summary: 'd', duedate: '2026-12-24', assigneeId: 'c', inProgress: true },
  { key: 'P-5', summary: 'e', duedate: '2026-12-27', assigneeId: 'k' },
];

test('moves two items from the busiest person and evens the load', () => {
  const plan = planRebalance(people, issues);
  assert.equal(plan.moves.length, 2);
  assert.ok(plan.moves.every((m) => m.from.accountId === 'c'));
  const maxAfter = Math.max(...plan.after.map((p) => p.open));
  const minAfter = Math.min(...plan.after.map((p) => p.open));
  assert.ok(maxAfter - minAfter <= 1);
});

test('prefers items not in progress with the latest due date', () => {
  const plan = planRebalance(people, issues);
  assert.equal(plan.moves[0].key, 'P-3'); // latest due among not-in-progress items
  assert.ok(!plan.moves.some((m) => m.key === 'P-4'));
});

test('does nothing when the load is already even', () => {
  const plan = planRebalance([{ accountId: 'a', name: 'A', open: 2 }, { accountId: 'b', name: 'B', open: 1 }], [
    { key: 'X-1', assigneeId: 'a' }, { key: 'X-2', assigneeId: 'a' }, { key: 'X-3', assigneeId: 'b' },
  ]);
  assert.equal(plan.moves.length, 0);
});

test('respects maxMoves and ignores items assigned outside the team', () => {
  const plan = planRebalance(people, [...issues, { key: 'O-1', assigneeId: 'outsider' }], { maxMoves: 1 });
  assert.equal(plan.moves.length, 1);
  assert.notEqual(plan.moves[0].key, 'O-1');
});

test('rankAssignees puts the least-loaded person first and flags the current assignee', () => {
  const ranked = rankAssignees([{ accountId: 'c', name: 'Cassi' }, { accountId: 's', name: 'Siva' }], { c: 4, s: 0 }, 'c');
  assert.equal(ranked[0].accountId, 's');
  assert.equal(ranked[1].isCurrent, true);
});
