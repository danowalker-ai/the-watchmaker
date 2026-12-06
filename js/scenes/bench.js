// The green leather bench mat and every non-repair step of the loop.
// Each step function resolves when the player has done it; none can fail.
import { h, sleep, tapOnce, diamond } from '../ui.js';
import { feel } from '../haptics.js';
import { playSfx } from '../audio.js';
import { watchSVG } from '../art/watch.js';
import { toolSVG } from '../art/tools.js';
import { envelopeSVG, ticketSVG, letterHTML, receiptHTML, noteHTML } from '../art/paper.js';

export function mountBench(root, { onLeave } = {}) {
  const mat = h(`<section class="mat" aria-hidden="true">
    <div class="mat-border"></div>
    <button class="leave" aria-label="Back to the shop"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M5 21V10a7 7 0 0 1 14 0v11z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="15" cy="15" r="1" fill="currentColor"/></svg><span>Shop</span></button>
    <p class="prompt"><i></i><span></span></p>
    <div class="work"></div>
    <div class="tray"></div>
  </section>`);
  root.append(mat);
  const work = mat.querySelector('.work'), tray = mat.querySelector('.tray'), promptEl = mat.querySelector('.prompt span');
  mat.querySelector('.leave').addEventListener('click', () => onLeave?.());

  const api = {
    el: mat, work, tray,
    show() { mat.classList.add('on'); mat.setAttribute('aria-hidden', 'false'); },
    hide() { mat.classList.remove('on'); mat.setAttribute('aria-hidden', 'true'); },
    prompt(text) { promptEl.textContent = text || ''; mat.querySelector('.prompt').classList.toggle('empty', !text); },
    clear() { work.replaceChildren(); tray.replaceChildren(); tray.classList.remove('on'); },
    /** Put tools in the tray; returns {name: element}. */
    tools(names) {
      tray.replaceChildren();
      const out = {};
      for (const n of names) {
        const b = h(`<button class="tool-slot" data-tool-slot="${n}" aria-label="${n.replace(/_/g, ' ')}">${toolSVG(n)}</button>`);
        tray.append(b); out[n] = b;
      }
      tray.classList.toggle('on', names.length > 0);
      return out;
    },
    /** Place a watch drawing in the work area and return its wrapper. */
    watch(spec, opts, cls = '') {
      const w = h(`<div class="watch-holder ${cls}">${watchSVG(spec, opts)}</div>`);
      work.replaceChildren(w);
      return w;
    },
    redraw(holder, spec, opts) { holder.innerHTML = watchSVG(spec, opts); return holder.querySelector('svg'); },
  };
  return api;
}

export async function envelopeStep(bench, job) {
  bench.clear(); bench.prompt('Break the seal');
  const env = h(`<div class="envelope-holder">${envelopeSVG(job)}</div>`);
  bench.work.append(env);
  await tapOnce(env);
  feel('envelope_open'); playSfx('Paper_envelope_open');
  env.classList.add('opened');
  await sleep(520);
}

export async function letterStep(bench, job, number) {
  bench.clear(); bench.prompt('');
  const stack = h(`<div class="letter-stack">${letterHTML(job)}<div class="ticket-holder">${ticketSVG(job, number)}</div></div>`);
  bench.work.append(stack);
  const d = diamond(bench.el, { label: 'Set the letter aside', x: '50%', y: 'calc(100% - 64px - env(safe-area-inset-bottom))', cls: 'low' });
  await Promise.race([tapOnce(d), tapOnce(stack.querySelector('.letter'))]);
  feel('snap_guide'); d.remove();
  stack.classList.add('aside');
  await sleep(380);
}

export async function inspectStep(bench, job) {
  bench.clear(); bench.prompt('Turn it over. Take a closer look.');
  const holder = bench.watch(job.watch);
  const t = bench.tools(['loupe']);
  let back = false, zoomed = false, startX = null;
  holder.addEventListener('pointerdown', e => { startX = e.clientX; holder.setPointerCapture?.(e.pointerId); });
  holder.addEventListener('pointermove', e => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    holder.style.transform = `perspective(900px) rotateY(${Math.max(-80, Math.min(80, dx * 0.6))}deg) ${zoomed ? 'scale(1.8)' : ''}`;
  });
  const settle = e => {
    if (startX === null) return;
    const dx = e.clientX - startX; startX = null;
    holder.style.transform = zoomed ? 'scale(1.8)' : '';
    if (Math.abs(dx) > 70) { back = !back; bench.redraw(holder, job.watch, { view: back ? 'back' : 'front' }); feel('snap_guide'); }
  };
  holder.addEventListener('pointerup', settle); holder.addEventListener('pointercancel', settle);
  t.loupe.addEventListener('click', () => {
    zoomed = !zoomed; feel('tool_pickup'); playSfx('Tool_pickup');
    holder.style.transform = zoomed ? 'scale(1.8)' : '';
    t.loupe.classList.toggle('active', zoomed);
  });
  const d = diamond(bench.el, { label: 'Begin the repair', x: '50%', y: 'calc(100% - 150px - env(safe-area-inset-bottom))', cls: 'low' });
  await tapOnce(d);
  d.remove(); holder.style.transform = '';
}

