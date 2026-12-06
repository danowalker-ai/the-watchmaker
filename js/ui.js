// Small DOM helpers shared by scenes and repairs.
export function h(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

export const sleep = ms => new Promise(r => setTimeout(r, ms));

/** Resolve on the first tap (pointerup without much movement) on el. */
export function tapOnce(el) {
  return new Promise(resolve => {
    let start = null;
    const down = e => { start = { x: e.clientX, y: e.clientY }; };
    const up = e => {
      if (!start || Math.hypot(e.clientX - start.x, e.clientY - start.y) > 14) { start = null; return; }
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointerup', up);
      resolve(e);
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
  });
}

/** A soft gold diamond marker with an optional contextual label, placed inside parent. */
export function diamond(parent, { label = '', x = '50%', y = '50%', cls = '' } = {}) {
  const d = h(`<button class="diamond ${cls}" style="left:${x};top:${y}" aria-label="${label}"><i></i>${label ? `<span>${label}</span>` : ''}</button>`);
  parent.append(d);
  return d;
}

export function center(el) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

/** Screen position of an SVG point (viewBox units) inside an <svg>. */
export function svgPoint(svg, x, y) {
  const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
  const s = Math.min(r.width / vb.width, r.height / vb.height);
  const ox = r.left + (r.width - vb.width * s) / 2, oy = r.top + (r.height - vb.height * s) / 2;
  return { x: ox + x * s, y: oy + y * s };
}

export function reducedMotion() {
  return document.documentElement.classList.contains('reduce-motion');
}
