// Haptics tuning for Daniel: play each moment, adjust strength and sharpness by feel, copy the result to Claude.
import { h, tapOnce } from '../ui.js';
import { feel, feelStart, feelStop, setTuning, exportTuning, patternNames } from '../haptics.js';
import { PATTERNS } from '../haptic-patterns.js';
import { updateTuning } from '../settings-model.js';

export function openTuning(root, store) {
  const tuning = store.get().tuning;
  const rows = patternNames().map(n => {
    const t = tuning[n] || {};
    return `<div class="tune" data-name="${n}"><div class="tune-head"><span>${n.replace(/_/g, ' ')}</span><button class="play">Play</button></div>
      <label>Strength <input type="range" data-k="intensityScale" min="0" max="2" step="0.05" value="${t.intensityScale ?? 1}"></label>
      <label>Sharpness <input type="range" data-k="sharpnessShift" min="-0.5" max="0.5" step="0.05" value="${t.sharpnessShift ?? 0}"></label></div>`;
  }).join('');
  const el = h(`<div class="book-overlay tuning-overlay"><article class="book tuning">
    <h3>Haptics tuning</h3><p class="tag">Changes apply immediately</p>${rows}
    <button class="book-link copy">Copy tuning for Claude</button><textarea class="copy-out" readonly hidden></textarea>
    <button class="book-close">Done</button></article></div>`);
  root.append(el);
  requestAnimationFrame(() => el.classList.add('on'));
  const play = n => {
    if (PATTERNS[n].loop) { const id = feelStart(n); setTimeout(() => feelStop(id), 900); } else feel(n);
  };
  el.querySelectorAll('.tune').forEach(row => {
    const n = row.dataset.name;
    row.querySelector('.play').addEventListener('click', () => play(n));
    row.querySelectorAll('input').forEach(inp => inp.addEventListener('change', () => {
      const vals = Object.fromEntries([...row.querySelectorAll('input')].map(i => [i.dataset.k, Number(i.value)]));
      const next = updateTuning(store.get(), n, vals);
      store.set(next);
      setTuning(n, next.tuning[n] || { intensityScale: 1, sharpnessShift: 0 });
      play(n);
    }));
  });
  el.querySelector('.copy').addEventListener('click', async () => {
    const text = exportTuning();
    try { await navigator.clipboard.writeText(text); el.querySelector('.copy').textContent = 'Copied — paste it to Claude'; }
    catch { const ta = el.querySelector('.copy-out'); ta.hidden = false; ta.value = text; ta.select(); }
  });
  return tapOnce(el.querySelector('.book-close')).then(() => { el.classList.remove('on'); setTimeout(() => el.remove(), 300); });
}
