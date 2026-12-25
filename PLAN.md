# Chai Rush: build plan

> **The game was rebuilt on 25 December 2026.** `docs/REBUILD.md` now holds the design: play, story, glasses and days. Sections 1 and 4 below describe the first game. Technology, assets, release, measuring and Android still apply.

A one-thumb tea stall game. Hold to pour, let go at the line, serve everyone before the train leaves.

**Order of release:** web first, at `https://www.springwebsolutions.in/games/chai-rush/`. Android follows only if the web numbers pass the gate in Phase 7.

**Quality bar:** a complete game, not a mini-game demo. It has a story, six stations, upgrades, special trains, music, saved progress and polished feedback.

---

## 1. Design

### Core control
- Three passengers stand at the train windows. Each has a glass on the counter below, with a target line.
- Press and hold anywhere in a passenger's column: the kettle moves there and pours. Release to stop.
- The glass then slides to the passenger by itself. This is the only skill the player learns.
- Desktop: mouse hold, or hold keys `1`, `2`, `3`.

| Release point | Result |
|---|---|
| Within the Perfect zone | Perfect: big tip, streak +1 |
| Within 0.13 of the line | Good: normal tip, streak kept |
| Below that range | Not served. Hold again to top up, but the best result is now Good |
| Above that range, not overflowing | Too much: 40% pay, streak lost |
| Level reaches 1.0 | Spill: no pay, funny reaction, streak lost |

Level runs from 0 to 1. Targets fall between 0.50 and 0.85. All numbers in this plan are starting values to tune by playing.

### A train
- Slides in, stays 45 seconds, whistles, leaves. A signal turns from green to amber to red.
- An empty window refills about 0.9 seconds after a passenger is served.
- Passenger mood shows on the face and on a shrinking bar.
- There is no fail screen. Coins are always kept. Results give 1 to 3 stars.
- **Rush:** Perfects in a row (three at first, five by train 15) start 6 seconds of golden chai, when every pour lands on the line.

### Difficulty
There is no difficulty menu. Every train is slightly harder until train 15, then it stays level. Numbers are in `src/config/difficulty.ts`.

| | Train 1 | Train 15 |
|---|---|---|
| Perfect zone, either side of the line | 0.055 | 0.04 |
| Pour speed | 0.8x | 1.2x |
| Patience | 1.5x | 0.9x |
| Perfects to start Rush | 3 | 5 |
| Points for 2 and 3 stars | 36, 76 | 42, 86 |

### Passengers
| Type | Glass | Patience | Pay | Character |
|---|---|---|---|---|
| Regular | Medium | Normal | 1x | Many looks |
| Student | Tall | Normal | 1.2x | Half asleep, wakes up when served |
| Grandmother | Small | Long | 1.3x tips | Blesses the player |
| Man in a hurry | Medium | Short | 1.8x | Checks his watch |
| Traveller | Medium | Long | 1x | Soft glow, returns a recipe page |

**Surprise:** a monkey sometimes takes an empty window. Tap to shoo it for a small reward, or it takes a few coins.

### Stations
| Station | Trains | New drink | Look |
|---|---|---|---|
| Nilavur (fictional village) | 1-5 | Chai | Dawn, hills, palms |
| Jaipur | 6-12 | Masala chai | Pink stone arches |
| Mumbai | 13-20 | Cutting chai, fast pour | Sea, skyline, crowds |
| Istanbul | 21-28 | Apple tea | Domes at dusk |
| London | 29-36 | Milk tea, slow pour | Clock tower, drizzle |
| Tokyo | 37+ | Green tea | Lanterns at night |

- Drinks are chosen automatically by the station. They change pour speed and look, never the control.
- Every fifth train is special, in rotation: wedding party (double tips), night train (lamplight), monsoon (short patience, bigger pay).

