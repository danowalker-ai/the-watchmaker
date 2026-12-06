// The game's only door to haptics. Inside the iPhone shell, moments go to Core Haptics;
// in a plain browser every call is a silent no-op.
import { PATTERNS } from './haptic-patterns.js';

let bridge, enabled = false, strength = 1, tuning = {}, nextId = 1;
const clamp = v => Math.max(0, Math.min(1, v));

function send(msg) {
  if (!bridge) return;
  try { bridge.postMessage(msg); } catch { /* shell gone: ignore */ }
}

// A transient alone lasts a few milliseconds and reads as faint on the phone. Firm taps (>= 0.6)
// get a short continuous "body" at the same moment, which the hand feels as weight.
// Strength above 1 can't raise intensity past Core Haptics' ceiling, so it lengthens the body instead.
function withBody(events, scale, shift) {
  const out = [];
  for (const e of events) {
    const intensity = clamp(e.intensity * scale), sharpness = clamp(e.sharpness + shift);
    out.push({ ...e, intensity, sharpness });
    if (e.type === 'transient' && e.intensity >= 0.6) {
      const extra = Math.max(0, strength - 1);
      out.push({ type: 'continuous', time: e.time, duration: +(0.05 + 0.05 * e.intensity + 0.08 * extra).toFixed(3),
                 intensity: clamp(Math.max(0.8 * Math.min(1, scale), intensity)), sharpness: clamp(sharpness * 0.6) });
    }
  }
  return out;
}

function built() {
  const out = {};
  for (const [name, p] of Object.entries(PATTERNS)) {
    const tu = tuning[name] || {};
    const iS = (tu.intensityScale ?? 1) * strength, sS = tu.sharpnessShift ?? 0;
    out[name] = { ...p, events: withBody(p.events, iS, sS) };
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
