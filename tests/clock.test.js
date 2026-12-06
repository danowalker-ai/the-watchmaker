import { test } from 'node:test';
import assert from 'node:assert/strict';
import { msToNextChime } from '../js/clock.js';
import { DESKS } from '../js/desks.js';

test('next chime is the coming hour or half hour', () => {
  assert.equal(msToNextChime(new Date(2026, 11, 6, 10, 20, 0, 0)), 10 * 60 * 1000);
  assert.equal(msToNextChime(new Date(2026, 11, 6, 10, 45, 30, 0)), 14 * 60 * 1000 + 30 * 1000);
  assert.equal(msToNextChime(new Date(2026, 11, 6, 10, 30, 0, 0)), 30 * 60 * 1000);
});
test('each workshop clock has its own chime', async () => {
  const { existsSync } = await import('node:fs');
  const chimes = DESKS.map(d => d.chime);
  assert.equal(new Set(chimes).size, 4);
  for (const c of chimes) assert.ok(c && existsSync(`assets/audio/${c}.m4a`), c);
});