### Upgrades (five levels each)
| Upgrade | Effect per level |
|---|---|
| Steady spout | Perfect zone +0.008 |
| Better masala | Pay +15% |
| Warm benches | Patience +10% |
| Station friend | Train stays +2 seconds |
| Helper Ravi (an adult) | Serves one passenger every 16 seconds, 2 seconds faster per level |

Costs are 300, 900, 1,900, 3,400 and 5,400 coins, times a small factor per upgrade. A simulated regular player buys one about every two trains. Tune so the next upgrade takes 2 to 3 trains. The stall itself must visibly grow: cart, then lights, then flowers, then a glowing tea house.

### Story
Meera reopens her grandfather's tea stall. The pages of his recipe book are missing, because he gave them to travellers he met. Serving a Traveller well returns one of 12 pages, each with a picture and one or two short sentences. Pages are shown after the train, never during play.

**Ending:** he was not hiding the recipe. He gave the pages away so that whoever reopened the stall would have a reason to meet everyone he had loved.

Two pages belong to each station (`src/config/story.ts`), so the last is found in Tokyo. A missed Traveller returns on the next train. Nobody can lose a page.

### Understandable to everyone
- The first glass teaches the hold with an animated hand. Time is frozen and an overflow simply resets.
- Orders, moods and time are shown with pictures. Any text is short and kept in one language file.
- English first, then Tamil and Hindi. Have a fluent speaker review the translations.
- Never rely on colour alone. Respect reduced motion. Touch targets are at least 44px. Mute is always visible.

### Fair play rules
No energy timers, paid random boxes, punishing daily streaks, or guilt messages. A daily visitor brings a small gift, and missing a day costs nothing.

---

## 2. Technology

| Part | Choice | Licence |
|---|---|---|
| Engine | Phaser 4 (4.3.0 on npm when planned) | MIT |
| Language and build | TypeScript strict, Vite | Apache-2.0, MIT |
| Unit tests | Vitest | MIT |
| Browser tests | Playwright | Apache-2.0 |
| Android, later | Capacitor | MIT |

Pin exact versions. Phaser 4 is recent, so read its current docs rather than relying on Phaser 3 examples.

```
src/
  main.ts            game config and boot
  config/            balance.ts, stations.ts, passengers.ts, upgrades.ts, story.ts
  core/              pure logic, no Phaser: pour, scoring, economy, train, save
  scenes/            Boot, Title, Play, Results, Shop, Book
  entities/          Passenger, Glass, Kettle, Train, Monkey
  services/          audio, analytics, i18n, ads (empty stub)
  i18n/              en.json, ta.json, hi.json
public/assets/       final optimised files only
assets-src/          original downloads and SVG sources
tests/               unit/ and e2e/
CREDITS.md           one row per third-party asset
```

- `core/` holds all rules and is unit tested. Scenes only draw and play sound.
- Every tunable number lives in `config/`.
- Saves use localStorage with a version number, wrapped in try/catch, and migrate when the format changes.
- Vite `base` is `./`, so the build works in any folder and inside a Capacitor app.

**Budgets:** first load under 3 MB, playable within 5 seconds on 4G, 60 fps on a mid-range Android phone and never below 30 fps on a budget one.

---

## 3. Free assets

Only use assets that allow commercial use. Prefer CC0. Check the licence on the item's own page on the day of download and record it in `CREDITS.md`.

| Need | Source | Licence to expect |
|---|---|---|
| Buttons, panels, icons | Kenney UI Pack, kenney.nl/assets/ui-pack | CC0 |
| Clicks and confirmations | Kenney Interface Sounds, kenney.nl/assets/interface-sounds | CC0 |
| Pouring, whistle, station ambience, steam | freesound.org with the CC0 filter on | CC0 only |
| Music, one loop per station | Pixabay Music, or OpenGameArt filtered to CC0 | Pixabay Content License, or CC0 |
| Font | Baloo 2 family, Google Fonts, self-hosted | SIL OFL, verify |
| Passengers, trains, stations, stall | **Original SVG made for this game** | Ours |

**What was used:** only the fonts. Interface art, sounds and music were made for the game instead, so everything matches and no licence can go wrong.

