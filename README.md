# Chai Rush

A one-thumb tea stall game. Hold to pour, let go at the line. See `PLAN.md` for the design and phases.

Needs Node 22.12 or later.

| Command | What it does |
|---|---|
| `npm run dev` | Play locally. Also prints an address for phones on the same Wi-Fi |
| `npm run lint` | ESLint and TypeScript checks |
| `npm test` | Unit tests for the rules in `src/core/` |
| `npm run e2e` | Plays the built game in a browser, phone and desktop size |
| `npm run build` | Production build in `dist/`, fails if over 3 MB |

Pour, train and Rush numbers are in `src/config/balance.ts`; how they rise by train is in `src/config/difficulty.ts`; passengers are in `src/config/passengers.ts`.
To see how simulated players of three skill levels do after a change:

```bash
SHOW_BALANCE=1 npx vitest run tests/unit/train.test.ts --silent=false --reporter=verbose
```
