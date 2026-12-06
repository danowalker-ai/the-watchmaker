// First launch: choose one of four apprenticeships, then read the master's welcome.
import { h, tapOnce, sleep } from '../ui.js';
import { feel } from '../haptics.js';
import { playSfx } from '../audio.js';
import { DESKS } from '../desks.js';
import { esc } from '../art/paper.js';

export function chooseDesk(root) {
  // One open page. The four desks start very small, spread out like models on a table.
  // Zoom in freely (spread two fingers, drag, or tap a desk to glide to it). Whichever desk is the
  // only one left on screen is selected: its name appears and its desk calls with a gold ring.
  const el = h(`<section class="chooser open-page">
    <header><p class="eyebrow">The Watchmaker</p><h2>Where would you like to begin your apprenticeship?</h2></header>
    <div class="table"><div class="field">${DESKS.map((d, i) => `<figure class="desk-cell" data-desk="${d.id}" style="--col:${i % 2};--row:${Math.floor(i / 2)}">
      <img src="${d.img}" alt="${esc(d.name)}" draggable="false">
      <button class="begin-ring" style="left:${d.spots.desk.x}%;top:${d.spots.desk.y}%" aria-label="Begin at ${esc(d.name)}"><i class="ring"></i><span>Begin here</span></button>
      <figcaption>${esc(d.short)}</figcaption></figure>`).join('')}</div></div>
    <p class="table-hint">Spread two fingers to look closer</p>
    <div class="desk-caption"><h3></h3><p class="place"></p><p class="blurb"></p></div>
  </section>`);
  root.append(el);
  const table = el.querySelector('.table'), field = el.querySelector('.field'), cap = el.querySelector('.desk-caption');
  const cells = [...el.querySelectorAll('.desk-cell')];

  // Layout in "desk units" (D = one desk's width). Gaps are wide enough that a desk filling the
  // screen pushes its neighbours fully off it.
  const GAP_X = 0.45, GAP_Y = 1.1;
  let D = 0, view = { s: 1, x: 0, y: 0 }, chosen = null;
  function layout() {
    const vw = table.clientWidth, vh = table.clientHeight;
    D = Math.min(vw * 0.62 / (2 + GAP_X), vh * 0.62 / (2 + GAP_Y)); // whole field ~62% of the screen: very small desks
    field.style.width = `${D * (2 + GAP_X)}px`; field.style.height = `${D * (2 + GAP_Y)}px`;
    field.style.setProperty('--d', `${D}px`); field.style.setProperty('--gx', `${D * GAP_X}px`); field.style.setProperty('--gy', `${D * GAP_Y}px`);
    apply(false);
  }
  const maxS = () => Math.min(table.clientWidth * 0.94 / D, table.clientHeight * 0.7 / D);
  function clamp() {
    view.s = Math.max(1, Math.min(maxS(), view.s));
    const fw = field.offsetWidth * view.s, fh = field.offsetHeight * view.s;
    const mx = Math.max(0, fw / 2), my = Math.max(0, fh / 2);
    view.x = Math.max(-mx, Math.min(mx, view.x)); view.y = Math.max(-my, Math.min(my, view.y));
  }
  function apply(animate) {
    field.style.transition = animate ? 'transform 700ms cubic-bezier(.45,.05,.25,1)' : 'none';
    field.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.s})`;
    field.style.setProperty('--inv', String(1 / view.s));
    el.classList.toggle('closer', view.s > 1.15);
    if (animate) setTimeout(select, 720); else select();
  }

  // Which desks are on screen? The selected desk is the only one meaningfully visible.
  function visibleFraction(cell) {
    const r = cell.querySelector('img').getBoundingClientRect(), t = table.getBoundingClientRect();
    const w = Math.max(0, Math.min(r.right, t.right) - Math.max(r.left, t.left));
    const hh = Math.max(0, Math.min(r.bottom, t.bottom) - Math.max(r.top, t.top));
    return (w * hh) / Math.max(1, r.width * r.height);
  }
  function select() {
    const vis = cells.map(c => [c, visibleFraction(c)]);
    const shown = vis.filter(([, f]) => f > 0.08);
    const pick = shown.length === 1 && shown[0][1] > 0.6 ? shown[0][0] : null;
    if (pick === chosen) return;
    chosen = pick;
    cells.forEach(c => c.classList.toggle('chosen', c === chosen));
    el.classList.toggle('selected', !!chosen);
    if (chosen) {
      const d = DESKS.find(x => x.id === chosen.dataset.desk);
      cap.querySelector('h3').textContent = d.name; cap.querySelector('.place').textContent = d.place; cap.querySelector('.blurb').textContent = d.blurb;
      feel('snap_guide');
    }
  }

  // Glide so one desk fills the screen (a tap does this; fingers can do it too).
  // The field is translated by (x, y) and scaled by s about its own centre O, so a point now at
  // screen position p lands at O + (x', y') + k * (p - O - (x, y)) after the change (k = s' / s).
  function glideTo(cell) {
    const t = table.getBoundingClientRect(), r = cell.querySelector('img').getBoundingClientRect();
    const fr = field.getBoundingClientRect();
    const fc = { x: fr.left + fr.width / 2, y: fr.top + fr.height / 2 };      // = O + (x, y)
    const O = { x: fc.x - view.x, y: fc.y - view.y };
    const dc = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    const target = { x: t.left + t.width / 2, y: t.top + t.height * 0.45 };
    const s = maxS(), k = s / view.s;
    view = { s, x: target.x - O.x - k * (dc.x - fc.x), y: target.y - O.y - k * (dc.y - fc.y) };
    clamp(); apply(true);
  }
  function zoomOut() { view = { s: 1, x: 0, y: 0 }; apply(true); }

  // Pinch, pan, tap.
  const pts = new Map(); let start = null, moved = false;
  const snap = () => ({ view: { ...view }, pts: new Map([...pts].map(([k, v]) => [k, { ...v }])) });
  table.addEventListener('pointerdown', e => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 1) moved = false; start = snap(); });
  table.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const a = [...pts.values()], b = [...start.pts.values()];
    const t = table.getBoundingClientRect(), C = { x: t.left + t.width / 2, y: t.top + t.height / 2 };
    if (a.length >= 2 && b.length >= 2) {
      const d0 = Math.hypot(b[0].x - b[1].x, b[0].y - b[1].y), d1 = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
      const c0 = { x: (b[0].x + b[1].x) / 2 - C.x, y: (b[0].y + b[1].y) / 2 - C.y }, c1 = { x: (a[0].x + a[1].x) / 2 - C.x, y: (a[0].y + a[1].y) / 2 - C.y };
      const s = Math.max(1, Math.min(maxS(), start.view.s * d1 / Math.max(20, d0))), k = s / start.view.s;
      view = { s, x: c0.x - (c0.x - start.view.x) * k + (c1.x - c0.x), y: c0.y - (c0.y - start.view.y) * k + (c1.y - c0.y) };
      moved = true; el.querySelector('.table-hint').classList.add('gone');
    } else if (a.length === 1 && b.length === 1 && view.s > 1.01) {
      const dx = a[0].x - b[0].x, dy = a[0].y - b[0].y;
      if (Math.hypot(dx, dy) > 8) moved = true;
      if (moved) view = { ...start.view, x: start.view.x + dx, y: start.view.y + dy };
    } else return;
    clamp(); apply(false);
  });
  const lift = e => { pts.delete(e.pointerId); start = snap(); };
  table.addEventListener('pointerup', lift); table.addEventListener('pointercancel', lift);

  layout();
  addEventListener('resize', layout);

  return new Promise(resolve => {
    el.addEventListener('click', async e => {
      if (moved) { moved = false; return; }
      const ring = e.target.closest('.begin-ring');
      if (ring && chosen && ring.closest('.desk-cell') === chosen) {
        const desk = DESKS.find(x => x.id === chosen.dataset.desk);
        feel('stamp'); playSfx('Clasp_close');
        removeEventListener('resize', layout);
        el.classList.add('chosen-out'); await sleep(450); el.remove();
        resolve(desk); return;
      }
      const cell = e.target.closest('.desk-cell');
      if (cell && cell !== chosen) glideTo(cell);
      else if (!cell) zoomOut();
    });
  });
}

export async function masterLetter(root, desk) {
  const el = h(`<section class="chooser letter-view"><article class="paper letter">${desk.master.letter.split(/\n\s*\n/).map(p => `<p>${esc(p)}</p>`).join('')}</article>
    <button class="begin diamond-btn"><i></i><span>Take your seat</span></button></section>`);
  root.append(el);
  feel('envelope_open'); playSfx('Paper_envelope_open');
  await tapOnce(el.querySelector('.begin'));
  feel('snap_guide');
  el.classList.add('chosen'); await sleep(400); el.remove();
}
