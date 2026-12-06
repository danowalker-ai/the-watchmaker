import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seasonOf, seasonLayer } from '../js/seasons.js';

test('calendar seasons, northern hemisphere', () => {
  assert.equal(seasonOf(2), 'spring');   // March (0-based month)
  assert.equal(seasonOf(5), 'summer');
  assert.equal(seasonOf(9), 'autumn');
  assert.equal(seasonOf(11), 'winter');
  assert.equal(seasonOf(0), 'winter');
});
test('a chosen season overrides the calendar', () => {
  assert.equal(seasonOf(11, 'spring'), 'spring');
  assert.equal(seasonOf(11, 'calendar'), 'winter');
});
test('spring birdsong plays by day only; seasons without sounds are silent', () => {
  assert.equal(seasonLayer('spring', 9), 'Spring_Birdsong');
  assert.equal(seasonLayer('spring', 21), null);
  assert.equal(seasonLayer('winter', 9), 'Winter_Hush');
});
test('summer afternoon plays by day', () => {
  assert.equal(seasonLayer('summer', 14), 'Summer_Afternoon');
  assert.equal(seasonLayer('summer', 23), null);
});
test('every season sound file exists', async () => {
  const { existsSync } = await import('node:fs');
  const { SOUND_FILES } = await import('../js/seasons.js');
  for (const f of SOUND_FILES) assert.ok(existsSync(`assets/audio/${f}.m4a`), f);
});
test('autumn wind and leaves play by day', () => {
  assert.equal(seasonLayer('autumn', 10), 'Autumn_Wind_Leaves');
  assert.equal(seasonLayer('autumn', 22), null);
});
test('winter hush plays day and night', () => {
  assert.equal(seasonLayer('winter', 9), 'Winter_Hush');
  assert.equal(seasonLayer('winter', 23), 'Winter_Hush');
});
test('the stove crackles all winter and on autumn evenings only', async () => {
  const { stoveLayer, STOVE_SOUNDS } = await import('../js/seasons.js');
  const { existsSync } = await import('node:fs');
  assert.equal(STOVE_SOUNDS.length, 4);
  for (const f of STOVE_SOUNDS) assert.ok(existsSync(`assets/audio/${f}.m4a`), f);
  const r = () => 0.6;
  assert.ok(STOVE_SOUNDS.includes(stoveLayer('winter', 11, r)));
  assert.ok(STOVE_SOUNDS.includes(stoveLayer('autumn', 20, r)));
  assert.equal(stoveLayer('autumn', 11, r), null);
  assert.equal(stoveLayer('summer', 21, r), null);
  assert.equal(stoveLayer('winter', 3, () => 0.999), STOVE_SOUNDS.at(-1));
});
