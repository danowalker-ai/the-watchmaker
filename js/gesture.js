// Forgiving touch gestures. Every gesture cancels cleanly (back to where it started) if a
// second finger lands, the system cancels the touch, or the app goes to the background.

export function snapTo(point, targets, radius = 36) {
  let best = null, bestD = Infinity;
  for (const t of targets) {
    const d = Math.hypot(point.x - t.x, point.y - t.y);
    if (d <= (t.radius ?? radius) && d < bestD) { best = t; bestD = d; }
  }
  return best;
}

export function progressAlong(start, end, point) {
  const vx = end.x - start.x, vy = end.y - start.y, len2 = vx * vx + vy * vy;
  if (!len2) return 0;
  const p = ((point.x - start.x) * vx + (point.y - start.y) * vy) / len2;
  return Math.max(0, Math.min(1, p));
}

function guard(el, doc, { begin, move, end, cancel }) {
  let active = null; // pointerId
  const stop = () => { const id = active; active = null; try { el.releasePointerCapture?.(id); } catch {} };
  const onDown = e => {
    if (active !== null) return;
    active = e.pointerId; e.preventDefault?.();
    try { el.setPointerCapture?.(e.pointerId); } catch {}
    begin(e);
  };
  const onMove = e => { if (e.pointerId === active) move(e); };
  const onUp = e => { if (e.pointerId === active) { stop(); end(e); } };
  const onCancel = e => { if (active !== null && (!e || e.pointerId === undefined || e.pointerId === active)) { stop(); cancel(); } };
  const onOtherDown = e => { if (active !== null && e.pointerId !== active) { stop(); cancel(); } };
  const onHide = () => { if (active !== null && (doc.hidden || doc.visibilityState === 'hidden')) { stop(); cancel(); } };
  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onCancel);
  doc?.addEventListener('pointerdown', onOtherDown, true);
  doc?.addEventListener('visibilitychange', onHide);
  return {
    get active() { return active !== null; },
    dispose() {
      el.removeEventListener('pointerdown', onDown); el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp); el.removeEventListener('pointercancel', onCancel);
      doc?.removeEventListener('pointerdown', onOtherDown, true); doc?.removeEventListener('visibilitychange', onHide);
    },
  };
}

/**
 * Press-and-push: progress 0..1 grows as the finger travels along `vector` (px, screen space).
 * onStart(), onProgress(p), onComplete(), onCancel().
 */
export function makePress(el, { vector = { x: 0, y: -80 }, holdMs = 0, onStart, onProgress, onComplete, onCancel, doc = globalThis.document } = {}) {
  // Progress comes from pushing along `vector`, or (when holdMs is set) from simply holding still.
  let start = null, done = false, t0 = 0, timer = null, distP = 0;
  const stopTimer = () => { if (timer) { clearInterval(timer); timer = null; } };
  const report = () => {
    if (done) return;
    const p = Math.max(distP, holdMs ? Math.min(1, (Date.now() - t0) / holdMs) : 0);
    onProgress?.(p);
    if (p >= 1) { done = true; stopTimer(); onComplete?.(); }
  };
  return guard(el, doc, {
    begin(e) {
      start = { x: e.clientX, y: e.clientY }; done = false; distP = 0; t0 = Date.now(); onStart?.();
      if (holdMs) timer = setInterval(report, 16);
    },
    move(e) {
      distP = progressAlong(start, { x: start.x + vector.x, y: start.y + vector.y }, { x: e.clientX, y: e.clientY });
      report();
    },
    end() { stopTimer(); if (!done) onCancel?.(); },
    cancel() { stopTimer(); if (!done) onCancel?.(); },
  });
}

/**
 * Drag a piece toward targets [{id, x, y, radius?}] given in screen px (read fresh each move).
 * onSnap(target) fires on entering a target; onDrop(target|null) on release. A miss slides home.
 */
export function makeDrag(el, { targets = () => [], radius = 36, onStart, onMove, onSnap, onDrop, onCancel, doc = globalThis.document } = {}) {
  let start = null, origin = null, over = null;
  const home = () => { el.style.transition = 'transform 220ms ease-out'; el.style.transform = ''; };
  return guard(el, doc, {
    begin(e) {
      start = { x: e.clientX, y: e.clientY };
      const r = el.getBoundingClientRect?.();
      origin = r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: start.x, y: start.y };
      over = null; el.style.transition = 'none'; onStart?.();
    },
    move(e) {
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      el.style.transform = `translate(${dx}px, ${dy}px)`;
      const pt = { x: origin.x + dx, y: origin.y + dy };
      onMove?.(pt);
      const t = snapTo(pt, targets(), radius);
      if (t && t !== over) onSnap?.(t);
      over = t;
    },
    end(e) {
      const pt = { x: origin.x + e.clientX - start.x, y: origin.y + e.clientY - start.y };
      const t = snapTo(pt, targets(), radius);
      if (!t) home();
      onDrop?.(t);
    },
    cancel() { home(); onCancel?.(); },
  });
}
