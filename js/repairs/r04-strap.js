// R04 — Leather strap. Pick the lug width and a style, release the spring bars, fit the new strap, seat the bars.
import { h, sleep } from '../ui.js';
import { bandPieceSVG } from '../art/watch.js';
import { push, dragTo, choose, placeAt, pointOf, pickTool, data } from './kit.js';

const R = 74, TOP_BAR = 280 - R * 0.78 - 20, BOTTOM_BAR = 280 + R * 0.78 + 20;
function draw(ctx, opts) { return ctx.bench.watch(ctx.job.watch, opts); }

async function chooseUntil(ctx, items, ok, attr) {
  for (;;) {
    const key = await choose(ctx, items, attr);
    if (ok(key)) return key;
    const b = ctx.bench.tray.querySelector(`[${attr || 'data-choice'}="${key}"]`);
    b?.classList.remove('active'); b?.classList.add('nofit'); ctx.feel('snap_guide');
    await sleep(420); b?.classList.remove('nofit');
  }
}

export const R04 = {
  id: 'r04',
  steps: [
    { id: 'pick_width', prompt: 'Measure the lugs. Which width fits?', async mount(s, ctx) {
      draw(ctx, {});
      const items = [16, 18, 20].map(mm => ({ key: `w${mm}`, label: `${mm} mm`, html: `<span class="width-gauge" style="width:${mm * 2.2}px"></span>` }));
      await chooseUntil(ctx, items, k => k === `w${ctx.job.watch.lugWidth || 18}`);
      ctx.playSfx('Clasp_close'); ctx.feel('spring_bar_seat');
    } },
    { id: 'pick_style', prompt: 'Choose a strap for June', async mount(s, ctx) {
      draw(ctx, {});
      const items = [['leather_honey', 'Honey'], ['leather_oxblood', 'Oxblood'], ['leather_navy', 'Navy']]
        .map(([key, label]) => ({ key, label, html: `<span class="swatch" data-kind="${key}"></span>` }));
      data(ctx).strap = await choose(ctx, items);
      ctx.bench.tray.classList.remove('on');
    } },
    { id: 'release_bars', prompt: 'Use the fork to press in each spring bar', async mount(s, ctx) {
      await pickTool(ctx, 'spring_bar_tool');
      const ends = {}, bars = {};
      for (const end of ['top', 'bottom']) {
        const holder = draw(ctx, { strapEnds: ends, springBars: bars });
        const bar = holder.querySelector(`[data-part="spring_bar"][data-end="${end}"]`);
        const strap = holder.querySelector(`[data-part="strap"][data-end="${end}"]`);
        await push(ctx, bar, { x: -80, y: 0 }, { move: bar, follow: 0.08, release: 'spring_bar_release', sound: 'Spring_bar_snap', delicate: true });
        strap.style.transition = 'transform 380ms ease-in, opacity 380ms';
        strap.style.transform = `translate(0, ${end === 'top' ? -150 : 150}px)`; strap.style.opacity = '0';
        await sleep(380);
        ends[end] = 'removed'; bars[end] = 'removed';
      }
      draw(ctx, { strap: 'removed', springBars: bars });
    } },
    { id: 'fit_strap', prompt: 'Lay each half of the new strap between the lugs', async mount(s, ctx) {
      ctx.bench.tools([]);
      const kind = data(ctx).strap || 'leather_honey';
      const ends = { top: 'removed', bottom: 'removed' }, bars = { top: 'removed', bottom: 'removed' };
      let holder = draw(ctx, { strapEnds: ends, springBars: bars, strapKind: kind });
      for (const end of ['top', 'bottom']) {
        const slot = placeAt(ctx, h(`<div class="slot" data-end="${end}"></div>`), pointOf(holder, 150, end === 'top' ? TOP_BAR : BOTTOM_BAR));
        const piece = placeAt(ctx, h(`<div class="new-strap new-band loose" data-end="${end}">${bandPieceSVG(kind, end, 56, 140)}</div>`),
          pointOf(holder, end === 'top' ? 40 : 260, end === 'top' ? 130 : 430));
        await dragTo(ctx, piece, slot);
        ctx.feel('snap_guide'); piece.remove(); slot.remove();
        ends[end] = 'installed';
        holder = draw(ctx, { strapEnds: ends, springBars: bars, strapKind: kind });
      }
    } },
    { id: 'seat_bars', prompt: 'Slide each spring bar home until it clicks', async mount(s, ctx) {
      const kind = data(ctx).strap || 'leather_honey';
      ctx.bench.tools(['spring_bar_tool']).spring_bar_tool.classList.add('held');
      const bars = {};
      for (const end of ['top', 'bottom']) {
        const holder = draw(ctx, { strapKind: kind, springBars: bars });
        const bar = holder.querySelector(`[data-part="spring_bar"][data-end="${end}"]`);
        bar.classList.add('loose-bar');
        await push(ctx, bar, { x: 80, y: 0 }, { follow: 0.08, release: 'spring_bar_seat', sound: 'Spring_bar_snap', delicate: true });
      }
      draw(ctx, { strapKind: kind });
      ctx.bench.tools([]);
    } },
  ],
};
