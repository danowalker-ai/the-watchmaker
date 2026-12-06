// The bench loop as a pure state machine. No step can fail; the loop only moves forward.
import { JOBS } from './jobs.js';

export const LOOP_STEPS = ['envelope', 'letter', 'inspect', 'repair', 'test', 'stamp', 'package', 'payment', 'done'];

export function currentJob(state) {
  return JOBS[Math.max(0, Math.min(JOBS.length - 1, state.jobIndex | 0))];
}

export function nextStep(state) {
  const s = { ...state, journal: [...(state.journal || [])] };
  const i = LOOP_STEPS.indexOf(s.loopStep);
  if (i < 0) return { ...s, loopStep: 'envelope', repairStep: 0 };
  if (s.loopStep === 'done') {
    if (s.jobIndex < JOBS.length - 1) return { ...s, jobIndex: s.jobIndex + 1, loopStep: 'envelope', repairStep: 0, repairData: {} };
    return s; // resting at the bench after the last letter
  }
  const next = LOOP_STEPS[i + 1];
  s.loopStep = next;
  if (next === 'done') {
    const job = currentJob(s);
    if (!s.journal.includes(job.id)) { s.journal.push(job.id); s.tally = (s.tally || 0) + job.pay; }
  }
  return s;
}

export function isFinished(state) {
  return state.loopStep === 'done' && state.jobIndex >= JOBS.length - 1;
}

/** The watch as it leaves the bench: the original, plus whatever the repair changed. */
export function finishedWatch(job, state) {
  const d = state.repairData || {};
  return { ...job.watch, strap: d.band || d.strap || job.watch.strap, linksRemoved: d.linksRemoved || 0 };
}
