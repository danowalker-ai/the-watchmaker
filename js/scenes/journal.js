// Overlay books: the journal of finished stories and the research book.
import { h, tapOnce } from '../ui.js';
import { feel } from '../haptics.js';
import { playSfx } from '../audio.js';
import { JOBS } from '../jobs.js';
import { esc } from '../art/paper.js';

async function openBook(root, inner) {
  const book = h(`<div class="book-overlay"><article class="book">${inner}<button class="book-close" aria-label="Close">Close</button></article></div>`);
  root.append(book);
  feel('envelope_open'); playSfx('Paper_envelope_open');
  requestAnimationFrame(() => book.classList.add('on'));
  await Promise.race([tapOnce(book.querySelector('.book-close')), new Promise(r => book.addEventListener('click', e => { if (e.target === book) r(); }))]);
  book.classList.remove('on');
  setTimeout(() => book.remove(), 300);
}

export function openJournal(root, state) {
  const entries = state.journal.map(id => JOBS.find(j => j.id === id)).filter(Boolean);
  const body = entries.length
    ? entries.map(j => `<section class="entry"><h4>${esc(j.customer)}</h4><p class="what">${esc(j.watch.maker)} ${esc(j.watch.model)} · ${esc(j.ticket.work)}</p><p>${esc(j.thanks)}</p></section>`).join('')
    : `<p class="empty">The journal is empty. Each finished repair leaves a story here.</p>`;
  return openBook(root, `<h3>Journal</h3>${body}`);
}

export function openResearch(root, job) {
  const tag = job.research.kind === 'history' ? 'History' : 'Workshop lore';
  return openBook(root, `<h3>${esc(job.research.title)}</h3><p class="tag">${tag}</p><p>${esc(job.research.body)}</p>`);
}
