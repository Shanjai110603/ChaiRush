# Chai Rush

A one-thumb tea stall game. Hold to pour, let go at the line, and serve everyone before the train leaves. Six stations, five upgrades and a lost recipe book, in English, Tamil and Hindi.

`PLAN.md` has the design and phases. `docs/RELEASE.md` explains how to put it on the website.

Needs Node 22.12 or later.

| Command | What it does |
|---|---|
| `npm run dev` | Play locally. Also prints an address for phones on the same Wi-Fi |
| `npm run lint` | ESLint and TypeScript checks |
| `npm test` | Unit tests for the rules in `src/core/` |
| `npm run e2e` | Plays the built game in a browser, phone and desktop size |
| `npm run simulate` | Shows how simulated players of three skill levels do over 60 trains |
| `npm run art` | Redraws every picture from `assets-src/art/`, then the icons and share image |
| `npm run build` | Production build in `dist/`, fails if over 3 MB |

Pour, train and Rush numbers are in `src/config/balance.ts`; how they rise by train is in `src/config/difficulty.ts`; passengers are in `src/config/passengers.ts`.

| To change | Look in |
|---|---|
| Pour, trains, Rush, monkey | `src/config/balance.ts` |
| How the game gets harder | `src/config/difficulty.ts` |
| Passengers, stations, upgrades, story | the file of that name in `src/config/` |
| Tunes | `src/config/music.ts` |
| Any text | `src/i18n/` |
| Pictures | `assets-src/art/`, then `npm run art` |