export async function testStep(bench, job) {
  bench.clear();
  const smart = job.watch.type.startsWith('smart');
  bench.prompt(smart ? 'The screen wakes. All is well.' : 'Listen. It’s running.');
  const holder = bench.watch(job.watch);
  await sleep(250);
  holder.classList.add('running');
  feel('seconds_start'); playSfx('Timegrapher_ticks');
  const d = diamond(bench.el, { label: 'It’s ready', x: '50%', y: 'calc(100% - 64px - env(safe-area-inset-bottom))', cls: 'low' });
  await tapOnce(d); d.remove();
}

const STAMP_SVG = `<svg viewBox="0 0 90 110" width="90" height="110"><defs><linearGradient id="sw" x1="0" x2="1"><stop offset="0" stop-color="#3b2216"/><stop offset=".5" stop-color="#7a4a2c"/><stop offset="1" stop-color="#3b2216"/></linearGradient><linearGradient id="sb" x1="0" x2="1"><stop offset="0" stop-color="#8a6a24"/><stop offset=".5" stop-color="#E8C773"/><stop offset="1" stop-color="#8a6a24"/></linearGradient></defs><ellipse cx="45" cy="18" rx="18" ry="16" fill="url(#sw)"/><rect x="38" y="30" width="14" height="40" fill="url(#sw)"/><rect x="18" y="70" width="54" height="16" rx="3" fill="url(#sb)"/><rect x="20" y="86" width="50" height="10" fill="#5B1F28"/></svg>`;

export async function stampStep(bench, job, number) {
  bench.clear(); bench.prompt('Stamp the ticket');
  const tk = h(`<div class="ticket-holder center">${ticketSVG(job, number)}</div>`);
  const stamp = h(`<button class="stamp" aria-label="Stamp">${STAMP_SVG}</button>`);
  bench.work.append(tk, stamp);
  await tapOnce(stamp);
  stamp.classList.add('down'); await sleep(260);
  feel('stamp'); playSfx('Case_press');
  tk.querySelector('.stamp-mark').setAttribute('opacity', '1');
  await sleep(320); stamp.classList.remove('down'); await sleep(500);
}

const BOX_SVG = `<svg viewBox="0 0 240 200" width="240" height="200"><defs><linearGradient id="bx" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b2430"/><stop offset="1" stop-color="#3e1219"/></linearGradient></defs><rect x="10" y="60" width="220" height="130" rx="10" fill="url(#bx)"/><rect x="24" y="72" width="192" height="104" rx="8" fill="#E6DCC3"/><ellipse cx="120" cy="124" rx="52" ry="30" fill="#d9ccb0"/><rect x="10" y="60" width="220" height="10" fill="#000" opacity=".2"/><g class="lid"><rect x="6" y="6" width="228" height="58" rx="10" fill="url(#bx)"/><text x="120" y="42" text-anchor="middle" font-family="'Iowan Old Style', Georgia, serif" font-size="14" fill="#E8C773" letter-spacing="1">L’Atelier du Temps</text></g></svg>`;

export async function packageStep(bench, job) {
  bench.clear(); bench.prompt('Lay it in its box');
  const box = h(`<div class="box-holder">${BOX_SVG}</div>`);
  const holder = h(`<div class="watch-holder small">${watchSVG(job.watch)}</div>`);
  bench.work.append(holder, box);
  await tapOnce(holder);
  feel('tool_pickup');
  holder.classList.add('into-box'); await sleep(600);
  box.classList.add('closed'); await sleep(350);
  feel('clasp_close'); playSfx('Clasp_close');
  await sleep(500);
}

export async function paymentStep(bench, job, number) {
  bench.clear(); bench.prompt('');
  const r = h(`<div class="receipt-holder">${receiptHTML(job, number)}</div>`);
  bench.work.append(r);
  await sleep(300);
  feel('repair_complete'); playSfx('Completion_chime');
  const d = diamond(bench.el, { label: 'A note came back', x: '50%', y: 'calc(100% - 64px - env(safe-area-inset-bottom))', cls: 'low' });
  await tapOnce(d); d.remove();
  r.replaceChildren(h(noteHTML(job)));
  feel('envelope_open'); playSfx('Paper_envelope_open');
  const d2 = diamond(bench.el, { label: 'Keep it in the journal', x: '50%', y: 'calc(100% - 64px - env(safe-area-inset-bottom))', cls: 'low' });
  await tapOnce(d2); d2.remove();
  r.classList.add('aside'); await sleep(380);
}
