// R01 — Smartwatch band. Release the old band at both ends, choose a soft new one, click it in, fit it.
import { h, sleep } from '../ui.js';
import { bandPieceSVG } from '../art/watch.js';
import { push, dragTo, choose, placeAt, pointOf, data } from './kit.js';

const CHOICES = [
  { key: 'sport_loop', label: 'Woven loop' },
  { key: 'silicone_rose', label: 'Soft silicone' },
  { key: 'leather_tan', label: 'Leather' },
];

function draw(ctx, opts) { return ctx.bench.watch(ctx.job.watch, opts); }

async function release(ctx, end) {
  const holder = draw(ctx, { bandEnds: end === 'bottom' ? { top: 'removed' } : {} });
  const btn = holder.querySelector(`[data-part="release_button"][data-end="${end}"]`);
  const band = holder.querySelector(`[data-part="band"][data-end="${end}"]`);
  await push(ctx, btn, { x: 0, y: end === 'top' ? -110 : 110 }, { move: band, follow: 0.35, release: 'band_click', sound: 'Spring_bar_snap' });
  band.style.transition = 'transform 380ms ease-in, opacity 380ms';
  band.style.transform = `translate(0, ${end === 'top' ? -160 : 160}px)`; band.style.opacity = '0';
  await sleep(400);
}

export const R01 = {
  id: 'r01',
  steps: [
    { id: 'release_old', prompt: 'Press the release and slide the top band out', mount: (s, ctx) => release(ctx, 'top') },
    { id: 'remove_old', prompt: 'Now the bottom band', mount: (s, ctx) => release(ctx, 'bottom') },
    { id: 'choose_band', prompt: 'Choose a soft band for long shifts', async mount(s, ctx) {
      draw(ctx, { strap: 'removed' });
      const items = CHOICES.map(c => ({ ...c, html: `<span class="swatch" style="background:linear-gradient(90deg,var(--sw-a),var(--sw-b))" data-kind="${c.key}"></span>` }));
      data(ctx).band = await choose(ctx, items, 'data-band-choice');
      ctx.bench.tray.classList.remove('on');
    } },
    { id: 'attach_new', prompt: 'Click each end of the new band into place', async mount(s, ctx) {
      const kind = data(ctx).band || 'sport_loop';
      const ends = { top: 'removed', bottom: 'removed' };
      let holder = draw(ctx, { bandEnds: ends, strapKind: kind });
      for (const end of ['top', 'bottom']) {
        const slotP = pointOf(holder, 150, end === 'top' ? 190 : 370);
        const slot = placeAt(ctx, h(`<div class="slot" data-end="${end}"></div>`), slotP);
        const sideP = pointOf(holder, end === 'top' ? 40 : 260, end === 'top' ? 120 : 440);
        const piece = placeAt(ctx, h(`<div class="new-band loose" data-end="${end}">${bandPieceSVG(kind, end, 66, 150)}</div>`), sideP);
        await dragTo(ctx, piece, slot);
        ctx.feel('band_click'); ctx.playSfx('Clasp_close');
        piece.remove(); slot.remove();
        ends[end] = 'installed';
        holder = draw(ctx, { bandEnds: ends, strapKind: kind });
        await sleep(200);
      }
    } },
    { id: 'fit', prompt: 'Slide the keeper down until it sits snug', async mount(s, ctx) {
      const holder = draw(ctx, { strapKind: data(ctx).band || 'sport_loop' });
      const keeper = placeAt(ctx, h('<div class="keeper" aria-label="Band keeper"></div>'), pointOf(holder, 150, 400));
      await push(ctx, keeper, { x: 0, y: 90 }, { follow: 1, ticks: [0.33, 0.66], release: 'clasp_close', sound: 'Clasp_close' });
      await sleep(300);
    } },
  ],
};
