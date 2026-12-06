import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAudio } from '../js/audio.js';

function param(v) { return { value: v, ramps: [], setValueAtTime(x) { this.value = x; }, cancelScheduledValues() {},
  linearRampToValueAtTime(x, t) { this.ramps.push([x, t]); this.value = x; } }; }
function stubCtx() {
  const started = [];
  return { started, currentTime: 10, state: 'suspended', destination: {},
    resume() { this.state = 'running'; return Promise.resolve(); },
    createGain() { return { gain: param(1), connect() {} }; },
    createBufferSource() { const s = { buffer: null, loop: false, connect() {}, start() { started.push(s); }, stop() {} }; return s; },
    decodeAudioData(ab) { return Promise.resolve({ name: ab.name }); } };
}
const fetcher = async url => { if (url.includes('missing')) throw new Error('404'); return { ok: true, arrayBuffer: async () => ({ name: url }) }; };
const db = d => Math.pow(10, d / 20);
const settings = { music: 1, ambience: 0.5, effects: 1 };
const tick = () => new Promise(r => setTimeout(r, 5));

test('bus gains start at the phone-tuned levels times settings', () => {
  const ctx = stubCtx(); const a = createAudio(settings, () => ctx, fetcher);
  assert.ok(Math.abs(a.buses.music.gain.value - db(-12)) < 1e-9);
  assert.ok(Math.abs(a.buses.ambience.gain.value - db(-18) * 0.5) < 1e-9);
  assert.ok(Math.abs(a.buses.effects.gain.value - db(-8)) < 1e-9);
});
test('duck ramps music to 0.6x within 0.3 s and back', () => {
  const ctx = stubCtx(); const a = createAudio(settings, () => ctx, fetcher);
  const base = a.buses.music.gain.value;
  a.duck(true);
  assert.deepEqual(a.buses.music.gain.ramps.at(-1).map(x => +x.toFixed(6)), [+(base * 0.6).toFixed(6), 10.3]);
  a.duck(false);
  assert.ok(Math.abs(a.buses.music.gain.ramps.at(-1)[0] - base) < 1e-9);
});
test('music asked for before unlock starts after unlock', async () => {
  const ctx = stubCtx(); const a = createAudio(settings, () => ctx, fetcher);
  a.playMusic('Morning_at_the_Bench');
  await tick(); assert.equal(ctx.started.length, 0);
  await a.unlockAudio(); await tick();
  assert.equal(ctx.started.length, 1);
  assert.equal(ctx.started[0].loop, true);
  assert.match(ctx.started[0].buffer.name, /Morning_at_the_Bench\.m4a$/);
});
test('missing sound does not throw', async () => {
  const ctx = stubCtx(); const a = createAudio(settings, () => ctx, fetcher);
  await a.unlockAudio();
  assert.doesNotThrow(() => a.playSfx('missing'));
  await tick();
});
test('setBus changes the level', () => {
  const ctx = stubCtx(); const a = createAudio(settings, () => ctx, fetcher);
  a.setBus('effects', 0.5);
  assert.ok(Math.abs(a.buses.effects.gain.value - db(-8) * 0.5) < 1e-9);
});
test('no AudioContext available means silent no-ops', async () => {
  const a = createAudio(settings, () => { throw new Error('no audio'); }, fetcher);
  await a.unlockAudio();
  assert.doesNotThrow(() => { a.playSfx('Clasp_close'); a.playMusic('x'); a.duck(true); a.setBus('music', 0); });
});
test('levels are loud enough for a phone speaker', () => {
  const ctx = stubCtx(); const a = createAudio({ music: 1, ambience: 1, effects: 1 }, () => ctx, fetcher);
  assert.ok(a.buses.music.gain.value >= db(-12) - 1e-9);
  assert.ok(a.buses.effects.gain.value >= db(-8) - 1e-9);
});
test('a playlist moves to the next track and wraps around', async () => {
  const ctx = stubCtx(); const a = createAudio(settings, () => ctx, fetcher);
  await a.unlockAudio();
  a.playPlaylist(['A', 'B', 'C'], { repeats: 1, fade: 0 });
  await tick();
  assert.match(ctx.started.at(-1).buffer.name, /A\.m4a$/);
  a.nextTrack(); await tick();
  assert.match(ctx.started.at(-1).buffer.name, /B\.m4a$/);
  a.nextTrack(); a.nextTrack(); await tick();
  assert.match(ctx.started.at(-1).buffer.name, /A\.m4a$/);
});
test('full-length songs play once before moving on; short loops repeat', async () => {
  const timers = []; const realSet = globalThis.setTimeout;
  globalThis.setTimeout = (f, ms) => { timers.push(ms); return realSet(() => {}, 0); };
  try {
    const ctx = stubCtx();
    ctx.decodeAudioData = ab => Promise.resolve({ name: ab.name, duration: ab.name.includes('Long') ? 180 : 26 });
    const a = createAudio(settings, () => ctx, fetcher);
    await a.unlockAudio();
    a.playPlaylist(['Long', 'Short'], { repeats: 2, fade: 0 });
    await new Promise(r => realSet(r, 5));
    assert.equal(timers.at(-1), 180 * 1000);
    a.nextTrack(); await new Promise(r => realSet(r, 5));
    assert.equal(timers.at(-1), 26 * 2 * 1000);
  } finally { globalThis.setTimeout = realSet; }
});
test('a season layer waits for unlock, plays on the ambience bus, and stops on null', async () => {
  const ctx = stubCtx(); const a = createAudio(settings, () => ctx, fetcher);
  a.playLayer('season', 'Spring_Birdsong');
  await tick(); assert.equal(ctx.started.length, 0);
  await a.unlockAudio(); await tick();
  assert.equal(ctx.started.length, 1);
  assert.match(ctx.started[0].buffer.name, /Spring_Birdsong/);
  let stopped = false; ctx.started[0].stop = () => { stopped = true; };
  a.playLayer('season', null); await tick();
  assert.ok(stopped);
});
test('a one-shot can play on the ambience bus', async () => {
  const ctx = stubCtx(); const a = createAudio(settings, () => ctx, fetcher);
  await a.unlockAudio();
  let target = null; const orig = ctx.createBufferSource.bind(ctx);
  ctx.createBufferSource = () => { const s = orig(); s.connect = n => { target = n; }; return s; };
  a.playSfx('Distant_Thunder_1', 'ambience'); await tick();
  assert.equal(target, a.buses.ambience);
});
