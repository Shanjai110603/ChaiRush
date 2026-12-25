# Chai Rush

One-thumb tea stall game for the web, later Android. Read `docs/REBUILD.md` for the design and `PLAN.md` for technology, assets, release and checks.

## Rules

* Work on one phase at a time. Do not start the next until its checklist passes and the owner agrees.
* Phase 1 ends with a human playtest. Stop there and ask.
* Phaser 4, TypeScript strict, Vite. Check current Phaser 4 docs, since Phaser 3 examples may not work.
* Game rules go in `src/core/` with no Phaser imports, and need unit tests.
* Tunable numbers go in `src/config/`. Player-facing text goes in `src/i18n/`.
* One control only: hold to pour. Do not add buttons or gestures during play.
* Keep the first load under 3 MB.

## Assets

* Free for commercial use only, CC0 preferred. No NonCommercial or unclear licences.
* Check the licence on the source page before downloading.
* Add a row to `CREDITS.md` in the same commit: file, title, author, URL, licence, date.
* Characters, trains and stations are original SVG art. Do not copy existing characters, games or logos.

## Do not add

Energy timers, paid random boxes, punishing streaks, forced ads, or tracking of personal data.

## Before saying a phase is done

1. Run lint, unit tests and the production build.
2. Play it in a browser at 360x740 and 1280x800, and look at screenshots.
3. Check the console for errors.
4. Tick the boxes in `PLAN.md` and commit.

Never commit signing keys, passwords or `.env` files.
