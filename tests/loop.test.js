import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LOOP_STEPS, nextStep, currentJob } from '../js/loop.js';
import { JOBS } from '../js/jobs.js';
import { freshState } from '../js/save.js';

test('a full loop ends at done with pay and journal entry', () => {
  let s = freshState();
  const job = currentJob(s);
  for (let i = 0; i < LOOP_STEPS.length - 1; i++) s = nextStep(s);
  assert.equal(s.loopStep, 'done');
  assert.equal(s.tally, job.pay);
  assert.deepEqual(s.journal, [job.id]);
});
test('nextStep is pure', () => {
  const s = freshState(); const copy = JSON.parse(JSON.stringify(s));
  nextStep(s); assert.deepEqual(s, copy);
});
test('done moves to the next job envelope and resets repairStep', () => {
  let s = { ...freshState(), loopStep: 'done', repairStep: 4 };
  s = nextStep(s);
  assert.equal(s.jobIndex, 1); assert.equal(s.loopStep, 'envelope'); assert.equal(s.repairStep, 0);
});
test('after the last job the loop rests at done', () => {
  let s = { ...freshState(), jobIndex: JOBS.length - 1, loopStep: 'done' };
  assert.doesNotThrow(() => { s = nextStep(s); s = nextStep(s); });
  assert.equal(s.loopStep, 'done'); assert.equal(s.jobIndex, JOBS.length - 1);
});
test('journal never double counts a job', () => {
  let s = { ...freshState(), loopStep: 'payment', journal: [JOBS[0].id] };
  s = nextStep(s);
  assert.deepEqual(s.journal, [JOBS[0].id]);
});
test('every job is complete and letters stay short', () => {
  assert.equal(JOBS.length, 5);
  assert.deepEqual(JOBS.map(j => j.repair), ['r01', 'r02', 'r03', 'r04', 'r05']);
  for (const j of JOBS) {
    assert.ok(j.letter.trim().length > 0, j.id);
    assert.ok(j.letter.trim().split(/\s+/).length <= 90, `${j.id} letter too long`);
    assert.ok(j.pay > 0 && j.thanks && j.customer && j.watch?.type && j.ticket?.work);
    assert.ok(['history', 'lore'].includes(j.research.kind));
  }
});
test('unknown loopStep recovers to envelope', () => {
  const s = nextStep({ ...freshState(), loopStep: 'nonsense' });
  assert.equal(s.loopStep, 'envelope');
});
test('repair choices clear when the next job starts', () => {
  const s = nextStep({ ...freshState(), loopStep: 'done', repairData: { band: 'sport_loop' } });
  assert.deepEqual(s.repairData, {});
});
test('finishedWatch carries the chosen band or strap', async () => {
  const { finishedWatch } = await import('../js/loop.js');
  const job = JOBS[0];
  assert.equal(finishedWatch(job, { repairData: { band: 'sport_loop' } }).strap, 'sport_loop');
  assert.equal(finishedWatch(job, {}).strap, job.watch.strap);
  assert.equal(finishedWatch(JOBS[3], { repairData: { strap: 'leather_honey' } }).strap, 'leather_honey');
});
test('finishedWatch carries removed links into the drawing', async () => {
  const { finishedWatch } = await import('../js/loop.js');
  const { watchSVG } = await import('../js/art/watch.js');
  const w = finishedWatch(JOBS[2], { repairData: { linksRemoved: 2 } });
  const n = s => (s.match(/data-part="link"/g) || []).length;
  assert.equal(n(watchSVG(w)), n(watchSVG(JOBS[2].watch)) - 2);
});
