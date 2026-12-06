import { test } from 'node:test';
import assert from 'node:assert/strict';
import { R05 } from '../js/repairs/r05-battery.js';

test('R05 steps in order', () => {
  assert.equal(R05.id, 'r05');
  assert.deepEqual(R05.steps.map(s => s.id), ['find_notch', 'pry', 'swap_battery', 'check_gasket', 'press_close', 'watch_start']);
  for (const s of R05.steps) assert.ok(s.prompt && typeof s.mount === 'function');
});
