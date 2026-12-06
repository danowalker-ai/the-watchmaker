import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rainChance, weatherLayer, RAIN_SOUNDS } from '../js/weather.js';

const rng = (...vals) => { let i = 0; return () => vals[i++ % vals.length]; };

test('rain is likelier in spring and autumn than summer and winter', () => {
  assert.ok(rainChance('spring') > rainChance('summer'));
  assert.ok(rainChance('autumn') > rainChance('winter'));
});
test('auto weather rains when the roll is under the chance, and picks a variation', () => {
  const r = weatherLayer('autumn', 'auto', rng(0.01, 0.99));
  assert.ok(RAIN_SOUNDS.includes(r));
  assert.equal(r, RAIN_SOUNDS.at(-1));
  assert.equal(weatherLayer('autumn', 'auto', rng(0.99)), null);
});
test('rainy and clear choices override the dice', () => {
  assert.ok(RAIN_SOUNDS.includes(weatherLayer('summer', 'rain', rng(0.99, 0))));
  assert.equal(weatherLayer('autumn', 'clear', rng(0)), null);
});
test('five rain sounds, all present', async () => {
  const { existsSync } = await import('node:fs');
  assert.equal(RAIN_SOUNDS.length, 5);
  for (const f of RAIN_SOUNDS) assert.ok(existsSync(`assets/audio/${f}.m4a`), f);
});
