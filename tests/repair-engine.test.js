import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runRepair } from '../js/repair-engine.js';

function fakeModule(log) {
  return { id: 'rx', steps: ['a', 'b', 'c'].map(id => ({ id, prompt: id, mount: async () => { log.push(id); } })) };
}

test('steps run in order and repairStep is saved after each', async () => {
  const log = [], saves = []; const state = { repairStep: 0 };
  await runRepair(fakeModule(log), {}, { state, save: () => saves.push(state.repairStep), stage: {} });
  assert.deepEqual(log, ['a', 'b', 'c']);
  assert.deepEqual(saves, [1, 2, 3]);
});
test('resumes at the saved step', async () => {
  const log = []; const state = { repairStep: 2 };
  await runRepair(fakeModule(log), {}, { state, save() {}, stage: {} });
  assert.deepEqual(log, ['c']);
});
test('onStep reports each prompt before mounting', async () => {
  const log = [], prompts = []; const state = { repairStep: 0 };
  await runRepair(fakeModule(log), {}, { state, save() {}, stage: {}, onStep: (s, i, n) => prompts.push(`${s.prompt}${i}/${n}`) });
  assert.deepEqual(prompts, ['a0/3', 'b1/3', 'c2/3']);
});
