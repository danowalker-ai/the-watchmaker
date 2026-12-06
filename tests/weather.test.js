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
test('thunder only with rain, at unhurried random gaps, from four variations', async () => {
  const { thunderPlan, THUNDER_SOUNDS } = await import('../js/weather.js');
  const { existsSync } = await import('node:fs');
  assert.equal(THUNDER_SOUNDS.length, 4);
  for (const f of THUNDER_SOUNDS) assert.ok(existsSync(`assets/audio/${f}.m4a`), f);
  assert.equal(thunderPlan(null, rng(0.5)), null);
  const lo = thunderPlan('Gentle_Rain_Roof_1', rng(0, 0)), hi = thunderPlan('Gentle_Rain_Roof_1', rng(0.999, 0.999));
  assert.equal(lo.delayMs, 45000); assert.ok(hi.delayMs <= 150000 && hi.delayMs > 140000);
  assert.equal(lo.sound, THUNDER_SOUNDS[0]); assert.equal(hi.sound, THUNDER_SOUNDS.at(-1));
});
