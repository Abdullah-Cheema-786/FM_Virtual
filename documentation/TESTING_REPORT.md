# Testing report

Only what was actually run is listed here.

## Test environment

- Node.js for the physics and bench-logic tests.
- Chromium (headless, through Playwright) for page tests, served from a local web server.
- In the Chromium tests the **Three.js, OrbitControls and Chart.js libraries were replaced by blank stand-ins**, because the test machine has no access to the CDNs. This means the pages, controls, tables, layout and scripts were exercised in a real browser engine, but **the 3D scene and the Chart.js graphs were never drawn**.

## 1. Physics and bench-logic tests (Node, each lab's own code)

| Exp | Test | Result |
|---|---|---|
| 01 | scripted bench runs (flow, collection, tank full, pump trip) | run, outputs checked against hand calculation |
| 02 | physics test + full-page action test | 424 checks and 151 checks, no failures |
| 03 | scripted runs (plate swap, timed and volume collection, no-flow cancel) | run, outputs checked against hand calculation |
| 04 | Cv, Cc, Cd recalculation and bench-trajectory runs | run, outputs agree with hand calculation (Cv 0.91287 both ways) |
| 05 | physics + action test | 67 checks, no failures |
| 06 | physics + action test | 210 checks, no failures |
| 07 | physics + action test | 51 checks, no failures |
| 08 | physics + action test (regime transitions) | 73 checks, no failures |
| 09 | physics + action test | 69 checks, no failures |
| 10 | physics + action test | 238 checks, no failures |
| 11 | physics + action test | 61 checks, no failures |
| 12 | physics + action test | 71 checks, no failures (plus 29 in the separate physics test) |

Experiments 01, 03 and 04 have scripted runs whose printed results were compared by hand; they do not have a numbered pass/fail suite.

## 2. Static checks on all twelve labs

- Every script block passes a JavaScript syntax check.
- No duplicate element ids.
- Ids used by the code but missing from the page: none (the dynamically created parameter-table ids are not defects).

## 3. Website tests (Chromium, 208 checks, 0 failures)

Home page

- Splash screen shows the lab name and the developer corner card; the Instagram link points to `https://www.instagram.com/abdullah._cheema._`.
- Splash hides by itself after about three seconds; the Skip button hides it at once.
- Twelve cards, with the exact titles requested.
- Dashboard starts at zero, then changes with recorded readings (see below).
- Reset clears the dashboard.
- No sideways scrolling at 390 px width.
- No console errors.

Each of the 12 experiments (opened through its home-page card)

- Page loads (HTTP 200), no console errors, correct title and top bar.
- Workspace layout built: 3D area at the top left, the observation table below it, the instrument panel beside the 3D area.
- Guided / Independent mode buttons show and hide the guide panel.
- Recorded readings added to the bench data set are counted by the top bar and stored; the dashboard then shows the new total.
- Home, previous and next links are correct.
- No sideways scrolling at 390 px width.

Completion

- One extra recorded reading in experiment 01 made it "Completed"; the dashboard, the activity list and the "Continue Experiment" button followed.

Links

- Every relative `href` and `src` in every HTML file points to a file that exists; no absolute local paths.

## 4. Not tested

- **3D rendering** of every apparatus (geometry was checked in code only).
- **Chart.js graph drawing** (the data behind each graph was checked, the graphs were not seen).
- **Live instrument values while an experiment runs** in the browser (the stand-in 3D library has no clock, so the simulation loop does not advance in the page tests).
- Loading Three.js and Chart.js from the real CDNs.
- Safari, Firefox and real phones. Only Chromium at 1280 px and 390 px width was used.
- Persistence when the site is opened from the disk (`file://`); testing was done over HTTP.
- Print layout and PDF export (the print styles were written but the printed result was not looked at).

Please open the site once in Chrome on a computer and on a phone and look at the 3D views and graphs before showing it.
