import { test } from 'node:test';
import assert from 'node:assert/strict';
import { R03 } from '../js/repairs/r03-bracelet.js';

test('R03 steps in order', () => {
  assert.equal(R03.id, 'r03');
  assert.deepEqual(R03.steps.map(s => s.id), ['find_links', 'push_pins', 'remove_links', 'rejoin', 'clasp', 'check_fit']);
  for (const s of R03.steps) assert.ok(s.prompt && typeof s.mount === 'function');
});
