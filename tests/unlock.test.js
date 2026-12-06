import { test } from 'node:test';
import assert from 'node:assert/strict';
import { onFirstActivation } from '../js/unlock.js';

function target() { const ls = {}; return { ls, addEventListener: (t, f) => { (ls[t] ||= []).push(f); }, removeEventListener: (t, f) => { ls[t] = (ls[t] || []).filter(g => g !== f); }, fire(t) { (ls[t] || []).slice().forEach(f => f({})); } }; }

test('a finger touching down is not enough on iPhone; lifting it unlocks', () => {
  const t = target(); let n = 0;
  onFirstActivation(t, () => n++);
  t.fire('pointerdown'); t.fire('touchstart');
  assert.equal(n, 0);
  t.fire('touchend');
  assert.equal(n, 1);
});
test('fires once only, whichever activation comes first', () => {
  for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) {
    const t = target(); let n = 0;
    onFirstActivation(t, () => n++);
    t.fire(ev); t.fire('click'); t.fire('touchend');
    assert.equal(n, 1, ev);
  }
});
