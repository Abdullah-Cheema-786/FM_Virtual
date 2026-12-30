# How the site is put together

## Pages

- `index.html` is the home page: splash screen, hero, dashboard, experiment cards, "how to use" section and footer.
- `experiments/NN-name/index.html` is one experiment. It loads, in this order: Three.js, OrbitControls, Chart.js, `experiments.js`, `store.js`, the experiment's own `js/lab.js`, `shell.js`, the experiment's `js/config.js` and `workspace.js`.

## Scripts

| File | Job |
|---|---|
| `assets/js/experiments.js` | The list of 12 experiments (number, folder, title, description, objective, completion target). |
| `assets/js/store.js` | Reads and writes student progress in `localStorage` under the key `fmlab.v1`: opened experiments, recorded readings, an activity log, mode and student name. |
| `assets/js/site.js` | Draws the splash and hero flow animation, builds the cards and fills the dashboard from the store. |
| `assets/js/shell.js` | Adds the top bar (home link, title, progress, Guided / Independent mode, previous and next experiment, student details, print) and the corner credits. It counts the readings the student records on the bench (the `sess` data set of each lab) and adds them to the store. |
| `assets/js/workspace.js` | Moves the lab's existing page parts into the workspace: 3D apparatus top left, observation table below it, instrument panel on the right, results, graphs and notes below. It also builds the guided steps, the instrument widgets and the theory / procedure / viva tabs from `config.js`. |
| `experiments/*/js/lab.js` | The experiment itself: physics, 3D scene, tables, graphs. |
| `experiments/*/js/config.js` | Guided steps, instruments and viva questions of that experiment. |

## How progress is counted

- An experiment is **in progress** once it has been opened or a reading has been recorded.
- It is **completed** when the number of readings recorded on the virtual bench reaches the target in `experiments.js` (5 for most experiments, 4 for experiment 08 and 3 for experiments 11 and 12).
- Editing the original report table does not count as a recorded reading.
- The home page reads the same store, so recording a reading changes the dashboard.

## Operating modes

The mode is saved in the store. Guided mode shows the step panel; Independent lab mode hides it and the hint highlights.

## Printing

`Print report` fills a print header (lab name, experiment, student name, registration number, date) and prints the observation tables, results, graphs and the theory sections. The 3D view, instruments and buttons are hidden in print.
