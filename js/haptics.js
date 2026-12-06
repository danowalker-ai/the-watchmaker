// The game's only door to haptics. Inside the iPhone shell, moments go to Core Haptics;
// in a plain browser every call is a silent no-op.
import { PATTERNS } from './haptic-patterns.js';

let bridge, enabled = false, strength = 1, tuning = {}, nextId = 1;
const clamp = v => Math.max(0, Math.min(1, v));

function send(msg) {
  if (!bridge) return;
  try { bridge.postMessage(msg); } catch { /* shell gone: ignore */ }
}

function built() {
  const out = {};
  for (const [name, p] of Object.entries(PATTERNS)) {
    const tu = tuning[name] || {};
    const iS = (tu.intensityScale ?? 1) * strength, sS = tu.sharpnessShift ?? 0;
    out[name] = {
      ...p,
      events: p.events.map(e => ({ ...e, intensity: clamp(e.intensity * iS), sharpness: clamp(e.sharpness + sS) })),
      ...(p.curves ? { curves: p.curves.map(cv => ({ ...cv, points: cv.points.map(([x, y]) => [x, cv.param === 'intensity' ? clamp(y * iS) : y]) })) } : {}),
    };
  }
  return out;
}

export function initHaptics(settings, tun = {}, br = globalThis.window?.webkit?.messageHandlers?.haptics, doc = globalThis.document) {
  bridge = br; enabled = !!settings.haptics; strength = settings.hapticStrength ?? 1; tuning = { ...tun };
  send({ op: 'configure', patterns: built() });
  doc?.addEventListener?.('visibilitychange', () => { if (doc.hidden || doc.visibilityState === 'hidden') send({ op: 'stopAll' }); });
  globalThis.addEventListener?.('pagehide', () => send({ op: 'stopAll' }));
}

export function setHapticSettings(settings) {
  enabled = !!settings.haptics; strength = settings.hapticStrength ?? 1;
  send({ op: 'configure', patterns: built() });
}

export function feel(name) { if (enabled && PATTERNS[name]) send({ op: 'play', name }); }
export function feelStart(name) {
  const id = nextId++;
  if (enabled && PATTERNS[name]) send({ op: 'start', name, id });
  return id;
}
export function feelUpdate(id, intensity, sharpness) { if (enabled) send({ op: 'update', id, intensity: clamp(intensity), sharpness: Math.max(-1, Math.min(1, sharpness)) }); }
export function feelStop(id) { if (enabled) send({ op: 'stop', id }); }
export function feelStopAll() { send({ op: 'stopAll' }); }

export function setTuning(name, t) { tuning[name] = { ...t }; send({ op: 'configure', patterns: built() }); }
export function getTuning() { return JSON.parse(JSON.stringify(tuning)); }
export function exportTuning() { return JSON.stringify(tuning); }
export function patternNames() { return Object.keys(PATTERNS); }
