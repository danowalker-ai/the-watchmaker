// Pure helpers for changing settings and haptic tuning.
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Number(v)));
const RULES = {
  music: v => clamp(v, 0, 1), ambience: v => clamp(v, 0, 1), effects: v => clamp(v, 0, 1),
  hapticStrength: v => clamp(v, 0, 1.5), haptics: v => !!v, reducedMotion: v => !!v,
  season: v => (['spring', 'summer', 'autumn', 'winter'].includes(v) ? v : 'calendar'),
  weather: v => (['rain', 'wind', 'clear'].includes(v) ? v : 'auto'),
};

export function updateSetting(state, key, value) {
  if (!RULES[key]) return state;
  return { ...state, settings: { ...state.settings, [key]: RULES[key](value) } };
}

export function updateTuning(state, name, { intensityScale = 1, sharpnessShift = 0 }) {
  const t = { intensityScale: clamp(intensityScale, 0, 2), sharpnessShift: clamp(sharpnessShift, -0.5, 0.5) };
  const tuning = { ...state.tuning };
  if (t.intensityScale === 1 && t.sharpnessShift === 0) delete tuning[name]; else tuning[name] = t;
  return { ...state, tuning };
}

import { freshState } from './save.js';
/** Back to factory settings and haptic tuning; the player's progress is untouched. */
export function restoreDefaults(state) {
  const f = freshState();
  return { ...state, settings: f.settings, tuning: {} };
}
