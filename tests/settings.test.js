import { test } from 'node:test';
import assert from 'node:assert/strict';
import { updateSetting, updateTuning } from '../js/settings-model.js';
import { freshState } from '../js/save.js';

test('volumes clamp to 0..1 and do not mutate', () => {
  const s = freshState();
  const t = updateSetting(s, 'music', 1.7);
  assert.equal(t.settings.music, 1); assert.equal(s.settings.music, 1);
  assert.equal(updateSetting(s, 'effects', -2).settings.effects, 0);
});
test('haptics strength clamps to 0..1.5, toggles are booleans', () => {
  const s = freshState();
  assert.equal(updateSetting(s, 'hapticStrength', 3).settings.hapticStrength, 1.5);
  assert.equal(updateSetting(s, 'haptics', 0).settings.haptics, false);
  assert.equal(updateSetting(s, 'reducedMotion', 'yes').settings.reducedMotion, true);
});
test('unknown settings are ignored', () => {
  const s = freshState();
  assert.deepEqual(updateSetting(s, 'nonsense', 1), s);
});
test('tuning clamps and drops defaults', () => {
  const s = freshState();
  const t = updateTuning(s, 'stamp', { intensityScale: 5, sharpnessShift: -2 });
  assert.deepEqual(t.tuning.stamp, { intensityScale: 2, sharpnessShift: -0.5 });
  assert.equal(updateTuning(t, 'stamp', { intensityScale: 1, sharpnessShift: 0 }).tuning.stamp, undefined);
});
test('restore defaults resets settings and tuning but keeps progress', async () => {
  const { restoreDefaults } = await import('../js/settings-model.js');
  const played = { ...freshState(), jobIndex: 3, journal: ['maren'], desk: 'swiss',
    settings: { ...freshState().settings, music: 0.1, hapticStrength: 0.4, haptics: false }, tuning: { stamp: { intensityScale: 0.2, sharpnessShift: 0 } } };
  const r = restoreDefaults(played);
  assert.deepEqual(r.settings, freshState().settings);
  assert.deepEqual(r.tuning, {});
  assert.equal(r.jobIndex, 3); assert.deepEqual(r.journal, ['maren']); assert.equal(r.desk, 'swiss');
});
test('season choice accepts the four seasons or follows the calendar', () => {
  const s = freshState();
  assert.equal(updateSetting(s, 'season', 'autumn').settings.season, 'autumn');
  assert.equal(updateSetting(s, 'season', 'monsoon').settings.season, 'calendar');
});
test('weather choice is auto, rain or clear', () => {
  const s = freshState();
  assert.equal(s.settings.weather, 'auto');
  assert.equal(updateSetting(s, 'weather', 'rain').settings.weather, 'rain');
  assert.equal(updateSetting(s, 'weather', 'hail').settings.weather, 'auto');
});
test('weather choice also allows windy', () => {
  assert.equal(updateSetting(freshState(), 'weather', 'wind').settings.weather, 'wind');
});
