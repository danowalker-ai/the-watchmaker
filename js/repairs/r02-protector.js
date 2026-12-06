// R02 — Screen protector. Wipe, blow off dust, align the film, lay it down, smooth out the bubbles.
import { h, sleep, tapOnce } from '../ui.js';
import { push, dragTo, placeAt, pointOf, scrub, sweepOver } from './kit.js';

const SCREEN = { x: 150, y: 280, r: 84 };
function draw(ctx) { return ctx.bench.watch(ctx.job.watch); }
function screenBox(holder) {
  const a = pointOf(holder, SCREEN.x - SCREEN.r, SCREEN.y - SCREEN.r), b = pointOf(holder, SCREEN.x + SCREEN.r, SCREEN.y + SCREEN.r);
  return { cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, size: b.x - a.x };
}
const pad = (ctx, holder, cls, inner = '') => {
  const s = screenBox(holder);
  const el = h(`<div class="${cls}" style="width:${s.size}px;height:${s.size}px">${inner}</div>`);
  return placeAt(ctx, el, { x: s.cx, y: s.cy });
};

export const R02 = {
  id: 'r02',
  steps: [
    { id: 'wipe', prompt: 'Take the cloth and wipe the screen clean', async mount(s, ctx) {
      const holder = draw(ctx);
      const smudges = [[-28, -18, 30, 16, -20], [20, 22, 36, 14, 15], [6, -34, 22, 10, 40], [-14, 30, 18, 9, -5]]
        .map(([x, y, rx, ry, a]) => `<ellipse cx="${50 + x / 1.7}%" cy="${50 + y / 1.7}%" rx="${rx}%" ry="${ry}%" transform="rotate(${a} 50 50)" />`).join('');
      const p = pad(ctx, holder, 'scrub-pad', `<svg viewBox="0 0 100 100" preserveAspectRatio="none" class="smudges"><g fill="#cfd6d2" opacity=".22">${smudges}</g></svg>`);
      const slot = ctx.bench.tools(['cloth']).cloth;
      await tapOnce(slot); ctx.feel('tool_pickup'); slot.classList.add('held');
      const sm = p.querySelector('.smudges');
      await scrub(ctx, p, { sound: 'Microfiber_wipe', onProgress: v => { sm.style.opacity = String(1 - v); } });
      ctx.feel('snap_guide'); slot.classList.add('used'); await sleep(250);
    } },
    { id: 'blow', prompt: 'Squeeze the blower to clear the dust', async mount(s, ctx) {
      const holder = draw(ctx);
      const specks = [[30, 34], [62, 28], [44, 58], [70, 64], [24, 66], [52, 44]];
      const p = pad(ctx, holder, 'dust-pad', specks.map(([x, y]) => `<i class="speck" style="left:${x}%;top:${y}%"></i>`).join(''));
      const slot = ctx.bench.tools(['blower']).blower;
      for (let puff = 0; puff < 3; puff++) {
        await tapOnce(slot);
        ctx.feel('envelope_open'); slot.classList.add('active'); setTimeout(() => slot.classList.remove('active'), 180);
        [...p.querySelectorAll('.speck:not(.gone)')].slice(0, 2).forEach(sp => sp.classList.add('gone'));
      }
      await sleep(350);
    } },
    { id: 'align', prompt: 'Lay the film over the screen', async mount(s, ctx) {
      ctx.bench.tools([]);
      const holder = draw(ctx);
      const sb = screenBox(holder);
      const slot = placeAt(ctx, h(`<div class="film-slot" style="width:${sb.size}px;height:${sb.size}px"></div>`), { x: sb.cx, y: sb.cy });
      const film = placeAt(ctx, h(`<div class="film loose" style="width:${sb.size * 0.9}px;height:${sb.size * 0.9}px"></div>`), pointOf(holder, 150, 500));
      await dragTo(ctx, film, slot, { radius: 40 });
      ctx.feel('snap_guide'); film.remove(); slot.remove();
    } },
    { id: 'lay', prompt: 'Press and hold to lay it down', async mount(s, ctx) {
      const holder = draw(ctx);
      const f = pad(ctx, holder, 'film-press', '');
      await push(ctx, f, { x: 0, y: 70 }, { follow: 0.12, release: 'battery_seat', holdMs: 900 });
      f.classList.add('laid');
    } },
    { id: 'smooth', prompt: 'Run your finger over each bubble', async mount(s, ctx) {
      const holder = draw(ctx);
      const spots = [[34, 36], [64, 40], [48, 56], [30, 66], [68, 68]];
      const p = pad(ctx, holder, 'film-press laid', spots.map(([x, y]) => `<i class="bubble" style="left:${x}%;top:${y}%"></i>`).join(''));
      await sweepOver(ctx, p, [...p.querySelectorAll('.bubble')], { onHit: b => { b.classList.add('gone'); ctx.feel('bubble_pop'); } });
      await sleep(300);
    } },
  ],
};
