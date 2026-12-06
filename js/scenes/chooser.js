// First launch: choose one of four apprenticeships, then read the master's welcome.
import { h, tapOnce, sleep } from '../ui.js';
import { feel } from '../haptics.js';
import { playSfx } from '../audio.js';
import { DESKS } from '../desks.js';
import { esc } from '../art/paper.js';

export function chooseDesk(root) {
  // One open page: all four miniatures. Tap one (or spread two fingers on it) to glide in;
  // its desk breathes a gold ring — tap that to begin. Tap elsewhere or pinch in to drift back out.
  const el = h(`<section class="chooser open-page">
    <header><p class="eyebrow">The Watchmaker</p><h2>Where would you like to begin your apprenticeship?</h2></header>
    <div class="stage-area"><div class="desk-grid">${DESKS.map(d => `<figure class="desk-cell" data-desk="${d.id}">
      <div class="art"><img src="${d.img}" alt="${esc(d.name)}" draggable="false">
        <button class="begin-ring" style="left:${d.spots.desk.x}%;top:${d.spots.desk.y}%" aria-label="Begin at ${esc(d.name)}"><i class="ring"></i><span>Begin here</span></button></div>
      <figcaption>${esc(d.short)}</figcaption></figure>`).join('')}</div></div>
    <div class="desk-caption"><h3></h3><p class="place"></p><p class="blurb"></p></div>
  </section>`);
  root.append(el);
  const grid = el.querySelector('.desk-grid'), area = el.querySelector('.stage-area'), cap = el.querySelector('.desk-caption');
  let chosen = null;

  function zoomTo(cell) {
    const d = DESKS.find(x => x.id === cell.dataset.desk);
    const a = area.getBoundingClientRect(), g = grid.getBoundingClientRect(), c = cell.querySelector('.art').getBoundingClientRect();
    const s = Math.min(a.width * 0.94 / c.width, a.height * 0.86 / c.height);
    const gc = { x: g.left + g.width / 2, y: g.top + g.height / 2 }, cc = { x: c.left + c.width / 2, y: c.top + c.height / 2 };
    const target = { x: a.left + a.width / 2, y: a.top + a.height * 0.46 };
    const tx = target.x - gc.x - (cc.x - gc.x) * s, ty = target.y - gc.y - (cc.y - gc.y) * s;
    grid.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
    grid.style.setProperty('--inv', String(1 / s));
    el.querySelectorAll('.desk-cell').forEach(x => x.classList.toggle('chosen', x === cell));
    el.classList.add('zoomed');
    cap.querySelector('h3').textContent = d.name; cap.querySelector('.place').textContent = d.place; cap.querySelector('.blurb').textContent = d.blurb;
    chosen = cell; feel('snap_guide');
  }
  function zoomOut() {
    if (!chosen) return;
    grid.style.transform = ''; grid.style.setProperty('--inv', '1');
    el.classList.remove('zoomed'); el.querySelectorAll('.desk-cell').forEach(x => x.classList.remove('chosen'));
    chosen = null;
  }

  // Taps and two-finger spreads.
  const pts = new Map(); let d0 = 0, pinched = false;
  el.addEventListener('pointerdown', e => {
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { const [p, q] = [...pts.values()]; d0 = Math.hypot(p.x - q.x, p.y - q.y); pinched = false; }
  });
  el.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size !== 2 || pinched) return;
    const [p, q] = [...pts.values()], d1 = Math.hypot(p.x - q.x, p.y - q.y);
    if (d1 / d0 > 1.25 && !chosen) {
      const mid = document.elementFromPoint((p.x + q.x) / 2, (p.y + q.y) / 2)?.closest('.desk-cell');
      if (mid) { zoomTo(mid); pinched = true; }
    } else if (d1 / d0 < 0.8 && chosen) { zoomOut(); pinched = true; }
  });
  const lift = e => { pts.delete(e.pointerId); };
  el.addEventListener('pointerup', lift); el.addEventListener('pointercancel', lift);

  return new Promise(resolve => {
    el.addEventListener('click', async e => {
      if (pinched) { pinched = pts.size > 0; return; }
      const ring = e.target.closest('.begin-ring');
      if (ring && chosen && ring.closest('.desk-cell') === chosen) {
        const desk = DESKS.find(x => x.id === chosen.dataset.desk);
        feel('stamp'); playSfx('Clasp_close');
        el.classList.add('chosen-out'); await sleep(450); el.remove();
        resolve(desk); return;
      }
      const cell = e.target.closest('.desk-cell');
      if (cell && cell !== chosen) { if (chosen) zoomOut(); requestAnimationFrame(() => zoomTo(cell)); }
      else if (!cell || cell !== chosen) zoomOut();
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
