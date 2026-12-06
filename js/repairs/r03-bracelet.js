// R03 — Bracelet sizing. Find the marked links, push their pins, lift them out, rejoin, close the clasp.
import { h, sleep } from '../ui.js';
import { push, dragTo, placeAt, pointOf, pickTool, confirm, data } from './kit.js';

function draw(ctx, opts) { return ctx.bench.watch(ctx.job.watch, opts); }

export const R03 = {
  id: 'r03',
  steps: [
    { id: 'find_links', prompt: 'Find two links marked with a small arrow', async mount(s, ctx) {
      const holder = draw(ctx, {});
      const marked = new Set();
      await new Promise(resolve => {
        holder.querySelectorAll('[data-part="link"][data-removable="true"]').forEach(link => {
          link.addEventListener('click', () => {
            if (marked.has(link.dataset.i) || marked.size >= 2) return;
            marked.add(link.dataset.i); link.classList.add('marked'); ctx.feel('snap_guide');
            if (marked.size === 2) resolve();
          });
        });
      });
      await sleep(350);
    } },
    { id: 'push_pins', prompt: 'Push each pin out, in the direction of the arrow', async mount(s, ctx) {
      await pickTool(ctx, 'pin_pusher');
      const out = [];
      for (const i of ['4', '5']) {
        const holder = draw(ctx, { pinsOut: out });
        holder.querySelectorAll('[data-part="link"][data-i="4"],[data-part="link"][data-i="5"]').forEach(l => { if (l.dataset.run === 'bottom') l.classList.add('marked'); });
        const pin = holder.querySelector(`[data-part="pin"][data-i="${i}"]`);
        await push(ctx, pin, { x: 90, y: 0 }, { follow: 0.3, release: 'pin_release', sound: 'Bracelet_pin_release', delicate: true });
        out.push(Number(i));
      }
      draw(ctx, { pinsOut: out });
      ctx.bench.tray.querySelector('.tool-slot')?.classList.add('used');
    } },
    { id: 'remove_links', prompt: 'Lift the two loose links into the dish', async mount(s, ctx) {
      const holder = draw(ctx, { linksRemoved: 2 });
      const dish = placeAt(ctx, h('<div class="dish" aria-label="Parts dish"></div>'), pointOf(holder, 40, 470));
      const links = placeAt(ctx, h('<div class="loose-links loose"><i></i><i></i></div>'), pointOf(holder, 230, 470));
      await dragTo(ctx, links, dish, { radius: 50 });
      ctx.feel('battery_seat'); ctx.playSfx('Tool_pickup');
      links.remove(); dish.classList.add('full');
      data(ctx).linksRemoved = 2;
      await sleep(300);
    } },
    { id: 'rejoin', prompt: 'Close the gap and press the pin back home', async mount(s, ctx) {
      const holder = draw(ctx, { linksRemoved: 2, pinsOut: [3] });
      const pin = holder.querySelector('[data-part="pin"][data-i="3"]');
      await push(ctx, pin, { x: -90, y: 0 }, { follow: 0.3, release: 'spring_bar_seat', sound: 'Bracelet_pin_release', delicate: true });
      draw(ctx, { linksRemoved: 2 });
    } },
    { id: 'clasp', prompt: 'Fold the clasp closed', async mount(s, ctx) {
      ctx.bench.tools([]);
      const holder = draw(ctx, { linksRemoved: 2 });
      const clasp = holder.querySelector('[data-part="clasp"]');
      await push(ctx, clasp, { x: 0, y: -60 }, { follow: 0.4, release: 'clasp_close', sound: 'Clasp_close' });
    } },
    { id: 'check_fit', prompt: 'It sits right. Room for one finger, no more.', async mount(s, ctx) {
      const holder = draw(ctx, { linksRemoved: 2 });
      holder.classList.add('on-wrist');
      await confirm(ctx, 'A good fit');
    } },
  ],
};
