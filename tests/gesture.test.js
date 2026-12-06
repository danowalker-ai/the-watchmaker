import { test } from 'node:test';
import assert from 'node:assert/strict';
import { snapTo, progressAlong, makePress, makeDrag } from '../js/gesture.js';

function target() {
  const ls = {};
  return { ls, style: {}, addEventListener: (t, f) => { (ls[t] ||= []).push(f); }, removeEventListener: (t, f) => { ls[t] = (ls[t] || []).filter(g => g !== f); },
    fire(t, e = {}) { (ls[t] || []).slice().forEach(f => f({ preventDefault() {}, ...e })); },
    setPointerCapture() {}, releasePointerCapture() {} };
}
const ev = (id, x, y) => ({ pointerId: id, clientX: x, clientY: y });

test('snapTo picks the nearest target in range', () => {
  const ts = [{ id: 'a', x: 0, y: 0 }, { id: 'b', x: 30, y: 0 }];
  assert.equal(snapTo({ x: 20, y: 0 }, ts).id, 'b');
  assert.equal(snapTo({ x: 200, y: 0 }, ts), null);
  assert.equal(snapTo({ x: 40, y: 0 }, ts, 36).id, 'b');
});
test('progressAlong projects and clamps', () => {
  const s = { x: 0, y: 0 }, e = { x: 0, y: -100 };
  assert.equal(progressAlong(s, e, { x: 50, y: -50 }), 0.5);
  assert.equal(progressAlong(s, e, { x: 0, y: 40 }), 0);
  assert.equal(progressAlong(s, e, { x: 0, y: -300 }), 1);
});
test('press completes when pushed the full distance', () => {
  const el = target(), doc = target(); const got = [];
  makePress(el, { vector: { x: 0, y: -100 }, doc, onStart: () => got.push('start'), onProgress: p => got.push(+p.toFixed(2)), onComplete: () => got.push('done'), onCancel: () => got.push('cancel') });
  el.fire('pointerdown', ev(1, 0, 0)); el.fire('pointermove', ev(1, 0, -50)); el.fire('pointermove', ev(1, 0, -120));
  assert.deepEqual(got, ['start', 0.5, 1, 'done']);
});
test('a second finger cancels the press once and never completes', () => {
  const el = target(), doc = target(); const got = [];
  makePress(el, { vector: { x: 0, y: -100 }, doc, onComplete: () => got.push('done'), onCancel: () => got.push('cancel') });
  el.fire('pointerdown', ev(1, 0, 0)); doc.fire('pointerdown', ev(2, 50, 50));
  el.fire('pointermove', ev(1, 0, -200)); el.fire('pointerup', ev(1, 0, -200));
  assert.deepEqual(got, ['cancel']);
});
test('letting go early cancels and page hidden cancels', () => {
  const el = target(), doc = target(); const got = [];
  makePress(el, { vector: { x: 0, y: -100 }, doc, onCancel: () => got.push('cancel') });
  el.fire('pointerdown', ev(1, 0, 0)); el.fire('pointerup', ev(1, 0, -30));
  el.fire('pointerdown', ev(1, 0, 0)); doc.hidden = true; doc.fire('visibilitychange');
  assert.deepEqual(got, ['cancel', 'cancel']);
});
test('drag dropped on nothing returns home; on a target reports it', () => {
  const el = target(), doc = target(); const drops = [], snaps = [];
  makeDrag(el, { doc, targets: () => [{ id: 'lug', x: 100, y: 0 }], onSnap: t => snaps.push(t.id), onDrop: t => drops.push(t ? t.id : null) });
  el.fire('pointerdown', ev(1, 0, 0)); el.fire('pointermove', ev(1, 10, 10)); el.fire('pointerup', ev(1, 10, 10));
  assert.equal(el.style.transform, '');
  el.fire('pointerdown', ev(1, 0, 0)); el.fire('pointermove', ev(1, 90, 5)); el.fire('pointerup', ev(1, 90, 5));
  assert.deepEqual(drops, [null, 'lug']); assert.deepEqual(snaps, ['lug']);
});
test('drag cancelled by pointercancel returns home without dropping', () => {
  const el = target(), doc = target(); const got = [];
  makeDrag(el, { doc, targets: () => [], onDrop: () => got.push('drop'), onCancel: () => got.push('cancel') });
  el.fire('pointerdown', ev(1, 0, 0)); el.fire('pointermove', ev(1, 40, 0)); el.fire('pointercancel', ev(1, 40, 0));
  assert.deepEqual(got, ['cancel']); assert.equal(el.style.transform, '');
});
test('press with holdMs completes by holding still', async () => {
  const el = target(), doc = target(); const got = [];
  makePress(el, { vector: { x: 0, y: 80 }, holdMs: 60, doc, onProgress: p => got.push(p), onComplete: () => got.push('done'), onCancel: () => got.push('cancel') });
  el.fire('pointerdown', ev(1, 0, 0));
  await new Promise(r => setTimeout(r, 160));
  assert.equal(got.at(-1), 'done');
  assert.ok(!got.includes('cancel'));
});
test('press with holdMs released early cancels and stops its timer', async () => {
  const el = target(), doc = target(); const got = [];
  makePress(el, { vector: { x: 0, y: 80 }, holdMs: 200, doc, onComplete: () => got.push('done'), onCancel: () => got.push('cancel') });
  el.fire('pointerdown', ev(1, 0, 0));
  await new Promise(r => setTimeout(r, 40));
  el.fire('pointerup', ev(1, 0, 0));
  await new Promise(r => setTimeout(r, 260));
  assert.deepEqual(got, ['cancel']);
});
