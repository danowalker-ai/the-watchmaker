// The workshop clock keeps real time: it chimes softly on the hour and half hour.
export function msToNextChime(now = new Date()) {
  const next = new Date(now);
  next.setSeconds(0, 0);
  next.setMinutes(now.getMinutes() < 30 ? 30 : 60);
  return next - now;
}

/** Start chiming with play(); returns a stop function. */
export function startChimes(play, now = () => new Date()) {
  let t = null;
  const arm = () => { t = setTimeout(() => { if (!document.hidden) play(); arm(); }, msToNextChime(now())); };
  arm();
  return () => clearTimeout(t);
}
