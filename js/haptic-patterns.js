// Default haptic patterns, one per tactile moment in the design's Haptics map.
// Times and durations in seconds; intensity and sharpness 0..1 (Core Haptics units).
// `loop: true` marks continuous patterns that play until feelStop(). For those, the event's intensity is the
// ceiling. Curve points are 0..1 multipliers over time (Core Haptics intensity control).
// feelUpdate(id, i, s) sends Core Haptics dynamic parameters, i = 0..1 multiplier, s = -1..1 sharpness shift.
const t = (time, intensity, sharpness) => ({ type: 'transient', time, intensity, sharpness });
const c = (time, duration, intensity, sharpness) => ({ type: 'continuous', time, duration, intensity, sharpness });

export const PATTERNS = {
  tool_pickup:        { events: [t(0, 0.35, 0.55)] },
  press_begin:        { events: [t(0, 0.3, 0.3)] },
  press_build:        { loop: true, events: [c(0, 2, 0.85, 0.35)] },
  spring_bar_release: { events: [t(0, 1.0, 0.9)] },
  spring_bar_seat:    { events: [t(0, 0.6, 0.85)] },
  pin_release:        { events: [t(0, 0.55, 0.4), t(0.07, 0.2, 0.7), t(0.13, 0.15, 0.7)] },
  band_click:         { events: [t(0, 0.35, 0.6), t(0.06, 0.7, 0.75)] },
  clasp_close:        { events: [t(0, 0.75, 0.55)] },
  caseback_pry:       { loop: true, events: [c(0, 2, 0.8, 0.25)] },
  caseback_pop:       { events: [t(0, 0.9, 0.15)] },
  battery_seat:       { events: [t(0, 0.4, 0.2)] },
  gasket_slide:       { loop: true, events: [c(0, 2, 0.3, 0.1)] },
  caseback_close:     { events: [c(0, 0.18, 0.8, 0.2), t(0.2, 0.95, 0.25)],
                        curves: [{ param: 'intensity', time: 0, points: [[0, 0.2], [0.18, 0.8], [0.19, 1.0]] }] },
  bubble_pop:         { events: [t(0, 0.25, 0.9)] },
  screen_wipe:        { loop: true, events: [c(0, 2, 0.3, 0.35)] },
  snap_guide:         { events: [t(0, 0.18, 0.5)] },
  seconds_start:      { events: [t(0, 0.4, 0.3), t(0.18, 0.3, 0.3), t(1.0, 0.12, 0.6), t(2.0, 0.12, 0.6), t(3.0, 0.12, 0.6)] },
  stamp:              { events: [t(0, 0.9, 0.1)] },
  envelope_open:      { events: [c(0, 0.25, 0.2, 0.6)] },
  repair_complete:    { events: [c(0, 1.2, 0.45, 0.15)],
                        curves: [{ param: 'intensity', time: 0, points: [[0, 0.0], [0.4, 1.0], [1.2, 0.0]] }] },
};
