import { loadSave, writeSave } from './save.js';
import { nextStep, currentJob, isFinished, finishedWatch } from './loop.js';
import { initHaptics, feel, feelStart, feelUpdate, feelStop, feelStopAll } from './haptics.js';
import { initAudio, unlockAudio, playPlaylist, playAmbience, playLayer, playSfx, duck, preloadAudio } from './audio.js';
import { seasonOf, seasonLayer, stoveLayer } from './seasons.js';
import { weatherFor, thunderPlan } from './weather.js';
import { makePress, makeDrag } from './gesture.js';
import { runRepair } from './repair-engine.js';
import { REPAIRS } from './repairs/index.js';
import { mountDiorama } from './scenes/diorama.js';
import { mountBench, envelopeStep, letterStep, inspectStep, testStep, stampStep, packageStep, paymentStep } from './scenes/bench.js';
import { openJournal, openResearch } from './scenes/journal.js';
import { openSettings } from './scenes/settings.js';
import { chooseDesk, masterLetter } from './scenes/chooser.js';
import { deskById, ambienceFor } from './desks.js';
import { startChimes } from './clock.js';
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
    playAmbience(ambienceFor(deskById(state.desk)));
    playLayer('room', deskById(state.desk).roomTone);
    startChimes(() => playSfx(deskById(state.desk).chime, 'ambience'));
    playLayer('season', seasonLayer(seasonOf(undefined, state.settings.season)));
    playLayer('stove', stoveLayer(seasonOf(undefined, state.settings.season)));
    setWeather(weatherFor(seasonOf(undefined, state.settings.season), state.settings.weather));
  });
}, true);

// If we stopped between jobs, the next envelope is already waiting.
if (state.loopStep === 'done' && !isFinished(state)) { state = nextStep(state); save(); }

let busy = false;
const ticketNo = () => state.jobIndex + 1;
const doneJob = () => { const j = currentJob(state); return { ...j, watch: finishedWatch(j, state) }; };
const modeFor = s => (isFinished(s) ? 'rest' : s.loopStep === 'envelope' ? 'envelope' : 'resume');

let dio, bench;

// Rain, and now and then a soft roll of distant thunder while it lasts.
let thunderTimer = null;
function setWeather({ rain, wind }) {
  playLayer('weather', rain);
  playLayer('wind', wind);
  clearTimeout(thunderTimer);
  const next = () => {
    const plan = thunderPlan(rain);
    if (!plan) return;
    thunderTimer = setTimeout(() => { if (!document.hidden) playSfx(plan.sound, 'ambience'); next(); }, plan.delayMs);
  };
  next();
}
globalThis.addEventListener?.('watchmaker:weather', e => setWeather(e.detail));
const store = { get: () => state, set: s => { state = s; save(); } };

async function pickApprenticeship() {
  const before = state.desk;
  const desk = await chooseDesk(stage);
  state = { ...state, desk: desk.id }; save();
  if (desk.id !== before) { playAmbience(ambienceFor(desk)); playLayer('room', desk.roomTone); await masterLetter(stage, desk); }
}

function mountWorkshop() {
  dio = mountDiorama(stage, {
    desk: () => work(),
    journal: () => !busy && openJournal(stage, state),
    research: () => !busy && openResearch(stage, currentJob(state)),
    clock: () => { if (busy) return; playSfx(deskById(state.desk).chime, 'ambience'); openSettings(stage, store); },
    back: () => backToBeginning(),
  }, deskById(state.desk));
  dio.setMode(modeFor(state));
}

/** Top-left breadcrumb on the workshop: back to the four apprenticeships. Progress is kept. */
async function backToBeginning() {
  if (busy) return;
  busy = true;
  feel('snap_guide');
  dio.destroy();
  await pickApprenticeship();
  mountWorkshop();
  bench.el.parentNode.append(bench.el); // keep the bench layered above the new workshop
  busy = false;
}

async function boot() {
  if (!state.desk) await pickApprenticeship();
  mountWorkshop();
  bench = mountBench(stage, { onLeave: () => leave() });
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
