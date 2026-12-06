import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import * as H from '../js/haptics.js';
import { PATTERNS } from '../js/haptic-patterns.js';

function fakeBridge() { const sent = []; return { sent, postMessage: m => sent.push(JSON.parse(JSON.stringify(m))) }; }
function fakeDoc() {
  const ls = {}; return { hidden: false, visibilityState: 'visible',
    addEventListener: (t, f) => { (ls[t] ||= []).push(f); }, fire(t) { (ls[t] || []).forEach(f => f()); } };
}
const on = { haptics: true, hapticStrength: 1 };

test('configure sends every pattern once', () => {
  const b = fakeBridge(); H.initHaptics(on, {}, b, fakeDoc());
  const cfg = b.sent.filter(m => m.op === 'configure');
  assert.equal(cfg.length, 1);
  assert.deepEqual(Object.keys(cfg[0].patterns).sort(), Object.keys(PATTERNS).sort());
});
test('feel sends play', () => {
  const b = fakeBridge(); H.initHaptics(on, {}, b, fakeDoc());
  H.feel('tool_pickup');
  assert.deepEqual(b.sent.at(-1), { op: 'play', name: 'tool_pickup' });
});
test('haptics off sends nothing after configure', () => {
  const b = fakeBridge(); H.initHaptics({ haptics: false, hapticStrength: 1 }, {}, b, fakeDoc());
  const n = b.sent.length;
  H.feel('tool_pickup'); const id = H.feelStart('press_build'); H.feelUpdate(id, 0.5, 0.5); H.feelStop(id);
  assert.equal(b.sent.length, n);
});
test('unknown name is ignored', () => {
  const b = fakeBridge(); H.initHaptics(on, {}, b, fakeDoc());
  const n = b.sent.length;
  assert.doesNotThrow(() => H.feel('unknown'));
  assert.equal(b.sent.length, n);
});
test('strength 0.5 halves intensities', () => {
  const b = fakeBridge(); H.initHaptics({ haptics: true, hapticStrength: 0.5 }, {}, b, fakeDoc());
  const p = b.sent[0].patterns.spring_bar_release.events[0];
  assert.equal(p.intensity, PATTERNS.spring_bar_release.events[0].intensity * 0.5);
});
test('feelStart ids are distinct and stopAll is sent', () => {
  const b = fakeBridge(); H.initHaptics(on, {}, b, fakeDoc());
  const a = H.feelStart('press_build'), c = H.feelStart('press_build');
  assert.notEqual(a, c);
  assert.deepEqual(b.sent.find(m => m.op === 'start'), { op: 'start', name: 'press_build', id: a });
  H.feelUpdate(a, 0.6, 0.4);
  assert.deepEqual(b.sent.at(-1), { op: 'update', id: a, intensity: 0.6, sharpness: 0.4 });
  H.feelStopAll();
  assert.deepEqual(b.sent.at(-1), { op: 'stopAll' });
});
test('page hidden stops everything', () => {
  const b = fakeBridge(); const d = fakeDoc(); H.initHaptics(on, {}, b, d);
  H.feelStart('press_build'); d.hidden = true; d.visibilityState = 'hidden'; d.fire('visibilitychange');
  assert.deepEqual(b.sent.at(-1), { op: 'stopAll' });
});
test('no error-style patterns exist', () => {
  for (const k of Object.keys(PATTERNS)) assert.doesNotMatch(k, /error|fail|wrong/);
});
test('no bridge means no-ops', () => {
  H.initHaptics(on, {}, undefined, fakeDoc());
  assert.doesNotThrow(() => { H.feel('tool_pickup'); const id = H.feelStart('press_build'); H.feelUpdate(id, 1, 1); H.feelStop(id); H.feelStopAll(); });
});
test('tuning scales and re-sends configure; export round-trips', () => {
  const b = fakeBridge(); H.initHaptics(on, {}, b, fakeDoc());
  H.setTuning('caseback_pop', { intensityScale: 0.5, sharpnessShift: 0.1 });
  const cfg = b.sent.filter(m => m.op === 'configure').at(-1);
  const base = PATTERNS.caseback_pop.events[0];
  assert.equal(cfg.patterns.caseback_pop.events[0].intensity, base.intensity * 0.5);
  assert.ok(Math.abs(cfg.patterns.caseback_pop.events[0].sharpness - (base.sharpness + 0.1)) < 1e-9);
  assert.deepEqual(JSON.parse(H.exportTuning()), { caseback_pop: { intensityScale: 0.5, sharpnessShift: 0.1 } });
});
test('values are clamped to 0..1', () => {
  const b = fakeBridge(); H.initHaptics({ haptics: true, hapticStrength: 2 }, {}, b, fakeDoc());
  for (const p of Object.values(b.sent[0].patterns)) for (const e of p.events) {
    assert.ok(e.intensity >= 0 && e.intensity <= 1); assert.ok(e.sharpness >= 0 && e.sharpness <= 1);
  }
});
test('pattern table covers the design map', () => {
  const need = ['tool_pickup','press_begin','press_build','spring_bar_release','spring_bar_seat','pin_release','band_click','clasp_close','caseback_pry','caseback_pop','battery_seat','gasket_slide','caseback_close','bubble_pop','screen_wipe','snap_guide','seconds_start','stamp','envelope_open','repair_complete'];
  assert.deepEqual(Object.keys(PATTERNS).sort(), need.sort());
  assert.deepEqual(H.patternNames().sort(), need.sort());
});
test('curve points are 0..1 multipliers and are not scaled by strength', () => {
  const b = fakeBridge(); H.initHaptics({ haptics: true, hapticStrength: 0.5 }, {}, b, fakeDoc());
  assert.deepEqual(b.sent[0].patterns.repair_complete.curves, PATTERNS.repair_complete.curves);
  for (const p of Object.values(PATTERNS)) for (const cv of p.curves || []) for (const [, y] of cv.points) assert.ok(y >= 0 && y <= 1);
});
test('firm taps get a short continuous body so they feel solid', () => {
  const b = fakeBridge(); H.initHaptics(on, {}, b, fakeDoc());
  const ev = b.sent[0].patterns.spring_bar_release.events;
  const body = ev.find(e => e.type === 'continuous' && e.time === 0);
  assert.ok(body, 'no body under spring_bar_release');
  assert.ok(body.duration >= 0.05 && body.duration <= 0.12);
  assert.ok(body.intensity >= 0.8);
  // light ticks stay crisp
  assert.ok(!b.sent[0].patterns.snap_guide.events.some(e => e.type === 'continuous'));
});
test('strength above 1 makes bodies longer instead of clipping', () => {
  const b1 = fakeBridge(); H.initHaptics({ haptics: true, hapticStrength: 1 }, {}, b1, fakeDoc());
  const b2 = fakeBridge(); H.initHaptics({ haptics: true, hapticStrength: 1.5 }, {}, b2, fakeDoc());
  const d = b => b.sent[0].patterns.stamp.events.find(e => e.type === 'continuous').duration;
  assert.ok(d(b2) > d(b1));
});
