import { test } from 'node:test';
import assert from 'node:assert/strict';
import { R04 } from '../js/repairs/r04-strap.js';
import { watchSVG } from '../js/art/watch.js';
import { JOBS } from '../js/jobs.js';

test('R04 steps in order', () => {
  assert.equal(R04.id, 'r04');
  assert.deepEqual(R04.steps.map(s => s.id), ['pick_width', 'pick_style', 'release_bars', 'fit_strap', 'seat_bars']);
  for (const s of R04.steps) assert.ok(s.prompt && typeof s.mount === 'function');
});
test('strap ends come off one at a time', () => {
  const s = watchSVG(JOBS[3].watch, { strapEnds: { top: 'removed' } });
  assert.equal((s.match(/data-part="strap"/g) || []).length, 1);
  assert.match(s, /data-part="strap" data-end="bottom"/);
});
