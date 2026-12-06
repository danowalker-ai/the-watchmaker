// The miniature: the home screen. It opens small, floating like a model on a table;
// spread two fingers to look closer, drag to look around. Physical objects are the only buttons,
// and each one breathes a soft gold ring to say it can be touched.
import { h, sleep, reducedMotion } from '../ui.js';

// Stage I — the humble bench. Hotspots in % of the image.
export const STAGE_I = {
  img: 'assets/img/humble-bench.webp', w: 1039, h: 1514,
  spots: {
    desk:     { x: 48, y: 52, w: 26, h: 9,  label: 'The bench' },
    journal:  { x: 58, y: 38, w: 12, h: 10, label: 'Journal' },
    clock:    { x: 70, y: 30, w: 7,  h: 6,  label: 'Settings' },
    research: { x: 85, y: 67, w: 14, h: 8,  label: 'Research' },
  },
  focus: 'desk',
};

const MIN = 0.62, MAX = 2.6, GLIDE = 4.2;
const LABELS = { desk: 'The bench', journal: 'Journal', clock: 'Settings', research: 'Research' };

export function mountDiorama(root, handlers, stage = STAGE_I) {
  stage = { focus: 'desk', ...stage };
  const port = h(`<div class="dio-port"><div class="world"><img class="backdrop" src="${stage.img}" alt="" draggable="false"></div>
    <p class="dio-hint">Spread two fingers to look closer</p>
    <button class="crumb" aria-label="Back to the apprenticeships">‹ Apprenticeships</button></div>`);
  root.append(port);
  const world = port.querySelector('.world'), hint = port.querySelector('.dio-hint');
  port.querySelector('.crumb').addEventListener('click', e => { e.stopPropagation(); handlers.back?.(); });
  for (const [name, s] of Object.entries(stage.spots)) {
    const el = h(`<button class="spot spot-${name}" aria-label="${s.label || LABELS[name] || name}" style="left:${s.x}%;top:${s.y}%;width:${s.w}%;height:${s.h}%"><i class="ring"></i></button>`);
    el.addEventListener('click', e => { if (moved) { e.preventDefault(); return; } handlers[name]?.(); });
    world.append(el);
  }
  const marker = h(`<div class="diamond-mark"><i></i><span></span></div>`);
  world.append(marker);

  // View: world is laid out at "fit" size (whole miniature visible), then scaled by s and panned by (x, y).
  let fit = { w: 0, h: 0 }, view = { s: MIN, x: 0, y: 0 }, saved = null, moved = false;
  const vp = () => ({ w: port.clientWidth || innerWidth, h: port.clientHeight || innerHeight });
  function layout() {
    const { w, h: hh } = vp();
    const k = Math.min(w / stage.w, hh / stage.h) * 0.96;
    fit = { w: stage.w * k, h: stage.h * k };
    Object.assign(world.style, { width: `${fit.w}px`, height: `${fit.h}px`, left: `${(w - fit.w) / 2}px`, top: `${(hh - fit.h) / 2}px` });
    apply(false);
  }
  function clampView() {
    const { w, h: hh } = vp();
    const mx = Math.max(0, (fit.w * view.s - w) / 2 + 40), my = Math.max(0, (fit.h * view.s - hh) / 2 + 40);
    view.x = Math.max(-mx, Math.min(mx, view.x)); view.y = Math.max(-my, Math.min(my, view.y));
  }
  function apply(animate) {
    world.style.transition = animate ? '' : 'none';
    world.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.s})`;
    port.style.setProperty('--inv', String(1 / view.s));
  }

  // Pinch, pan and double-tap.
  const pts = new Map(); let start = null, lastTap = 0;
  const snapshot = () => ({ view: { ...view }, pts: new Map([...pts].map(([k, v]) => [k, { ...v }])) });
  port.addEventListener('pointerdown', e => {
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) moved = false;
    start = snapshot();
  });
  port.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId) || world.classList.contains('zoomed')) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const a = [...pts.values()], b = [...start.pts.values()];
    if (a.length >= 2 && b.length >= 2) {
      const d0 = Math.hypot(b[0].x - b[1].x, b[0].y - b[1].y), d1 = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
      const c0 = { x: (b[0].x + b[1].x) / 2, y: (b[0].y + b[1].y) / 2 }, c1 = { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2 };
      const s = Math.max(MIN, Math.min(MAX, start.view.s * d1 / Math.max(20, d0)));
      const { w, h: hh } = vp(), k = s / start.view.s;
      const ox = c0.x - w / 2, oy = c0.y - hh / 2;
      view = { s, x: ox - (ox - start.view.x) * k + (c1.x - c0.x), y: oy - (oy - start.view.y) * k + (c1.y - c0.y) };
      moved = true; hint.classList.add('gone');
    } else if (a.length === 1 && b.length === 1 && view.s > MIN + 0.01) {
      const dx = a[0].x - b[0].x, dy = a[0].y - b[0].y;
      if (Math.hypot(dx, dy) > 8) moved = true;
      if (moved) view = { ...start.view, x: start.view.x + dx, y: start.view.y + dy };
    } else return;
    clampView(); apply(false);
  });
  const lift = e => {
    pts.delete(e.pointerId);
    start = snapshot();
    if (e.type === 'pointerup' && !moved && !e.target.closest('.spot, .crumb') && !world.classList.contains('zoomed')) {
      const now = performance.now();
      if (now - lastTap < 320) { // double-tap: in, or back out
        view = view.s > 1.2 ? { s: MIN, x: 0, y: 0 } : { s: 1.8, x: 0, y: 0 };
        clampView(); apply(true); hint.classList.add('gone');
      }
      lastTap = now;
    }
  };
  port.addEventListener('pointerup', lift); port.addEventListener('pointercancel', lift);

  layout();
  addEventListener('resize', layout);

  const spotOf = name => stage.spots[name];
  return {
    destroy() { removeEventListener('resize', layout); port.remove(); },
    /** mode: 'envelope' | 'resume' | 'rest' */
    setMode(mode) {
      const d = spotOf(stage.focus);
      marker.style.display = mode === 'rest' ? 'none' : '';
      marker.style.left = `${d.x}%`; marker.style.top = `${d.y - d.h / 2 - 2}%`;
      marker.querySelector('span').textContent = mode === 'envelope' ? 'A letter has arrived' : mode === 'resume' ? 'Resume work' : '';
      port.querySelector(`.spot-${stage.focus}`).classList.toggle('calling', mode !== 'rest');
    },
    async glideIn() {
      saved = { ...view };
      const d = spotOf(stage.focus);
      const px = (d.x / 100 - 0.5) * fit.w, py = (d.y / 100 - 0.5) * fit.h;
      view = { s: GLIDE, x: -px * GLIDE, y: -py * GLIDE };
      world.classList.add('zoomed'); port.classList.add('at-bench'); apply(true);
      await sleep(reducedMotion() ? 0 : 900);
    },
    async glideOut() {
      view = saved || { s: MIN, x: 0, y: 0 };
      world.classList.remove('zoomed'); port.classList.remove('at-bench'); apply(true);
      await sleep(reducedMotion() ? 0 : 900);
    },
  };
}
