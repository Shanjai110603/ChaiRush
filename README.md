# Chai Rush

The train no longer stops at your village. **Hold** and it slows while you pour. **Let go** and it rolls on. In the evening the glasses come home, with something inside. One glass left years ago, and has not come back.

A one-thumb game in English, Tamil and Hindi. `docs/REBUILD.md` has the design, and `docs/RELEASE.md` explains how to put it on the website.

Needs Node 22.12 or later.

| Command | What it does |
|---|---|
| `npm run dev` | Play locally. Also prints an address for phones on the same Wi-Fi |
| `npm run lint` | ESLint and TypeScript checks |
| `npm test` | Unit tests for the rules in `src/core/` |
| `npm run e2e` | Plays the built game in a browser, phone and desktop size |
| `npm run simulate` | Plays the whole story as a beginner, a regular player and an expert |
| `npm run art` | Redraws every picture from `assets-src/art/`, then the icons and share image |
| `npm run build` | Production build in `dist/`, fails if over 3 MB |

Pour, train and Rush numbers are in `src/config/balance.ts`; how they rise by train is in `src/config/difficulty.ts`; passengers are in `src/config/passengers.ts`.

Open the game with `#tune` at the end of the address for a panel that changes the feel while you play.

| To change | Look in |
|---|---|
| Brakes, catching, pouring, the tray | `src/config/ride.ts` |
| How each glass pours | `src/config/glasses.ts` |
| Days, seasons, story, what comes home | `src/config/journey.ts` |
| People and their lives | `src/config/people.ts` |
| Tunes the trains carry | `src/config/music.ts` |
| Any text | `src/i18n/` |
| Pictures | `assets-src/art/`, then `npm run art` |
