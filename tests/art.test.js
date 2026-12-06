import { test } from 'node:test';
import assert from 'node:assert/strict';
import { watchSVG, casebackSVG, PART_NAMES } from '../js/art/watch.js';
import { toolSVG, TOOL_NAMES } from '../js/art/tools.js';
import { envelopeSVG, ticketSVG, letterHTML, receiptHTML, noteHTML } from '../js/art/paper.js';
import { JOBS } from '../js/jobs.js';

const BRANDS = ['Rolex', 'Omega', 'Seiko', 'Apple', 'Casio', 'Tissot', 'Cartier', 'Timex', 'Patek', 'Garmin', 'Samsung'];
const parts = s => new Set([...s.matchAll(/data-part="([a-z_]+)"/g)].map(m => m[1]));
const noBrands = (s, label) => { for (const b of BRANDS) assert.ok(!s.includes(b), `${label} mentions ${b}`); };

test('every job watch renders front and back as svg', () => {
  for (const j of JOBS) for (const view of ['front', 'back']) {
    const s = watchSVG(j.watch, { view });
    assert.match(s, /^<svg[\s\S]*<\/svg>$/); noBrands(s, j.id);
  }
});
test('parts the repairs need are present', () => {
  const need = {
    smart_rect: ['case', 'screen', 'band', 'release_button', 'seconds_hand'],
    smart_round: ['case', 'screen', 'band'],
    steel: ['case', 'link', 'pin', 'clasp', 'seconds_hand'],
    field: ['case', 'strap', 'spring_bar', 'lug', 'seconds_hand'],
    dress: ['case', 'strap', 'seconds_hand'],
  };
  for (const j of JOBS) { const got = parts(watchSVG(j.watch)); for (const p of need[j.watch.type]) assert.ok(got.has(p), `${j.watch.type} lacks ${p}`); }
  const back = parts(watchSVG(JOBS[4].watch, { view: 'back' }));
  for (const p of ['caseback', 'notch']) assert.ok(back.has(p), `dress back lacks ${p}`);
  const open = parts(watchSVG(JOBS[4].watch, { view: 'back', caseback: 'removed' }));
  for (const p of ['movement', 'battery', 'gasket']) assert.ok(open.has(p), `open dress lacks ${p}`);
  assert.ok(parts(casebackSVG(JOBS[4].watch)).has('caseback'));
  for (const p of parts(watchSVG(JOBS[2].watch))) assert.ok(PART_NAMES.includes(p), `unlisted part ${p}`);
});
test('strap and band can be removed', () => {
  assert.ok(!parts(watchSVG(JOBS[3].watch, { strap: 'removed' })).has('strap'));
  assert.ok(!parts(watchSVG(JOBS[0].watch, { strap: 'removed' })).has('band'));
});
test('removing links leaves fewer links', () => {
  const n = s => (s.match(/data-part="link"/g) || []).length;
  assert.equal(n(watchSVG(JOBS[2].watch, { linksRemoved: 2 })), n(watchSVG(JOBS[2].watch)) - 2);
});
test('tools render', () => {
  for (const t of ['spring_bar_tool', 'pin_pusher', 'case_knife', 'case_press', 'tweezers', 'blower', 'cloth', 'loupe']) {
    assert.ok(TOOL_NAMES.includes(t)); const s = toolSVG(t);
    assert.match(s, /^<svg/); assert.match(s, /data-tool=/);
  }
});
test('paper renders for every job without real brands', () => {
  for (const j of JOBS) for (const s of [envelopeSVG(j), ticketSVG(j, 1), letterHTML(j), receiptHTML(j, 1), noteHTML(j)]) {
    assert.ok(s.length > 50); noBrands(s, j.id);
  }
  assert.ok(letterHTML(JOBS[0]).includes('Maren'));
});
test('user text is escaped', () => {
  const j = { ...JOBS[0], customer: '<b>x</b>', letter: 'a < b & c' };
  assert.ok(!letterHTML(j).includes('<b>x</b>'));
  assert.ok(letterHTML(j).includes('a &lt; b &amp; c'));
});
test('photo parts are used where the art exists, with the same part names', async () => {
  const { PHOTOS } = await import('../js/art/photo.js');
  const { existsSync } = await import('node:fs');
  for (const n of Object.keys(PHOTOS)) assert.ok(existsSync(`assets/img/art/${n}.webp`), n);
  const dress = JOBS[4].watch;
  const front = watchSVG(dress);
  assert.match(front, /Head_Dress_Front\.webp/); assert.match(front, /Hands_Dress_Seconds\.webp/);
  for (const p of ['case', 'strap', 'seconds_hand']) assert.ok(parts(front).has(p), p);
  assert.match(watchSVG(dress, { view: 'back' }), /Back_Dress_Closed\.webp/);
  const open = watchSVG(dress, { view: 'back', caseback: 'removed' });
  assert.match(open, /Back_Dress_Open\.webp/); assert.match(open, /Battery_Cell\.webp/);
  for (const p of ['movement', 'battery', 'gasket']) assert.ok(parts(open).has(p), p);
  assert.ok(!/Battery_Cell/.test(watchSVG(dress, { view: 'back', caseback: 'removed', battery: 'removed' })));
  assert.match(casebackSVG(dress), /Caseback_Dress_Loose\.webp/);
  assert.match(watchSVG(JOBS[0].watch), /Head_SmartRect_Front\.webp/);
  assert.match(watchSVG(JOBS[1].watch), /Head_SmartRound_Front\.webp/);
  assert.match(toolSVG('case_press'), /Tool_CasePress\.webp/);
  assert.ok(!/Head_Field/.test(watchSVG(JOBS[3].watch)), 'field watch keeps its drawing until art arrives');
});
