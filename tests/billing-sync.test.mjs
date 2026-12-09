import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const source = readFileSync(new URL('../ipad/assets/js/legacy/sitedesk-core.js', import.meta.url), 'utf8');
const readSection = (s, e) => source.slice(source.indexOf(s), source.indexOf(e));
const state = {};
const scope = vm.createContext({state});
vm.runInContext(readSection('function billingSyncKey(', 'async function siteDeskRestoreDbSnapshotIfNeeded(') +
  readSection('function mergedDefectDeletions(', 'function applyDefectDeletions(') +
  readSection('const CLOUD_PROTECTED_COLLECTIONS=', 'async function cloudPull('), scope);
const a = { id: 'one', projectId: 'site-a', amount: 100 };
const a2 = { id: 'one', projectId: 'site-b', amount: 200 };
const b = { id: 'two', projectId: 'site-a', amount: 300 };
const mark = (item, deleted, changedAt) => ({ id: item.id, projectId: item.projectId, deleted, changedAt });
const t1 = '2026-12-09T12:00:00.000Z', t2 = '2026-12-09T12:30:00.000Z';
const asJson = (x) => JSON.parse(JSON.stringify(x));
test('cloud deletion suppresses stale invoice, not another project or unlinked records', () => {
  const snapshot = {billings: [a, a2, b], workStatements: [{id:'statement-a'}]};
  scope.applyBillingSyncMarks(snapshot, [mark(a, true, t1)]);
  assert.deepEqual(snapshot.billings, [a2, b]);
  assert.deepEqual(snapshot.workStatements, [{id:'statement-a'}]);
});
test('an older device cannot put its stale billing back into the cloud pull merge', () => {
  state.billings = [a, b];
  state.billingSyncMarks = [];
  const remote = {billings: [], billingSyncMarks: [mark(a, true, t1)]};
  assert.deepEqual(asJson(scope.cloudMissingLocalRecords(remote)), [{key:'billings',id:b.id}]);
});
test('preserves local deletions while importing an older snapshot', () => {
  const snapshot = {billings: [a, b]};
  scope.markBillingSyncChange(snapshot, a, true);
  assert.deepEqual(snapshot.billings, [b]);
  const stale = {billings: [a, b]};
  scope.applyBillingSyncMarks(stale, snapshot.billingSyncMarks);
  assert.deepEqual(stale.billings, [b]);
});
test('explicit later restore wins, same-time deletion wins deterministically', () => {
  const snapshot = {billings:[a]};
  scope.applyBillingSyncMarks(snapshot, [mark(a, true, t1), mark(a, false, t2)]);
  assert.deepEqual(snapshot.billings, [a]);
  const simultaneous = {billings:[a]};
  scope.applyBillingSyncMarks(simultaneous, [mark(a,false,t2),mark(a,true,t2)]);
  assert.deepEqual(simultaneous.billings, []);
});
test('legacy snapshots without markers preserve billing', () => {
  const snapshot = {billings:[a,b]};
  scope.applyBillingSyncMarks(snapshot);
  assert.deepEqual(snapshot,{billings:[a,b]});
});
