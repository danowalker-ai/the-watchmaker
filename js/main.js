import { loadSave, writeSave } from './save.js';
import { nextStep, currentJob, isFinished, finishedWatch } from './loop.js';
import { initHaptics, feel, feelStart, feelUpdate, feelStop, feelStopAll } from './haptics.js';
import { initAudio, unlockAudio, playPlaylist, playAmbience, playSfx, duck, preloadAudio } from './audio.js';
import { makePress, makeDrag } from './gesture.js';
import { runRepair } from './repair-engine.js';
import { REPAIRS } from './repairs/index.js';
import { mountDiorama } from './scenes/diorama.js';
import { mountBench, envelopeStep, letterStep, inspectStep, testStep, stampStep, packageStep, paymentStep } from './scenes/bench.js';
import { openJournal, openResearch } from './scenes/journal.js';
import { openSettings } from './scenes/settings.js';
import { chooseDesk, masterLetter } from './scenes/chooser.js';
import { deskById } from './desks.js';
import { watchSVG } from './art/watch.js';
import { toolSVG } from './art/tools.js';

let state = loadSave();
const save = () => writeSave(state);
const stage = document.getElementById('stage');
document.documentElement.classList.toggle('reduce-motion', !!state.settings.reducedMotion);

initHaptics(state.settings, state.tuning);
initAudio(state.settings);
preloadAudio(['Paper_envelope_open', 'Tool_pickup', 'Clasp_close', 'Completion_chime', 'Case_press', 'Timegrapher_ticks']);

// iOS unlocks audio on the first touch; the touch itself still counts.
document.addEventListener('pointerdown', function first() {
  document.removeEventListener('pointerdown', first, true);
  unlockAudio().then(() => {
    playPlaylist(['Workshop_in_Morning_Light', 'Morning_at_the_Bench', 'Workshop_of_Light', 'Quiet_Mechanisms', 'Watchmakers_Calm', 'Hands_of_Time', 'Antique_Hour', 'Antique_Workshop_Light', 'Chronicles_of_Time', 'Twilight_in_Paris'], { repeats: 2, fade: 2.5 });
    playAmbience('Rain_on_Window');
  });
}, true);

// If we stopped between jobs, the next envelope is already waiting.
if (state.loopStep === 'done' && !isFinished(state)) { state = nextStep(state); save(); }

let busy = false;
const ticketNo = () => state.jobIndex + 1;
const doneJob = () => { const j = currentJob(state); return { ...j, watch: finishedWatch(j, state) }; };
const modeFor = s => (isFinished(s) ? 'rest' : s.loopStep === 'envelope' ? 'envelope' : 'resume');

let dio, bench;
async function boot() {
  if (!state.desk) {
    const desk = await chooseDesk(stage);
    state = { ...state, desk: desk.id }; save();
    await masterLetter(stage, desk);
  }
  dio = mountDiorama(stage, {
    desk: () => work(),
    journal: () => !busy && openJournal(stage, state),
    research: () => !busy && openResearch(stage, currentJob(state)),
    clock: () => !busy && openSettings(stage, { get: () => state, set: s => { state = s; save(); } }),
  }, deskById(state.desk));
  bench = mountBench(stage, { onLeave: () => leave() });
  dio.setMode(modeFor(state));
}
let visit = 0;           // bumps when the player walks back to the shop mid-job
let leaving = null;      // resolves the running step race

const STEPS = {
  envelope: () => envelopeStep(bench, currentJob(state)),
  letter: () => letterStep(bench, currentJob(state), ticketNo()),
  inspect: () => inspectStep(bench, currentJob(state)),
  repair: async () => {
    const job = currentJob(state);
    bench.clear();
    const myVisit = visit;
    await runRepair(REPAIRS[job.repair], job, {
      state, save, stage: bench.work, bench, alive: () => visit === myVisit,
      feel, feelStart, feelUpdate, feelStop, playSfx, duck, makePress, makeDrag, watchSVG, toolSVG,
      onStep: s => bench.prompt(s.prompt),
    });
    feelStopAll(); duck(false);
  },
  test: () => testStep(bench, doneJob()),
  stamp: () => stampStep(bench, currentJob(state), ticketNo()),
  package: () => packageStep(bench, doneJob()),
  payment: () => paymentStep(bench, currentJob(state), ticketNo()),
};

async function work() {
  if (busy || isFinished(state)) return;
  busy = true;
  const myVisit = visit;
  await dio.glideIn();
  bench.show();
  const left = new Promise(r => { leaving = r; });
  while (state.loopStep !== 'done') {
    const outcome = await Promise.race([STEPS[state.loopStep]().then(() => 'done'), left]);
    if (outcome === 'left' || visit !== myVisit) return; // leave() already walked us back
    state = nextStep(state); save();
  }
  leaving = null;
  bench.hide(); bench.clear();
  await dio.glideOut();
  if (!isFinished(state)) { state = nextStep(state); save(); }
  dio.setMode(modeFor(state));
  busy = false;
}

/** Walk back to the shop mid-job. Progress is kept from the last finished step. */
async function leave() {
  if (!busy || !leaving) return;
  visit++;
  const done = leaving; leaving = null; done('left');
  feelStopAll(); duck(false); feel('snap_guide');
  const old = bench;
  old.hide();
  await dio.glideOut();
  old.el.remove();
  bench = mountBench(stage, { onLeave: () => leave() });
  dio.setMode(modeFor(state));
  busy = false;
}

boot();

export { state };
