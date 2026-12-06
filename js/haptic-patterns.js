// Default haptic patterns, one per tactile moment in the design's Haptics map.
// Times and durations in seconds; intensity and sharpness 0..1 (Core Haptics units).
// `loop: true` marks continuous patterns that play until feelStop(). For those, the event's intensity is the
// ceiling. Curve points are 0..1 multipliers over time (Core Haptics intensity control).
// feelUpdate(id, i, s) sends Core Haptics dynamic parameters, i = 0..1 multiplier, s = -1..1 sharpness shift.
const t = (time, intensity, sharpness) => ({ type: 'transient', time, intensity, sharpness });
const c = (time, duration, intensity, sharpness) => ({ type: 'continuous', time, duration, intensity, sharpness });

export const PATTERNS = {
  tool_pickup:        { events: [t(0, 0.65, 0.6)] },
  press_begin:        { events: [t(0, 0.6, 0.35)] },
  press_build:        { loop: true, events: [c(0, 2, 1.0, 0.4)] },
  spring_bar_release: { events: [t(0, 1.0, 0.9)] },
  spring_bar_seat:    { events: [t(0, 0.9, 0.85)] },
  pin_release:        { events: [t(0, 0.9, 0.45), t(0.07, 0.5, 0.75), t(0.13, 0.4, 0.75)] },
  band_click:         { events: [t(0, 0.65, 0.65), t(0.06, 1.0, 0.8)] },
  clasp_close:        { events: [t(0, 1.0, 0.55)] },
  caseback_pry:       { loop: true, events: [c(0, 2, 1.0, 0.3)] },
  caseback_pop:       { events: [t(0, 1.0, 0.2)] },
  battery_seat:       { events: [t(0, 0.75, 0.3)] },
  gasket_slide:       { loop: true, events: [c(0, 2, 0.65, 0.15)] },
  caseback_close:     { events: [c(0, 0.18, 1.0, 0.25), t(0.2, 1.0, 0.3)],
                        curves: [{ param: 'intensity', time: 0, points: [[0, 0.3], [0.18, 0.9], [0.19, 1.0]] }] },
  bubble_pop:         { events: [t(0, 0.6, 0.9)] },
  screen_wipe:        { loop: true, events: [c(0, 2, 0.65, 0.4)] },
  snap_guide:         { events: [t(0, 0.5, 0.6)] },
  seconds_start:      { events: [t(0, 0.8, 0.35), t(0.18, 0.65, 0.35), t(1.0, 0.4, 0.65), t(2.0, 0.4, 0.65), t(3.0, 0.4, 0.65)] },
  stamp:              { events: [t(0, 1.0, 0.15)] },
  envelope_open:      { events: [c(0, 0.25, 0.6, 0.6)] },
  repair_complete:    { events: [c(0, 1.2, 0.85, 0.2)],
                        curves: [{ param: 'intensity', time: 0, points: [[0, 0.0], [0.4, 1.0], [1.2, 0.0]] }] },
};