**Why the main art is original:** free packs will not match each other or this setting, and mixed packs make a game look cheap. Use one light direction, one outline rule and one palette per station.

**Never use:** NonCommercial or NoDerivatives licences, unclear licences, ripped game or film assets, film songs, or real railway logos.

---

## 4. Phases

Finish and check each phase before starting the next. Commit at the end of each.

### Phase 1: the pour (most important)
One station, grey-box art, three windows, one glass type.
- [x] Project setup, lint, tests, GitHub Actions running on every push
- [x] Hold, pour, release, with the scoring table above
- [x] Rising pour sound, steam, chime, small shake, tip pop
- [x] Unit tests for every scoring boundary

**Stop here for a human test.** Five people play with no explanation. Continue only if they pour within 10 seconds and ask for another go. If not, fix the pour first.

### Phase 2: a full train
- [x] Arrival, timer, signal, departure, results with stars
- [x] Passenger types, patience, streak and Rush
- [x] First-glass tutorial

### Phase 3: progression
- [x] Coins, five upgrades, shop, visible stall growth
- [x] Saving, with migration tests
- [x] A script that simulates 60 trains at three skill levels, to balance costs

### Phase 4: art and sound
- [x] Final characters, kettle, glasses, train, Nilavur and Jaipur
- [x] Music and ambience, mute, `CREDITS.md` complete

### Phase 5: content
- [x] Remaining four stations and drinks, special trains, monkey
- [x] 12 recipe pages, book screen, ending, daily visitor

### Phase 6: web release
- [x] English, Tamil, Hindi
- [ ] Fluent speakers review the Tamil and Hindi
- [x] Portrait phone, landscape and desktop layouts, pause when the tab is hidden
- [x] Title, description, share image, icons
- [x] Analytics events listed below, and a drafted privacy line (`docs/RELEASE.md`)
- [ ] The site's own Google tag added, and the line put in the live policy
- [x] Playwright test: load, finish a train, buy an upgrade, reload, progress is kept
- [ ] Copy `dist/` into the website at `/games/chai-rush/` and add its card to the games page

For a React site this usually means `public/games/chai-rush/`. Confirm the host serves that folder instead of sending it to the app's router.

### Phase 7: measure, then decide
| Event | Data |
|---|---|
| `game_start` | new or returning |
| `tutorial_done` | seconds taken |
| `train_complete` | train, served, perfects |
| `upgrade_bought` | upgrade, level |
| `page_found` | page number |

Send no names, emails or free text.

**Gate for Android**, after at least 300 new players:
- 80% finish the tutorial
- 50% finish train 3
- 25% or more return the next day

These are targets to judge by, not industry facts. Web players tend to return less than app players, so also weigh how far people play. If the gate is missed, improve the weakest step and measure again.

### Phase 8: Android (only after the gate)
- [ ] Wrap with Capacitor, version 8 or later
- [ ] Target API 36, which Google Play has required for new apps since 31 August 2026. Recheck before release
- [ ] Personal Play accounts created after 13 November 2023 need a closed test with 12 testers for 14 days in a row before production
- [ ] Optional rewarded ads through the `ads` service: double tips, or hold the train 10 seconds. None in the first five trains
- [ ] Data safety form, content rating, target audience. If children are included, follow Google's Families policy, which limits ads and data
- [ ] Keep the signing key and passwords out of the repo

---

## 5. Main risks
| Risk | Response |
|---|---|
| Pouring is not satisfying | Phase 1 stops until it is |
| Scope grows too large | Two stations are enough for a first public version. The rest can follow |
| Asset licence problem | Only assets with a row in `CREDITS.md` may ship |
| Slow on cheap phones | Test on a real budget phone from Phase 2 |

## 6. Open questions for the owner
1. Does the website repo have a `public/` folder, and where is it hosted?
2. Is analytics such as Google Analytics already on the site?
3. Is the Play account personal or organisation, and when was it created?
