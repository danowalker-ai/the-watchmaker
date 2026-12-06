// iPhone only lets sound start inside a "user activation": a finger lifting (touchend / pointerup),
// a click or a key. A finger touching down does not count, so we wait for the lift.
const EVENTS = ['touchend', 'pointerup', 'click', 'keydown'];

export function onFirstActivation(target, fn) {
  let done = false;
  const handler = () => {
    if (done) return;
    done = true;
    EVENTS.forEach(e => target.removeEventListener(e, handler, true));
    fn();
  };
  EVENTS.forEach(e => target.addEventListener(e, handler, true));
}
