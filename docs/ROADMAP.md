# Chai Rush: what to add next

A proposal. Nothing here is built yet. Written 25 December 2026.

**In short:** the art, story and pour are strong, but the game stops asking anything new of the player after about train 13. Fix the star scoring first, give each station one pouring twist, add goals and a map, then a reason to come back after the ending.

## 1. What similar games teach

How far to trust this: the store pages could not be opened from the build machine, so facts come from search results of those pages and of reviews. Figures are approximate. Nothing was copied from any game.

| Game | What it shows | Use for Chai Rush |
|---|---|---|
| [Good Pizza, Great Pizza](https://apppricinglab.com/app/google_play/com.tapblaze.pizzabusiness) (about 4.7 stars, 100M+ downloads) | [Early versions had weak retention](https://www.wikiwand.com/en/articles/Good_Pizza,_Great_Pizza) until design, interface and money were reworked. [Chapters, rivals and odd customers](https://store.steampowered.com/app/770810) keep people | Named regulars with small stories |
| [Cooking Fever](https://splitmetrics.com/apps/cooking-fever-restaurant-game/id714796093) (100M+ downloads) | The most repeated complaint is scarce paid gems for upgrades | Keep one currency. Never sell progress |
| [Cooking Frenzy](https://www.levelwinner.com/cooking-frenzy-guide-tips-tricks-strategies-to-clear-levels-quickly-and-become-a-top-chef/) | Levels have varied goals (likes, dishes, money), later with a second rule such as no waste | Three small goals per train |
| [Diner Dash](https://www.gamespot.com/reviews/diner-dash-review/1900-6171988/) | Doing like things in a row and matching colours pays more, which turns speed into planning | Matching pairs |
| [Perfect Pour](https://www.surfertoday.com/games/perfect-pour) (browser) | The same "stop at the line" idea, stretched over 39 bars by changing the place | New glasses must change the pour, not only the view |
| [Happy Glass](https://apps.apple.com/us/app/happy-glass/id1425793208) | Players complain about ads and repeated levels | No repeats dressed as new levels |
| [Coffee Talk and VA-11 Hall-A](https://giantbomb.com/users/4945/articles/indie-game-of-the-week-280-coffee-talk) | Knowing a customer is a mechanic in itself | Regulars whose taste you learn |
| [Railway Chai Wala](https://store.steampowered.com/app/3531970/Railway_Chai_Wala/) (free, Windows, about 97% positive of 118 reviews) | Station, chai and a mystery please players, on a small scale | Closest in theme. Ours differs by one-thumb play and a gentle story |
| [Chai Tea Stall: Chaiwala Rush](https://www.coddykit.com/games/chaiwala-rush) | Also trains, Mumbai, helpers and upgrades | **Name is very close to ours.** Decide before launch, see section 8 |

### Open source

| Project | Verdict |
|---|---|
| [echo_ramen](https://github.com/d-lowl/echo_ramen) (Phaser 3) | Game jam entry about balancing ingredients. Ideas only |
| [burger-co](https://github.com/debone/burger-co) (Phaser 3) | Jam entry on a stock template |
| [Hurry Curry](https://flathub.org/apps/org.metamuffin.hurrycurry.client) (Godot) | Co-operative kitchen with impatient customers. A different kind of game |

No project found is worth building on. Ours is already further along, on Phaser 4, with tests. Check a licence before reading code for reuse.

## 2. What our own numbers say

Simulated over 80 trains, 12 careers per skill level. Real players will differ, but the pattern is clear.

| Trains | Beginner: 3 stars | Regular: 3 stars | Regular: passengers lost | Regular: unspent coins |
|---|---|---|---|---|
| 1-5 | 0% | 50% | 0 | 310 |
| 6-12 | 0% | 92% | 0 | 660 |
| 13-20 | 0% | **100%** | 0 | 1,140 |
| 37-45 | 0% | 100% | 0 | 2,690 |
| 61-80 | **0%** | 100% | 0 | **30,980** |

1. **Stars stop meaning anything.** Upgrades raise scores, but the stars needed do not follow. From train 13 a regular player always gets three and a beginner never does.
2. **Patience hardly matters.** Nobody leaves if you simply serve the most worried face.
3. **Coins are useless after about train 55**, when every upgrade is bought.
4. **The last new thing arrives at train 41.** After that every train is the same.
5. **Making it faster does not help.** Raising speed and cutting patience by nearly half in a test left a regular player's results the same and only hurt beginners. **Challenge must come from variety, not speed.**

## 3. Balance changes (do first)

### Stars that follow the train
Work out how many points a train allows, then ask for a share of it:

```
seconds per glass = 0.675 / (0.55 x pour speed) + 0.55
possible points   = 3 x stay time / seconds per glass
```

| Stars | Share of possible | Beginner | Regular | Expert |
|---|---|---|---|---|
| 2 | 0.50 | 65-95% of trains | always | always |
| 3 | 1.10 | never | 48% early, 55% mid, 80-95% late | always |
| Gold line (new, for show) | 1.40 | never | never | 50-99% |

(Above 1.00 is reachable because Rush pours at double speed.)

Points needed for 2, 3 and gold: train 1 changes from 36, 76 to **32, 71, 91**. Train 30 with every upgrade changes from 42, 86 to **47, 104, 132**. Leave upgrades slightly ahead late on, so buying them still feels good.

### Other numbers

| Change | Now | Proposed | Why |
|---|---|---|---|
| Beginner route to 3 stars | none | Goals in section 5 | Skill is one route, not the only one |
| Happy tip: served in the first half of patience | none | +3 coins | Makes who you serve first matter, without punishing |
| Perfect streak tip | none | +1 coin per Perfect in a row, up to +5 | The streak only feeds Rush today |
| Last-second glass on red | none | Double tip | A thrilling finish |
| Top end of difficulty | stops at train 15 | Keep. Add twists instead | Point 5 above |

## 4. One twist per station

All use hold and release. Each station teaches its twist alone on its first train, then mixes in earlier ones.

| Station | Twist | How it plays | Starting numbers |
|---|---|---|---|
| Nilavur 1-5 | The line | As now | |
| Jaipur 6-12 | **Two lines** | Stop at the first line, hold again to the second: spice, then milk | Lines at 0.35-0.45 and 0.70-0.85. Both Perfect = one Perfect with 1.5x tip. A third of glasses |
| Mumbai 13-20 | **Pairs** | Two friends sit side by side. Serve both within 4 seconds for a bonus | +10 coins. Every sixth arrival or so |
| Istanbul 21-28 | **Curved glass** | Tea rises slowly in the wide part, fast in the waist | 0.7x to 1.4x speed by height. Half the glasses |
| London 29-36 | **Milk foam** | Foam rises above the tea, then settles. Read the tea under it | Settles 0.05 in 0.4 seconds. Judge after it settles |
| Tokyo 37+ | **Quiet glass** | The line fades. Pour from memory | Visible for 1.2 seconds. Zone +0.01 to be fair. A quarter of glasses |

Tell them apart by shape, never colour alone. Build **two lines, pairs and the curved glass** first: they are the most different from each other.

## 5. Three goals per train

Shown as pictures while the train arrives. Each is a stamp on the map. A missed goal costs nothing.

| Slot | Kind | Examples | Beginner reaches it |
|---|---|---|---|
| Easy | Volume | Serve 10. Serve 2 grandmothers | 90% |
| Medium | Care | No spills. Nobody leaves. Shoo the monkey | 60% |
| Hard | Skill | 6 Perfects. Start Rush. One pair | 25% |

Reward: 30, 50 and 80 coins the first time only, about 20% on top of normal pay. Collecting every stamp at a station unlocks one decoration for it.

## 6. Levels: something new every two or three trains

Bold is new.

| Train | New | Train | New |
|---|---|---|---|
| 1 | Tutorial | 21 | **Istanbul, curved glass** |
| 2 | Student, page 1 | 22 | Page 7 |
| 3 | Man in a hurry, monkey | 23-24 | **Regular: the captain** |
| 4 | Page 2 | 25 | Night train with pairs |
| 5 | Wedding train | 26 | Page 8 |
| 6 | **Jaipur, two lines** | 27-28 | **Mixed: curved and two lines** |
| 7 | Page 3 | 29 | **London, milk foam** |
| 8-9 | **Regular: the guard** | 30 | Page 9, monsoon |
| 10 | Night train, page 4 | 31-33 | **Regular: the letter writer** |
| 11-12 | **Mixed: station test** | 34-36 | Page 10, mixed |
| 13 | **Mumbai, pairs** | 37 | **Tokyo, quiet glass** |
| 14 | Page 5 | 38 | Page 11 |
| 15 | Monsoon train | 39-40 | **Regular: the tea master** |
| 16-17 | **Regular: the sailor** | 41 | Page 12, ending |
| 18 | Page 6 | 42+ | **Express mode opens** |
| 19-20 | **Mixed, wedding** | | |

**Map.** A line of stations on the title screen. Replay any train for missing stamps, with half coins.

## 7. Features, in order

Effort is for the whole feature with art, text and tests: S small, M medium, L large.

| # | Feature | Why | Effort |
|---|---|---|---|
| 1 | Stars that follow the train | Fixes the flat middle | S |
| 2 | Happy, streak and red-signal tips | Makes choices matter | S |
| 3 | Two lines, pairs, curved glass | New play from the same thumb | L |
| 4 | Goals and stamps | A second route for beginners | M |
| 5 | Map with replay | Shows progress, gives a reason to return | M |
| 6 | Station decorations | Something to spend on: about 40,000 coins over 30 items | M |
| 7 | **Train of the day** | Everyone gets the same train once a day. Share a small picture of the result. No account and no server | M |
| 8 | Named regulars (six) | Learn their taste: always serve the sailor just under the line. Three visits tell a small story | L |
| 9 | Express mode | Endless after the ending. One more train while three stars last | S |
| 10 | Foam and quiet glass | Finishes section 4 | M |
| 11 | Festival trains: Pongal, Diwali, Eid, Christmas, New Year | Same rules, new look. Missing one costs nothing | M each |

### Not recommended

| Idea | Why not |
|---|---|
| Energy, gems, paid boosters | Against our rules, and the main complaint in this genre |
| Mixing ingredients with buttons | Breaks the one-control rule, and rivals already do it |
| Daily streaks that reset | Against our rules |
| Online leaderboards | Needs a server, cheating control and names. Train of the day gives most of the fun |
| Faster and faster trains | Our test shows it only hurts beginners |

## 8. Order of work, and when to stop

| Step | Contents | Continue if |
|---|---|---|
| **0. Now** | Five-person playtest, real phones, put the current game online | People ask for another go |
| **A. Balance** | 1 and 2 | Simulation matches section 3 |
| **B. Variety** | 3 and 4 | More players reach train 13 than before |
| **C. Return** | 5, 6 and 7 | More players return the next day than before |
| **D. Heart** | 8, 9, 10, then one festival | |

Do step 0 before B. Twists are the costly part, and only worth building if the plain pour is fun.

**Targets.** Published 2026 figures put the [middle mobile game at about 22% next-day return, and the top quarter near 30%](https://www.gameanalytics.com/reports/2026-mobile-pc-gaming-benchmarks). Our gate of 25% is therefore a fair stretch, more so on the web, where people return less.

**Two more events to measure this:** `goal_done` (train, slot) and `daily_train` (stars). No personal data.

### For the owner to decide
1. **The name.** "Chai Rush" and "Chaiwala Rush" are easy to confuse. Search the stores and the trade mark register before announcing it. A subtitle such as "Chai Rush: The Lost Recipe" helps people tell them apart, but may not settle a legal question.
2. **Which step to start with.** Recommended: step 0 and A together.
