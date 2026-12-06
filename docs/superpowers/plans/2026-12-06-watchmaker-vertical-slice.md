# The Watchmaker — Vertical Slice Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A polished, playable Stage I bench slice of The Watchmaker (five customers, repairs R01–R05) running on Daniel's iPhone inside a native shell with custom Core Haptics.

**Architecture:** A dependency-free web game (HTML/CSS/ES modules, SVG + canvas) hosted on GitHub Pages. A minimal SwiftUI app shows it in a full-screen WKWebView and turns named haptic moments, sent over a `WKScriptMessageHandler`, into Core Haptics patterns. Pattern values live in JS data and are pushed to native at launch, so tuning never needs a rebuild.

**Tech Stack:** Vanilla JS (ES2022 modules), SVG, Web Audio API, localStorage; Node 22 `node:test` for logic tests; Playwright (Chromium, iPhone 13 viewport emulation) for screenshot checks; Swift 6 / SwiftUI / WebKit / CoreHaptics in Xcode 27.2; ffmpeg for audio conversion.

**Spec:** "The Watchmaker — Vertical Slice Design" (Claude doc, https://claude.ai/artifact/XWm5m2bNA7CgPyGE22tTTb) plus `pack/MASTER_BRIEF.md` and `pack/AUDIO_README.md` from the L'Atelier du Temps Development Pack. The design wins where they differ.

## Global Constraints

- iPhone portrait only; iPhone 8 or newer; layout respects `env(safe-area-inset-*)`.
- No outside JS/CSS libraries, no package installs, no web fonts fetched at runtime.
- No timers, failure states, angry customers, losses, harsh buzzers; no error haptic pattern exists.
- No persistent HUD, currency bar, nav bar or ornate screen frame; interaction is tapping physical objects.
- Touch targets ≥ 44 pt; forgiving snapping on every drag.
- All brands fictional; no real logos or product photos.
- Game code calls haptics only through `feel()` / `feelStart()` / `feelUpdate()` / `feelStop()`.
- Palette (from brief): slate #0F1E26, petrol #1F3B3A, viridian #2E5D54, ivory #E6DCC3, brass #B58E47, burgundy #5B1F28, gold #E8C773, copper #C17A4A, enamel blue #5BA4C6, celadon #A7D2C4, red #A4483A.
- Audio bus starting levels: music −18 dB, ambience −24 dB, effects −12 dB; music ducks during delicate repair steps.
- Save after every loop step and every repair sub-step.
- In-game shop name: L'Atelier du Temps. Game title: The Watchmaker.

## Review Focus

1. App backgrounded or a second finger lands mid-press: any continuous haptic must stop, and the gesture must cancel cleanly back to its start state. (Tests in Task 2 and Task 6.)
2. iOS blocks audio until the first touch: the first tap anywhere must unlock audio without that tap being lost. (Test in Task 5.)
3. Save data missing, corrupt or from an older version: the game starts at the bench with a fresh state instead of breaking. (Test in Task 1.)
4. Shell launched offline or the Pages URL failing: the bundled copy loads instead. (Manual check in Task 3.)
5. Smallest supported screen (iPhone SE, 375×667): no control is off-screen or under 44 pt. (Screenshot check in Task 15.)

---

## File Structure

```
watchmaker/
  index.html                 boot page, viewport + safe-area meta
  css/game.css               layout, palette variables, paper and type styles
  js/main.js                 boot: load save, unlock audio, mount the diorama
  js/save.js                 versioned save/load over localStorage
  js/haptics.js              feel API + native bridge + tuning overrides
  js/haptic-patterns.js      default pattern table (data only)
  js/audio.js                buses, loops, one-shots, ducking, unlock
  js/gesture.js              press/drag/hold helpers with snapping and cancel
  js/loop.js                 job loop state machine
  js/jobs.js                 five customers: letters, tickets, watches, pay
  js/repair-engine.js        runs a repair as ordered sub-steps with saves
  js/repairs/r01-band.js … r05-battery.js   one module per repair
  js/art/watch.js            SVG builders for fictional watches by type/state
  js/art/tools.js            SVG builders for tools
  js/art/paper.js            envelope, ticket, letter, receipt, note
  js/scenes/diorama.js       cutaway, camera glide to bench
  js/scenes/bench.js         bench, tool tray, inspect/rotate/loupe
  js/scenes/journal.js       finished stories
  js/scenes/settings.js      volumes, haptics, reduced motion
  js/scenes/tuning.js        hidden haptics tuning + export
  assets/img/bench.jpg       from concept art (warm golden-hour cutaway)
  assets/audio/*.m4a         converted from pack WAVs
  tests/*.test.js            node:test logic tests
  tests/shots.py             Playwright screenshot pass
shell/TheWatchmaker/
  TheWatchmakerApp.swift     app entry
  GameView.swift             WKWebView, URL + bundled fallback, message handler
  Haptics.swift              Core Haptics engine and pattern player
  Bundle/                    copy of the web build for offline fallback
```

## Shared interfaces (referenced by tasks)

Haptic pattern JSON (identical in JS and Swift):

```json
{ "events": [ { "type": "transient", "time": 0, "intensity": 0.4, "sharpness": 0.5 },
              { "type": "continuous", "time": 0.05, "duration": 0.3, "intensity": 0.2, "sharpness": 0.2 } ],
  "curves": [ { "param": "intensity", "time": 0.05, "points": [[0, 0.2], [0.3, 0.8]] } ] }
```

Bridge messages to `window.webkit.messageHandlers.haptics.postMessage(msg)`:
`{op:"configure", patterns:{name: Pattern}}` · `{op:"play", name}` · `{op:"start", name, id}` · `{op:"update", id, intensity, sharpness}` · `{op:"stop", id}` · `{op:"stopAll"}`

---

### Task 1: Project scaffold and save module

**Files:** Create `index.html`, `css/game.css`, `js/main.js`, `js/save.js`, `tests/save.test.js`, `package.json` (only `{"type":"module","scripts":{"test":"node --test tests/"}}`).

**Interfaces:**
- Produces: `loadSave(storage = localStorage): State`, `writeSave(state: State, storage = localStorage): void`, `freshState(): State`, `SAVE_VERSION = 1`. `State = {version, jobIndex, loopStep, repairStep, tally, journal: string[], settings: {music, ambience, effects, haptics, hapticStrength, reducedMotion}, tuning: {}}`.

- [ ] **Step 1: Write failing tests** `tests/save.test.js` with a fake storage object: `loadSave` on empty storage returns `freshState()`; on `"{not json"` returns `freshState()`; on `{"version":0,...}` returns `freshState()`; round-trip `writeSave` then `loadSave` returns a deep-equal state; `freshState().settings` equals `{music:1, ambience:1, effects:1, haptics:true, hapticStrength:1, reducedMotion:false}`.
- [ ] **Step 2: Run `npm test`** — Expected: FAIL, module not found.
- [ ] **Step 3: Implement `js/save.js`** under key `"watchmaker.save"`; any parse error or version mismatch returns `freshState()`.
- [ ] **Step 4: Scaffold `index.html`/`css/game.css`/`js/main.js`**: portrait viewport with `viewport-fit=cover`, palette as CSS variables, `main.js` loads the save and shows a placeholder "The Watchmaker" title.
- [ ] **Step 5: Run `npm test`** — Expected: PASS.
- [ ] **Step 6: Commit** `feat: scaffold and versioned save`.

### Task 2: Haptics API and default patterns

**Files:** Create `js/haptics.js`, `js/haptic-patterns.js`, `tests/haptics.test.js`.

**Interfaces:**
- Consumes: `State.settings.haptics`, `State.settings.hapticStrength`, `State.tuning` (Task 1).
- Produces: `initHaptics(settings, tuning, bridge = window.webkit?.messageHandlers?.haptics)`, `feel(name)`, `feelStart(name): id`, `feelUpdate(id, intensity, sharpness)`, `feelStop(id)`, `feelStopAll()`, `setTuning(name, {intensityScale, sharpnessShift})`, `exportTuning(): string`, `patternNames(): string[]`, `PATTERNS` (default table).

- [ ] **Step 1: Write failing tests** with a fake bridge that records messages: `initHaptics` sends exactly one `configure` containing every name in `PATTERNS`; `feel('tool_pickup')` sends `{op:'play', name:'tool_pickup'}`; with `settings.haptics=false` nothing is sent after configure; `feel('unknown')` sends nothing and does not throw; `hapticStrength=0.5` halves every intensity in the configured patterns; `feelStart` returns distinct ids and `feelStopAll()` sends `stopAll`; a `visibilitychange` to hidden sends `stopAll`; `PATTERNS` contains no key matching `/error|fail|wrong/`; with no bridge every call is a no-op.
- [ ] **Step 2: Run** `node --test tests/haptics.test.js` — Expected: FAIL.
- [ ] **Step 3: Write `js/haptic-patterns.js`** with one entry per row of the design's Haptics map, keys: `tool_pickup, press_begin, press_build (continuous, driven by feelUpdate), spring_bar_release, spring_bar_seat, pin_release, band_click, clasp_close, caseback_pry (continuous), caseback_pop, battery_seat, gasket_slide (continuous), caseback_close, bubble_pop, screen_wipe (continuous), snap_guide, seconds_start, stamp, envelope_open, repair_complete`. Values follow the design table's descriptions (e.g. `spring_bar_release`: one transient intensity 1.0 sharpness 0.9; `caseback_pop`: transient intensity 0.9 sharpness 0.15).
- [ ] **Step 4: Implement `js/haptics.js`**; tuning is applied to a copy of `PATTERNS` before `configure` and re-sent on `setTuning`.
- [ ] **Step 5: Run tests** — Expected: PASS.
- [ ] **Step 6: Commit** `feat: haptics API and pattern table`.

### Task 3: Native iPhone shell (Daniel runs this one in Xcode)

**Files:** Create `shell/TheWatchmaker/TheWatchmakerApp.swift`, `GameView.swift`, `Haptics.swift`, `shell/README.md` (Daniel's setup steps), `haptics-test.html` (buttons for every pattern, plus a press-and-drag pad calling `feelStart/feelUpdate/feelStop`).

**Interfaces:**
- Consumes: bridge message contract above; `GAME_URL` constant = the Pages URL from Task 4.
- Produces: an installed app on Daniel's iPhone that loads `GAME_URL`, or `Bundle/index.html` when offline or on load failure.

- [ ] **Step 1: Write `Haptics.swift`**: `final class Haptics` owning a `CHHapticEngine`; `configure([String: Pattern])`, `play(name)`, `start(name,id)` using `CHHapticAdvancedPatternPlayer` with `loopEnabled` for continuous patterns, `update(id,intensity,sharpness)` via `sendParameters` with `.hapticIntensityControl` / `.hapticSharpnessControl`, `stop(id)`, `stopAll()`. Restart the engine in `resetHandler` and `stoppedHandler`; call `stopAll()` on `UIApplication.willResignActiveNotification`. Silently do nothing when `CHHapticEngine.capabilitiesForHardware().supportsHaptics` is false.
- [ ] **Step 2: Write `GameView.swift`**: `UIViewRepresentable` WKWebView, `allowsInlineMediaPlayback = true`, `mediaTypesRequiringUserActionForPlayback = []`, scroll and zoom disabled, background slate #0F1E26, registers message handler `"haptics"` decoding the contract with `JSONSerialization`. Loads `GAME_URL` with a 6-second timeout; on `didFailProvisionalNavigation` or `didFail` loads `Bundle/index.html` via `loadFileURL(_:allowingReadAccessTo:)`.
- [ ] **Step 3: Write `shell/README.md`**: create the Xcode project (iOS App, SwiftUI, name TheWatchmaker, Personal Team), replace the template files with these three, add the `Bundle` folder as a folder reference, set orientation to portrait only, run on the iPhone; plus the 7-day re-run note.
- [ ] **Step 4: Daniel installs** — where the Claude desktop app bridge is connected, write the files straight into his project folder; otherwise send them.
- [ ] **Step 5: Verify on device** with `GAME_URL` pointing to `haptics-test.html`: every button produces a distinct feel; the drag pad's intensity follows the finger; locking the phone mid-drag stops the haptic; airplane mode at launch shows the bundled copy. Daniel confirms.
- [ ] **Step 6: Commit** `feat: native shell with Core Haptics bridge`.

### Task 4: GitHub Pages hosting

**Files:** Create `.nojekyll`, `scripts/build.sh` (copies `index.html css js assets` into `dist/` and into `shell/TheWatchmaker/Bundle/`).

- [ ] **Step 1: Daniel connects GitHub** in claude.ai settings and creates a public repo `the-watchmaker` (Pages: deploy from `main`, root).
- [ ] **Step 2: Attach the repo** with push access, push `main`.
- [ ] **Step 3: Verify** `https://<user>.github.io/the-watchmaker/haptics-test.html` returns 200 via WebFetch, then set `GAME_URL` in `GameView.swift`.
- [ ] **Step 4: Commit** `chore: pages hosting and bundle build`.

### Task 5: Audio

**Files:** Create `js/audio.js`, `assets/audio/` (converted), `tests/audio.test.js`.

**Interfaces:**
- Produces: `initAudio(settings)`, `unlockAudio(): Promise<void>` (called from the first `pointerdown`), `playSfx(name)`, `playMusic(name)`, `playAmbience(name)`, `setBus(bus, level01)`, `duck(on: boolean)`.

- [ ] **Step 1: Convert** each pack WAV with `ffmpeg -i X.wav -c:a aac -b:a 128k assets/audio/X.m4a`; music and ambience at 160k. Expected: 22 files, total under 10 MB.
- [ ] **Step 2: Write failing tests** with a stub AudioContext: bus gains initialise to dB→linear of −18/−24/−12 times settings; `duck(true)` ramps music gain to 0.6× within 0.3 s and `duck(false)` restores it; calls before `unlockAudio` are queued, not dropped, and the first queued music starts after unlock; `playSfx('missing')` does not throw.
- [ ] **Step 3: Run tests** — Expected: FAIL. **Step 4: Implement.** **Step 5: Run tests** — Expected: PASS.
- [ ] **Step 6: Commit** `feat: audio buses, ducking and unlock`.

### Task 6: Gestures and snapping

**Files:** Create `js/gesture.js`, `tests/gesture.test.js`.

**Interfaces:**
- Produces: `snapTo(point, targets, radius = 36): target|null`; `progressAlong(start, end, point): 0..1`; `makePress(el, {onStart, onProgress(p), onComplete, onCancel, holdMs})`; `makeDrag(el, {targets, onMove, onSnap(target), onDrop(target|null), onCancel})`. Both use pointer events, capture the pointer, and cancel on `pointercancel`, a second pointer, or `visibilitychange`.

- [ ] **Step 1: Write failing tests** for the pure functions: `snapTo` returns the nearest target within radius and null beyond it; `progressAlong` clamps to 0..1 and projects onto the segment. For the handlers, feed synthetic pointer events: a second `pointerdown` calls `onCancel` once and never `onComplete`; `onDrop(null)` returns the element to its start position.
- [ ] **Step 2–4: Run (FAIL), implement, run (PASS).**
- [ ] **Step 5: Commit** `feat: forgiving gestures`.

### Task 7: Job loop and jobs data

**Files:** Create `js/loop.js`, `js/jobs.js`, `tests/loop.test.js`.

**Interfaces:**
- Consumes: `State` (Task 1).
- Produces: `LOOP_STEPS = ['envelope','letter','inspect','repair','test','stamp','package','payment','done']`; `nextStep(state): State` (pure); `currentJob(state): Job`; `JOBS: Job[]` where `Job = {id, customer, repair:'r01'..'r05', watch:{type, case, dial, strap, condition}, letter:string, ticket:{work, notes}, pay:number, thanks:string, research:{title, body, kind:'history'|'lore'}}`.

- [ ] **Step 1: Write failing tests**: stepping through all nine steps from a fresh state ends at `done` with `tally` increased by the job's `pay` and its id in `journal`; `nextStep` from `done` moves to the next job's `envelope`; after the fifth job the loop stays at a resting `done` and never throws; `repairStep` resets to 0 on each new job; every `JOBS` entry has a non-empty letter of at most 90 words and a `repair` matching an existing module id.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement `loop.js`.**
- [ ] **Step 4: Write `jobs.js`** with the five customers from the design (nurse/R01, teenager/R02, graduate/R03, grandfather's field watch/R04, wedding-day dress watch/R05). Letters are in the customer's voice; fictional houses only (e.g. "Maison Vérel, Genève, 1878"; "Hollister Field Co., 1962"). Research entries marked `history` or `lore`.
- [ ] **Step 5: Run** — PASS. **Step 6: Commit** `feat: job loop and five customers`.

### Task 8: Art builders

**Files:** Create `js/art/watch.js`, `js/art/tools.js`, `js/art/paper.js`, `tests/art.test.js`, copy `assets/img/bench.jpg` (from `a_highly_detailed_warm_golden_hour_miniature_cuta.png`, resized to 1290 px wide, JPEG q80).

**Interfaces:**
- Produces: `watchSVG(spec, state): SVGElement` where `state` is a map of part → `'installed'|'removed'|'open'`; every interactive part has `data-part` and an invisible hit area ≥ 44 pt. `toolSVG(name)` for `spring_bar_tool, pin_pusher, case_knife, case_press, tweezers, blower, cloth, loupe`. `envelopeSVG, ticketSVG, letterSVG, receiptSVG, noteSVG(job)`.

- [ ] **Step 1: Write failing tests** (run under node with a minimal DOM shim built from `xmlns` strings, no libraries): each watch type in `JOBS` renders; each part named in the repair modules exists as `data-part`; no rendered text contains a real brand from the list `Rolex, Omega, Seiko, Apple, Casio, Tissot, Cartier, Timex, Patek`.
- [ ] **Step 2–4: Run (FAIL), implement, run (PASS).** Visual style: palette colours, brass and ivory highlights, soft shadows; paper uses Art Nouveau borders in SVG with the system serif (`"Iowan Old Style", Georgia, serif`).
- [ ] **Step 5: Screenshot check** `python3 tests/shots.py art` renders a sheet of every builder at iPhone 13 size; review it.
- [ ] **Step 6: Commit** `feat: watch, tool and paper art`.

### Task 9: Diorama, bench and paper flow

**Files:** Create `js/scenes/diorama.js`, `js/scenes/bench.js`, `js/scenes/journal.js`, `js/repair-engine.js`, `tests/repair-engine.test.js`; modify `js/main.js`.

**Interfaces:**
- Consumes: `nextStep`, `currentJob` (Task 7); art builders (Task 8); `feel` (Task 2); `playSfx` (Task 5); `writeSave` (Task 1).
- Produces: `runRepair(module, job, ctx): Promise<void>`; repair module shape `{id, steps: Array<{id, prompt, mount(stage, ctx): Promise<void>}>}`; `ctx = {stage, job, feel, feelStart, feelUpdate, feelStop, playSfx, duck, makePress, makeDrag, watchSVG, toolSVG, save(): void}`.

- [ ] **Step 1: Write failing tests** for `runRepair` with a fake module of three steps: steps run in order; `state.repairStep` is saved after each; starting with `repairStep = 2` resumes at the third step.
- [ ] **Step 2–4: Run (FAIL), implement, run (PASS).**
- [ ] **Step 3b: Build the scenes**: diorama shows `bench.jpg` full-bleed with a soft gold diamond on the envelope hotspot; tapping glides the camera (CSS transform, 900 ms ease, instant when reduced motion) to the bench. Envelope: tap breaks the seal (`envelope_open`), the letter slides up and can be dismissed. Inspect: drag rotates the watch, the loupe tap zooms. Test, stamp (`stamp`), package and payment are each one touch, ending on the thank-you note, which is added to the journal; the camera returns to the diorama. No step can fail. A research book on the bench opens the current job's `research` page, labelled "History" or "Workshop lore" by `kind`; it is always optional.
- [ ] **Step 5: Screenshot check** of each loop step with a stub repair.
- [ ] **Step 6: Commit** `feat: bench loop scenes`.

### Tasks 10–14: Repairs R01–R05

One task per repair. Each creates `js/repairs/rNN-*.js` exporting the module shape from Task 9, plus `tests/rNN.test.js` asserting the step ids in order and that every step's `mount` resolves when its gesture completes on a stub stage. Sub-steps and haptic moments follow the design table:

| Task | Module | Steps (ids) | Haptic moments |
| --- | --- | --- | --- |
| 10 | `r01-band.js` | `release_old, remove_old, choose_band, attach_new, fit` | press_begin, press_build, band_click, snap_guide |
| 11 | `r02-protector.js` | `wipe, blow, align, lay, smooth` | screen_wipe, snap_guide, bubble_pop (one per bubble, 5 bubbles) |
| 12 | `r03-bracelet.js` | `find_links, push_pins, remove_links, rejoin, clasp, check_fit` | tool_pickup, press_build, pin_release, clasp_close |
| 13 | `r04-strap.js` | `pick_width, pick_style, release_bars, fit_strap, seat_bars` | tool_pickup, press_build, spring_bar_release, spring_bar_seat |
| 14 | `r05-battery.js` | `find_notch, pry, swap_battery, check_gasket, press_close, watch_start` | tool_pickup, caseback_pry, caseback_pop, battery_seat, gasket_slide, caseback_close, seconds_start |

Press-build steps call `feelStart('press_build')`, drive `feelUpdate` from gesture progress (intensity 0.15→0.8, sharpness 0.2→0.5), then `feelStop` immediately before the release moment. Delicate steps (`push_pins, release_bars, pry, gasket_slide`) call `duck(true)` then `duck(false)`. A wrong choice (wrong lug width, wrong battery) simply doesn't fit and slides back with `snap_guide`; nothing else happens.

Each task: write tests (FAIL) → implement → tests PASS → screenshot each step → push to Pages → Daniel plays it on the phone and reports the feel → commit `feat: rNN <name>`.

### Task 15: Settings, tuning screen and small-screen pass

**Files:** Create `js/scenes/settings.js`, `js/scenes/tuning.js`; modify `tests/shots.py`.

**Interfaces:**
- Consumes: `setBus` (Task 5), `setTuning`, `exportTuning`, `patternNames` (Task 2), `writeSave` (Task 1).

- [ ] **Step 1:** Settings opens from a small brass key on the bench (a physical object, not a HUD button): music, ambience and effects sliders, haptics on/off and strength, reduced motion. Changes save immediately.
- [ ] **Step 2:** Tuning opens with a three-finger long press (1 s) on the bench: every pattern as a row with Play, an intensity slider (0–2×) and a sharpness slider (−0.5…+0.5); "Copy tuning" puts `exportTuning()` JSON on the clipboard for Daniel to paste back to Claude.
- [ ] **Step 3:** `tests/shots.py` renders every scene at 375×667 and 430×932 and fails if any `[data-part]`, button or hotspot is outside the viewport or smaller than 44×44 CSS px.
- [ ] **Step 4:** Run `python3 tests/shots.py all` — Expected: PASS. Commit `feat: settings, tuning and small-screen pass`.

### Task 16: Full playthrough

- [ ] **Step 1:** `npm test` and `python3 tests/shots.py all` both pass.
- [ ] **Step 2:** Rebuild the bundle (`scripts/build.sh`), push to Pages.
- [ ] **Step 3:** Daniel plays all five jobs on the phone, quits mid-repair and relaunches (resumes at the same sub-step), toggles airplane mode (bundled copy loads), sends tuning JSON; Claude bakes the tuned values into `haptic-patterns.js`.
- [ ] **Step 4:** Commit `chore: tuned haptics and slice complete`.
