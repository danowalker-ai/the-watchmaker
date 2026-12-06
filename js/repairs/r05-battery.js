// R05 — Snap-back battery. Find the notch, pry the caseback, swap the battery, check the gasket, press closed, watch it start.
import { h, sleep, tapOnce } from '../ui.js';
import { casebackSVG } from '../art/watch.js';
import { push, dragTo, choose, placeAt, pointOf, pickTool, scrub } from './kit.js';

const BATTERIES = ['SR416', 'SR626', 'SR920'];
const CORRECT = 'SR626';
function draw(ctx, opts) { return ctx.bench.watch(ctx.job.watch, { view: 'back', ...opts }, 'closeup'); }

export const R05 = {
  id: 'r05',
  steps: [
    { id: 'find_notch', prompt: 'Find the small notch in the caseback', async mount(s, ctx) {
      const holder = draw(ctx, {});
      const notch = holder.querySelector('[data-part="notch"]');
      await tapOnce(notch);
      notch.classList.add('found'); ctx.feel('snap_guide');
      await sleep(300);
    } },
    { id: 'pry', prompt: 'Set the case knife in the notch and lever it open', async mount(s, ctx) {
      await pickTool(ctx, 'case_knife');
      const holder = draw(ctx, {});
      const notch = holder.querySelector('[data-part="notch"]'); notch.classList.add('found');
      const back = holder.querySelector('[data-part="caseback"]');
      await push(ctx, notch, { x: 40, y: -60 }, { move: back, follow: 0.05, buildName: 'caseback_pry', release: 'caseback_pop', sound: 'Caseback_pop', delicate: true });
      back.style.transition = 'transform 420ms ease-out, opacity 420ms'; back.style.transform = 'translate(90px, -150px) rotate(18deg)'; back.style.opacity = '0';
      await sleep(420);
      ctx.bench.tools([]);
    } },
    { id: 'swap_battery', prompt: 'Lift out the old cell, then choose its match', async mount(s, ctx) {
      let holder = draw(ctx, { caseback: 'removed' });
      const old = holder.querySelector('[data-part="battery"]');
      await tapOnce(old);
      ctx.feel('tool_pickup'); ctx.playSfx('Tool_pickup');
      holder = draw(ctx, { caseback: 'removed', battery: 'removed' });
      ctx.bench.prompt('Which cell fits? The old one read SR626.');
      const items = BATTERIES.map(b => ({ key: b, label: b, html: `<span class="cell" data-size="${b}"></span>` }));
      await choose(ctx, items, 'data-choice', k => k === CORRECT);
      ctx.bench.tray.classList.remove('on');
      draw(ctx, { caseback: 'removed' });
      ctx.feel('battery_seat'); ctx.playSfx('Battery_seat');
      await sleep(350);
    } },
    { id: 'check_gasket', prompt: 'Run a finger round the gasket to seat it', async mount(s, ctx) {
      const holder = draw(ctx, { caseback: 'removed', gasketDry: true });
      const a = pointOf(holder, 150 - 70, 280 - 70), b = pointOf(holder, 150 + 70, 280 + 70);
      const pad = placeAt(ctx, h(`<div class="gasket-pad" style="width:${b.x - a.x}px;height:${b.y - a.y}px"></div>`), { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      await scrub(ctx, pad, { needed: 700, pattern: 'gasket_slide', sound: 'Gasket_slide', onProgress: p => pad.style.setProperty('--seat', String(p)) });
      ctx.feel('snap_guide'); pad.remove();
      draw(ctx, { caseback: 'removed' });
    } },
    { id: 'press_close', prompt: 'Set the caseback on, then press it closed', async mount(s, ctx) {
      const holder = draw(ctx, { caseback: 'removed' });
      const c = pointOf(holder, 150, 280);
      const slot = placeAt(ctx, h('<div class="caseback-slot"></div>'), c);
      const cb = placeAt(ctx, h(`<div class="loose-caseback loose">${casebackSVG(ctx.job.watch)}</div>`), pointOf(holder, 230, 470));
      await dragTo(ctx, cb, slot, { radius: 50 });
      cb.remove(); slot.remove();
      draw(ctx, {});
      ctx.feel('snap_guide');
      ctx.bench.prompt('Take the press and close it firmly');
      await pickTool(ctx, 'case_press');
      const pad = placeAt(ctx, h('<div class="press-pad" aria-label="Press"></div>'), c);
      await push(ctx, pad, { x: 0, y: 80 }, { follow: 0.1, release: 'caseback_close', sound: 'Case_press', delicate: true });
      pad.remove(); ctx.bench.tools([]);
    } },
    { id: 'watch_start', prompt: 'Turn it over', async mount(s, ctx) {
      const holder = ctx.bench.watch(ctx.job.watch, {});
      await sleep(350);
      holder.classList.add('running');
      ctx.bench.prompt('The seconds hand steps forward again.');
      ctx.feel('seconds_start'); ctx.playSfx('Timegrapher_ticks');
      await confirm(ctx, 'It’s ticking');
    } },
  ],
};
