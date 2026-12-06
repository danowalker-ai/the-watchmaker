import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSave, writeSave, freshState, SAVE_VERSION } from '../js/save.js';

function fakeStorage(init = {}) {
  const d = { ...init };
  return { getItem: k => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, data: d };
}

test('empty storage gives a fresh state', () => {
  assert.deepEqual(loadSave(fakeStorage()), freshState());
});
test('corrupt json gives a fresh state', () => {
  assert.deepEqual(loadSave(fakeStorage({ 'watchmaker.save': '{not json' })), freshState());
});
test('older version gives a fresh state', () => {
  const old = { ...freshState(), version: 0, tally: 99 };
  assert.deepEqual(loadSave(fakeStorage({ 'watchmaker.save': JSON.stringify(old) })), freshState());
});
test('round trip keeps the state', () => {
  const s = fakeStorage();
  const st = { ...freshState(), jobIndex: 2, loopStep: 'repair', repairStep: 3, tally: 140, journal: ['nurse'] };
  writeSave(st, s);
  assert.deepEqual(loadSave(s), st);
});
test('fresh settings defaults', () => {
  assert.equal(freshState().version, SAVE_VERSION);
  assert.deepEqual(freshState().settings, { music: 1, ambience: 1, effects: 1, haptics: true, hapticStrength: 1.3, reducedMotion: false, season: 'calendar', weather: 'auto' });
});
test('storage that throws gives a fresh state and write does not throw', () => {
  const bad = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
  assert.deepEqual(loadSave(bad), freshState());
  assert.doesNotThrow(() => writeSave(freshState(), bad));
});
