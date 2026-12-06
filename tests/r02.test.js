import { test } from 'node:test';
import assert from 'node:assert/strict';
import { R02 } from '../js/repairs/r02-protector.js';

test('R02 steps in order', () => {
  assert.equal(R02.id, 'r02');
  assert.deepEqual(R02.steps.map(s => s.id), ['wipe', 'blow', 'align', 'lay', 'smooth']);
  for (const s of R02.steps) assert.ok(s.prompt && typeof s.mount === 'function');
});
