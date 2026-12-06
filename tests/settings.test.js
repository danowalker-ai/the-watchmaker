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
