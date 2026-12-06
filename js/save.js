// Versioned save over localStorage. Anything unreadable starts fresh at the bench.
export const SAVE_VERSION = 1;
const KEY = 'watchmaker.save';

export function freshState() {
  return {
    version: SAVE_VERSION,
    jobIndex: 0,
    loopStep: 'envelope',
    repairStep: 0,
    tally: 0,
    journal: [],
    settings: { music: 1, ambience: 1, effects: 1, haptics: true, hapticStrength: 1.3, reducedMotion: false, season: 'calendar', weather: 'auto' },
    tuning: {},
    repairData: {},
    desk: null,
  };
}

function defaultStorage() {
  try { return globalThis.localStorage; } catch { return undefined; }
}

export function loadSave(storage = defaultStorage()) {
  try {
    const raw = storage?.getItem(KEY);
    if (!raw) return freshState();
    const s = JSON.parse(raw);
    if (!s || s.version !== SAVE_VERSION) return freshState();
    const f = freshState();
    return { ...f, ...s, settings: { ...f.settings, ...s.settings }, tuning: s.tuning || {} };
  } catch {
    return freshState();
  }
}

export function writeSave(state, storage = defaultStorage()) {
  try { storage?.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or denied: keep playing */ }
}
