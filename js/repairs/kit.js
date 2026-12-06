// Shared gesture recipes for repairs. Every recipe resolves only when the player succeeds;
// a slip just slides back, with no penalty.
import { h, tapOnce, svgPoint, diamond } from '../ui.js';

/** Absolutely-positioned layer over the work area for loose parts and slots. */
export function overlay(ctx) {
  let o = ctx.bench.work.querySelector('.overlay');
  if (!o) { o = h('<div class="overlay"></div>'); ctx.bench.work.append(o); }
  return o;
}

/** Place el in the overlay centred on screen point p. */
export function placeAt(ctx, el, p) {
  const r = ctx.bench.work.getBoundingClientRect();
  el.style.left = `${p.x - r.left}px`; el.style.top = `${p.y - r.top}px`;
  overlay(ctx).append(el);
  return el;
}

export const pointOf = (holder, x, y) => svgPoint(holder.querySelector('svg'), x, y);

/**
 * Press and push `el` along `vector` (screen px). Haptics build with progress.
 * opts: move (element that follows the finger), follow (0..1 fraction of travel shown), ticks ([0..1] positions for snap_guide),
 * buildName (continuous pattern), release (moment on completion), sound, delicate (duck music).
 */
export function push(ctx, el, vector, opts = {}) {
  const { move = el, follow = 0.4, ticks = [], buildName = 'press_build', release, sound, delicate = false, holdMs = 0 } = opts;
  return new Promise(resolve => {
    let id = null, passed = new Set();
    const reset = () => { move.style.transition = 'transform 220ms ease-out'; move.style.transform = ''; };
    const g = ctx.makePress(el, {
      vector, holdMs,
      onStart() {
        ctx.feel('press_begin'); if (delicate) ctx.duck(true);
        id = ctx.feelStart(buildName); ctx.feelUpdate(id, 0.35, 0);
        move.style.transition = 'none'; passed = new Set();
      },
      onProgress(p) {
        ctx.feelUpdate(id, 0.35 + p * 0.65, p * 0.3);
        move.style.transform = holdMs ? `scale(${1 - p * 0.04})` : `translate(${vector.x * p * follow}px, ${vector.y * p * follow}px)`;
        ticks.forEach((t, i) => { if (p >= t && !passed.has(i)) { passed.add(i); ctx.feel('snap_guide'); } });
      },
      onComplete() {
        ctx.feelStop(id); id = null;
        if (release) ctx.feel(release);
        if (sound) ctx.playSfx(sound);
        if (delicate) ctx.duck(false);
        g.dispose(); resolve();
      },
      onCancel() { if (id !== null) ctx.feelStop(id); id = null; if (delicate) ctx.duck(false); reset(); },
    });
  });
}

/** Drag `el` onto `target` (an element). Resolves on a successful drop. */
export function dragTo(ctx, el, target, { radius = 48, onDropped } = {}) {
  return new Promise(resolve => {
    const g = ctx.makeDrag(el, {
      radius,
      targets: () => { const r = target.getBoundingClientRect(); return [{ id: 'slot', x: r.left + r.width / 2, y: r.top + r.height / 2 }]; },
      onStart: () => { ctx.feel('tool_pickup'); el.classList.add('held'); },
      onSnap: () => { ctx.feel('snap_guide'); target.classList.add('hot'); },
      onDrop: t => {
        el.classList.remove('held'); target.classList.remove('hot');
        if (t) { g.dispose(); onDropped?.(); resolve(); }
      },
      onCancel: () => { el.classList.remove('held'); target.classList.remove('hot'); },
    });
  });
}

/**
 * Offer choices in the tray; resolves with the chosen key. items: [{ key, label, html }].
 * accept(key) false = that part simply doesn't fit: it shakes and the tray stays put.
 */
export function choose(ctx, items, attr = 'data-choice', accept = () => true) {
  const tray = ctx.bench.tray;
  tray.replaceChildren(); tray.classList.add('on');
  return new Promise(resolve => {
    let done = false;
    for (const it of items) {
      const b = h(`<button class="tool-slot choice" ${attr}="${it.key}" aria-label="${it.label}">${it.html}<small>${it.label}</small></button>`);
      b.addEventListener('click', () => {
        if (done) return;
        ctx.feel('snap_guide');
        if (!accept(it.key)) {
          b.classList.remove('nofit'); void b.offsetWidth; b.classList.add('nofit');
          return;
        }
        done = true; ctx.playSfx('Tool_pickup');
        tray.querySelectorAll('.choice').forEach(c => c.classList.toggle('active', c === b));
        setTimeout(() => resolve(it.key), 260);
      });
      tray.append(b);
    }
  });
}

/** Pick up a tool from the tray (tap). Resolves with the slot element. */
export async function pickTool(ctx, name) {
  const slots = ctx.bench.tools([name]);
  const s = slots[name];
  await tapOnce(s);
  ctx.feel('tool_pickup'); ctx.playSfx('Tool_pickup');
  s.classList.add('held');
  return s;
}

export function confirm(ctx, label) {
  const d = diamond(ctx.bench.el, { label, x: '50%', y: 'calc(100% - 64px - env(safe-area-inset-bottom))', cls: 'low' });
  return tapOnce(d).then(() => d.remove());
}

export const data = ctx => (ctx.state.repairData ||= {});

/**
 * Rub back and forth over el. Haptic texture follows finger speed; resolves after `needed` px of travel.
 * onProgress(p) lets the repair fade smudges as the player works.
 */
export function scrub(ctx, el, { needed = 1400, pattern = 'screen_wipe', sound, onProgress } = {}) {
  return new Promise(resolve => {
    let last = null, dist = 0, id = null, lastT = 0, soundAt = 0;
    const up = () => { last = null; if (id !== null) { ctx.feelStop(id); id = null; } };
    el.addEventListener('pointerdown', e => {
      last = { x: e.clientX, y: e.clientY }; lastT = performance.now();
      try { el.setPointerCapture(e.pointerId); } catch {}
      id = ctx.feelStart(pattern); ctx.feelUpdate(id, 0.4, 0);
    });
    el.addEventListener('pointermove', e => {
      if (!last) return;
      const d = Math.hypot(e.clientX - last.x, e.clientY - last.y), now = performance.now();
      const speed = d / Math.max(8, now - lastT);
      last = { x: e.clientX, y: e.clientY }; lastT = now; dist += d;
      ctx.feelUpdate(id, Math.min(1, 0.4 + speed * 0.6), 0);
      if (sound && dist - soundAt > 260) { soundAt = dist; ctx.playSfx(sound); }
      const p = Math.min(1, dist / needed); onProgress?.(p);
      if (p >= 1) { up(); resolve(); last = null; dist = -Infinity; }
    });
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  });
}

/** Run a finger over targets (elements); each one touched calls onHit(el) once. Resolves when all are hit. */
export function sweepOver(ctx, area, targets, { radius = 30, onHit } = {}) {
  return new Promise(resolve => {
    const left = new Set(targets);
    const check = e => {
      for (const t of [...left]) {
        const r = t.getBoundingClientRect();
        if (Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) <= radius) {
          left.delete(t); onHit?.(t);
          if (!left.size) resolve();
        }
      }
    };
    area.addEventListener('pointerdown', e => { try { area.setPointerCapture(e.pointerId); } catch {} check(e); });
    area.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') check(e); });
  });
}
