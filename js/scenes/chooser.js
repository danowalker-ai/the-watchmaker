// First launch: choose one of four apprenticeships, then read the master's welcome.
import { h, tapOnce, sleep } from '../ui.js';
import { feel } from '../haptics.js';
import { playSfx } from '../audio.js';
import { DESKS } from '../desks.js';
import { esc } from '../art/paper.js';

export async function chooseDesk(root) {
  const el = h(`<section class="chooser">
    <header><p class="eyebrow">The Watchmaker</p><h2>Choose your apprenticeship</h2></header>
    <div class="carousel">${DESKS.map((d, i) => `<figure class="desk-card${i === 0 ? ' on' : ''}" data-desk="${d.id}">
      <img src="${d.img}" alt="${esc(d.name)}" draggable="false"><figcaption><h3>${esc(d.name)}</h3><p class="place">${esc(d.place)}</p><p>${esc(d.blurb)}</p></figcaption></figure>`).join('')}</div>
    <nav><button class="arrow prev" aria-label="Previous desk">‹</button><span class="dots">${DESKS.map((d, i) => `<i class="${i === 0 ? 'on' : ''}"></i>`).join('')}</span><button class="arrow next" aria-label="Next desk">›</button></nav>
    <button class="begin diamond-btn"><i></i><span>Begin here</span></button>
  </section>`);
  root.append(el);
  let i = 0;
  const cards = [...el.querySelectorAll('.desk-card')], dots = [...el.querySelectorAll('.dots i')];
  const show = n => {
    i = (n + DESKS.length) % DESKS.length;
    cards.forEach((c, k) => { c.classList.toggle('on', k === i); c.classList.toggle('left', k < i); });
    dots.forEach((d, k) => d.classList.toggle('on', k === i));
    feel('snap_guide');
  };
  el.querySelector('.prev').addEventListener('click', () => show(i - 1));
  el.querySelector('.next').addEventListener('click', () => show(i + 1));
  let sx = null;
  const car = el.querySelector('.carousel');
  car.addEventListener('pointerdown', e => { sx = e.clientX; });
  car.addEventListener('pointerup', e => { if (sx !== null && Math.abs(e.clientX - sx) > 40) show(i + (e.clientX < sx ? 1 : -1)); sx = null; });
  await tapOnce(el.querySelector('.begin'));
  feel('stamp'); playSfx('Clasp_close');
  const desk = DESKS[i];
  el.classList.add('chosen');
  await sleep(450);
  el.remove();
  return desk;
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
