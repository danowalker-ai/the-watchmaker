import { test } from 'node:test';
import assert from 'node:assert/strict';
import { R01 } from '../js/repairs/r01-band.js';
import { watchSVG } from '../js/art/watch.js';
import { JOBS } from '../js/jobs.js';

test('R01 steps in order', () => {
  assert.equal(R01.id, 'r01');
  assert.deepEqual(R01.steps.map(s => s.id), ['release_old', 'remove_old', 'choose_band', 'attach_new', 'fit']);
  for (const s of R01.steps) assert.ok(s.prompt && typeof s.mount === 'function');
});
test('band ends can be removed one at a time', () => {
  const s = watchSVG(JOBS[0].watch, { bandEnds: { top: 'removed' } });
  assert.equal((s.match(/data-part="band"/g) || []).length, 1);
  assert.match(s, /data-part="band" data-end="bottom"/);
  assert.ok(!/data-part="release_button" data-end="top"/.test(s));
});
test('band colour can be swapped', () => {
  assert.notEqual(watchSVG(JOBS[0].watch, { strapKind: 'sport_loop' }), watchSVG(JOBS[0].watch));
});
