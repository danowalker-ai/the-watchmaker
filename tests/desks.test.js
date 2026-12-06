import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DESKS, deskById } from '../js/desks.js';
import { freshState, loadSave } from '../js/save.js';

test('four apprenticeship desks with art, spots and a master letter', () => {
  assert.deepEqual(DESKS.map(d => d.id), ['paris', 'swiss', 'english', 'american']);
  for (const d of DESKS) {
    assert.match(d.img, /^assets\/img\/desk-[a-z]+\.webp$/);
    assert.ok(d.w > 0 && d.h > 0 && d.name && d.place && d.blurb && d.short);
    for (const k of ['desk', 'journal', 'clock', 'research']) {
      const s = d.spots[k]; assert.ok(s, `${d.id} lacks ${k}`);
      assert.ok(s.x > 0 && s.x < 100 && s.y > 0 && s.y < 100);
    }
    assert.ok(d.master.name && d.master.letter);
    assert.ok(d.master.letter.split(/\s+/).length <= 80, `${d.id} letter too long`);
  }
});
test('deskById falls back to Paris', () => {
  assert.equal(deskById('swiss').id, 'swiss');
  assert.equal(deskById(undefined).id, 'paris');
});
test('a new game has no desk chosen yet', () => {
  assert.equal(freshState().desk, null);
  const store = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; } };
  store.setItem('watchmaker.save', JSON.stringify({ ...freshState(), desk: 'english' }));
  assert.equal(loadSave(store).desk, 'english');
});
test('each desk names its outdoor ambience', async () => {
  const { existsSync } = await import('node:fs');
  for (const d of DESKS) {
    assert.ok(d.ambience, `${d.id} has no ambience`);
    assert.ok(existsSync(`assets/audio/${d.ambience}.m4a`), `${d.ambience}.m4a missing`);
  }
  assert.equal(deskById('paris').ambience, 'Paris_Street_Morning');
});
test('ambience follows the time of day when an evening track exists', async () => {
  const { ambienceFor } = await import('../js/desks.js');
  const paris = deskById('paris'), swiss = deskById('swiss');
  assert.equal(ambienceFor(paris, 9), 'Paris_Street_Morning');
  assert.equal(ambienceFor(paris, 17), 'Paris_Street_Morning');
  assert.equal(ambienceFor(paris, 18), 'Paris_Evening');
  assert.equal(ambienceFor(paris, 2), 'Paris_Evening');
  assert.equal(ambienceFor(swiss, 8), 'Jura_Village_Morning');
  assert.equal(ambienceFor(swiss, 21), 'Jura_Evening');
  for (const d of DESKS) if (d.ambienceEvening) assert.ok((await import('node:fs')).existsSync(`assets/audio/${d.ambienceEvening}.m4a`));
});
test('each workshop has its own room tone', async () => {
  const { existsSync } = await import('node:fs');
  const tones = DESKS.map(d => d.roomTone);
  assert.equal(new Set(tones).size, 4);
  for (const t of tones) assert.ok(t && existsSync(`assets/audio/${t}.m4a`), t);
});
