# Sanskar’s Concept Lab

**Explore. Experiment. Understand.**

### Made by Sanskar Anand Sonawane

ConceptLab is an offline-first, installable learning platform for science, mathematics and engineering. Every simulation is driven by real equations: change an input and the calculated result changes with it. Default level is CBSE Class 9, with content labelled for Classes 6–12.

> **Status: v0.9.0 — build phases 1–10 (of 12).**
> The app shell, design system, storage, search, Formula Library, notes, progress tracking, achievements, backup/restore, PWA/offline support and **36 interactive experiments (15 Physics, 5 Mathematics, 5 Chemistry, 5 Biology, 2 Space, 4 Engineering)** are complete and tested. The **Scientific Tools** (calculator, unit converter, significant figures, quick calculators, graph tool) and the **Quiz system** (100 questions, timed tests, mistake notebook, spaced revision) are also done. A few planned experiments (solar system, Moon phases, inclined plane, the rest of the Mathematics Lab and some Biology and Chemistry topics) are **not built yet**; they are clearly labelled "planned" inside the app rather than filled with mock-ups. See [docs/FEATURES.md](docs/FEATURES.md) and [TESTING_REPORT.md](TESTING_REPORT.md).

## What works today

| Area | Included |
|---|---|
| Physics experiments (7) | Motion Laboratory · Newton's Second Law (with friction) · Energy Pendulum · Wave Properties · Refraction & Snell's Law · Ohm's Law Bench · Series & Parallel Circuits |
| Every experiment | Introduction, objectives, theory, variables, live controls, simulation, graphs, data table, observations, saved runs and comparison, worked calculations, explanation, real-world uses, knowledge check, HTML report export |
| Formula Library | 26 formulas with symbols, SI units, conditions, worked examples, related formulas and links to the live experiment |
| Learning | Progress, streak, time spent, achievements (all derived from real activity), bookmarks, notes, experiment-run CSV export |
| Search | Instant search (Ctrl+K or `/`) across experiments, topics, formulas, pages and your own notes, with filters and recent searches |
| App | Dark/light themes, 6 accent colours, reduced motion, keyboard and screen-reader support, mobile bottom bar and drawer |
| Data | IndexedDB storage, JSON export/import with validation, reset with confirmation |
| PWA | Manifest, versioned service worker, offline use, install prompt with per-platform instructions, update notice |

> **Important:** do not just double-click `index.html`. Browsers block JavaScript modules on `file://`, so the page would stay empty. Use GitHub Pages (below) or a local web server.

## Run it locally

ConceptLab is plain HTML, CSS and JavaScript modules, with no build step and no dependencies. Because it uses ES modules and a service worker, open it through a local web server (double-clicking `index.html` will not work):

```bash
cd ConceptLab
python3 -m http.server 8000      # or: npx serve .
# open http://localhost:8000
```

## Deploy to GitHub Pages

Short version (full walkthrough in [docs/GITHUB_DEPLOYMENT.md](docs/GITHUB_DEPLOYMENT.md)):

1. Create a new public repository on GitHub, for example `ConceptLab`.
2. Upload **the contents** of this folder (so `index.html` sits at the top level of the repository).
3. Go to **Settings → Pages → Build and deployment**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`, then Save.
4. After a minute your app is live at `https://<your-username>.github.io/ConceptLab/`.

All paths are relative, so it works from a repository sub-folder like this. It was tested that way.

## Install on Android

Open the GitHub Pages address in **Chrome**, tap **⋮ → Install app** (or **Add to Home screen**). ConceptLab is a Progressive Web App; GitHub Pages does not produce an APK, and none is needed.

## Tests

```bash
node tests/physics-math.test.mjs   # 32 checks of the physics calculations
node tests/check-precache.mjs      # every app file is in the offline cache, no root-relative paths
```

Browser tests (navigation, simulations, persistence, import/export, search, themes, offline, mobile layout) were run with Playwright; results are in [TESTING_REPORT.md](TESTING_REPORT.md).

## Project structure

```
index.html · manifest.webmanifest · service-worker.js
css/        tokens · layout · components · simulations · responsive
js/app.js   shell, routes, shortcuts
js/core/    router · storage · settings · search · ui · icons · pwa · brand · achievements · cards
js/engine/  simulation loop · chart engine · experiment engine (the 13-part experiment template)
js/labs/    physics/ (pure maths in physics-math.js + one module per experiment)
js/pages/   one module per page
data/       catalogue · formulas · daily discoveries · daily challenges
docs/       INSTALLATION · GITHUB_DEPLOYMENT · FEATURES · ARCHITECTURE
tests/      unit and packaging checks
```

To add an experiment: write a module in `js/labs/<subject>/` that exports `{ title, intro, objectives, theory, variables, explanation, applications, quiz, mount(ctx) }`, register it in `data/catalog.js`, and add its path to the precache list in `service-worker.js` (and bump `CACHE_VERSION`). See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Licence

MIT — see [LICENSE](LICENSE). Copyright © 2026 Sanskar Anand Sonawane.


---
**Flat layout:** this copy keeps every file in one folder (made by `tools/make-flat.py`) so it can be uploaded from a phone. Three page files are prefixed `page-` because their names clash with core/data files.
