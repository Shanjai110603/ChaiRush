# Chai Rush: what to add next

**Not used.** Ideas for improving the first game, kept for reference. The game was rebuilt instead, see `REBUILD.md`. Nothing here is built yet. Written 25 December 2026.

## The idea in one line

> **The recipe is a song, and every glass you pour is a note.**

A filling glass really does rise in pitch. Our game already plays that sound, and our story already hints at it: page 1 says "wait until it sings", page 6 says "I hum it when I stir". Nobody has noticed yet, because nothing depends on it. Make it the heart of the game.

- **Pour:** let go at the line and the glass rings its note. Miss, and it rings flat or sharp.
- **Train:** a train of good pours plays that station's tune, with the passengers as the band.
- **Story:** each recipe page returns four notes of grandfather's song. On the last train, everyone he loved is on board, and the player pours the whole song.

It keeps the one-thumb rule, reuses what is built, and is easy to say to a friend.

## 1. Who is close to us

Store pages could not be opened from the build machine, so facts come from search results of those pages and of reviews. No game's art, text or music is copied.

### Same mechanic: pour and stop
| Game | What it does | Take | Avoid |
|---|---|---|---|
| [Perfect Pour](https://www.surfertoday.com/games/perfect-pour) (browser) | Golden line, 39 bars. Drips after release, faster flow the longer you hold, rising sound as a cue | The sound is already a cue players use | New places with the same pour |
| [Happy Glass](https://apps.apple.com/us/app/happy-glass/id1425793208) | A glass that smiles when full | Objects with feelings | Many ads, repeated levels |
| [Basin Glassharp](https://github.com/vibe-codebase/BASIN-JOVEX_Basin-Glassharp) (open source) | A quiet puzzle: tune glasses by moving water, hear a melody | Proof that tuned glasses please | It has no customers or time. We are not a puzzle |

### Same idea: tea, trains, India
| Game | What it does | How we differ |
|---|---|---|
| [Railway Chai Wala](https://store.steampowered.com/app/3531970/Railway_Chai_Wala/) (free, Windows, about 97% positive of 118 reviews) | Station stall with suspense. [One site calls it psychological horror](https://railwaychaiwalagame.com/) | Warm, on phones, one thumb |
| [Chai Tea Stall: Chaiwala Rush](https://www.coddykit.com/games/chaiwala-rush) | Trains, Mumbai, helpers, more stalls | A business game. **Its name is too close to ours**, see section 11 |
| [Good Coffee, Great Coffee](https://www.pocketgamer.com/game-reviews/good-coffee-great-coffee) | Drinks, decorating, chapters with odd characters | [One review puts it near 3 stars on Google Play](https://newuniversity.org/?p=90151), well below the pizza game before it. A new theme on an old loop is not enough |

### Same story: a lost recipe book
| Game | What it does | What it means for us |
|---|---|---|
| **[Venba](https://www.gamesradar.com/venba-review/)** | A Tamil mother cooks from a damaged family recipe book. Much praised, [under two hours long](https://www.shacknews.com/article/136461/venba-review-score) | **The biggest overlap.** People will compare us. A recipe book alone is not our own idea. A recipe that turns out to be a song is |
| [Cafe World, Grandma's Lost Pages](https://www.aol.com/2011/07/22/cafe-world-grandmas-lost-pages-goals-guide/) | Collect missing pages | Same lesson |
| [The Station Between and Eatery at Ridge Station](https://store.steampowered.com/app/4702020) | Station cafés about goodbyes | Station stories are in fashion. Ours is about meeting again |

### Same feeling: music and food
[Beat Burger](https://grumelkeks.itch.io/burgerbeats), [Cook To The Beat](https://apps.apple.com/app/id1464393669) and others make players tap **on the beat**. That turns away people who feel they have no rhythm. Ours is about **pitch and a line you can see**, at your own pace, so nobody has to keep time.

### Lessons from games that last
| Lesson | From |
|---|---|
| One thing a day, the same for everyone, shared without spoiling it. [Wordle went from 90 players to over 300,000 in two months](https://wikipedia.com/wiki/Wordle) | Wordle |
| Characters and chapters keep people. [Early versions without polish lost them](https://www.wikiwand.com/en/articles/Good_Pizza,_Great_Pizza) | Good Pizza, Great Pizza |
| Doing like things in a row makes speed into planning | [Diner Dash](https://www.gamespot.com/reviews/diner-dash-review/1900-6171988/) |
| Goals that vary by level | [Cooking Frenzy](https://www.levelwinner.com/cooking-frenzy-guide-tips-tricks-strategies-to-clear-levels-quickly-and-become-a-top-chef/) |
| Scarce paid gems are the main complaint | [Cooking Fever](https://splitmetrics.com/apps/cooking-fever-restaurant-game/id714796093) |

No open source project found is worth building on.

**How sure are we that it is unique?** Several searches found tuning puzzles and beat-tapping kitchens, but no serving game where pours are notes. That is a good sign, not proof.

## 2. The singing pour

### How it works
- The line always sits at one of **five heights**, which are five notes: 0.50, 0.58, 0.66, 0.77 and 0.85. The pour slides up in pitch and reaches the note exactly at the line.
- The five notes always sound good together, so the player may serve the three windows **in any order** and it still makes music.
- The background tune leaves gaps that the player's pours fill.

| Result | What is heard |
|---|---|
| Perfect | A clear bell on the note |
| Good | The same note, a little breathy |
| Too full or spilled | A sour slide, never harsh |
| Streak | The band joins one by one: hand drum, flute, strings, singer's hum |
| Rush | The whole band plays the chorus |

Lose the streak and the band goes quiet, then waits to come back. Nobody is scolded: the wish to hear them again does the work.

### It must work in silence
Many people play on a bus with the sound off. The line, the Perfect band and the ring stay exactly as they are. Add a ribbon of light that waves with the tune, and passengers who sway when the band plays. **Sound may help the player, but is never needed.**

### Why it might fail, and how we will know
| Risk | Check |
|---|---|
| Five fixed heights become boring or too easy | Compare with today's free line heights |
| It sounds messy | Three people listen for five minutes. Anyone who reaches for mute counts as a fail |
| Nobody notices | Ask "what was different?" At least half should mention music |

**Build a two-day trial first**, on Nilavur only. Ten people play both versions. Go on only if at least seven prefer the singing one. If not, drop it and keep the rest of this plan, which works without it.

## 3. New pours, one per station

All are hold and release, and all are musical ideas you can also see. Each station teaches its pour alone, then mixes in the earlier ones.

| Station | Pour | How it plays | Starting numbers |
|---|---|---|---|
| Nilavur 1-5 | **One note** | Stop at the line | |
| Jaipur 6-12 | **Two notes** | Two lines: spice, then milk. Stop at each | Lines at 0.50 or lower, and 0.77 or 0.85. A third of glasses. 1.5x tip |
| Mumbai 13-20 | **Duet** | Two people side by side. Serve both within 4 seconds and the notes ring as a pair | +10 coins, about every sixth arrival |
| Istanbul 21-28 | **Bend** | A curved glass: tea rises slowly where it is wide, fast at the waist | 0.7x to 1.4x speed. Half the glasses |
| London 29-36 | **Echo** | One long hold fills a glass, then a second beside it. Let go once at each line | A quarter of arrivals |
| Tokyo 37+ | **By ear** | The line fades, but its note keeps softly ringing. Match it | Visible for 1.2 seconds, zone +0.01. With sound off the line stays, faintly |

Pour by ear is the moment nobody else has: by then the player has heard the five notes for thirty trains and **discovers they can do it**.

## 4. Lives on the line

Cafés with regulars exist, usually told through long talks. Ours tells whole lives in glances, on a passing train. Serve someone well and **they come back changed**. No choices, no talk, no reading during play.

| Who | You see, over the journey |
|---|---|
| **The student** | Asleep over books, train 2. Exam day, 9. New doctor's coat, 23. Brings the grandmother along, 36 |
| **Two strangers** | Seated apart, 13. Your first duet, 16. **The wedding train is theirs**, 20. A baby, 39 |
| **The guard** | A laugh you hear before you see him, 6. Last day at work, 12. Rides as a passenger, 28 |
| **The sailor** | Hums a tune, 14. Has forgotten the end of it, 24. You give it back, 34 |
| **The letter writer** | Always posting a letter, 21. Holding a reply, 30. The writer and the reader meet at your stall, 38 |
| **The busker** | Plays alone outside, 7. With a drummer, 18. Leads the band on the last train |

- A miss costs nothing. They ride again on the next train until served.
- Each visit adds a photo to the stall wall, which becomes the album.
- This reuses the character art: the same person with new clothes.

**The last train (42).** All twelve travellers and every regular ride together. One window opens at a time and each glass is the next note of the finished song. It cannot be failed: a missed note is played by the band. The ending words stay as they are, and now they are true in the player's hands: he gave the song away in pieces so that someone would have to gather everyone to hear it.

## 5. What our own numbers say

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

## 6. Balance changes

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
| Beginner route to 3 stars | none | Goals in section 8 | Skill is one route, not the only one |
| Happy tip: served in the first half of patience | none | +3 coins | Makes who you serve first matter, without punishing |
| Perfect streak tip | none | +1 coin per Perfect in a row, up to +5 | The streak only feeds Rush today |
| Last-second glass on red | none | Double tip | A thrilling finish |
| Top end of difficulty | stops at train 15 | Keep. Add new kinds of pour instead | Point 5 above |

## 7. Why people will want one more train

Pull, not pressure. Each point is a reason to go on that still lets people stop happily.

| Pull | How |
|---|---|
| **An unfinished tune** | Results play the station's song with your missing notes left silent |
| **A quick restart** | Next train is one tap, and moving again within three seconds |
| **A glimpse ahead** | Results show who is on the next train as a shadow at the window |
| **Getting better** | The gold line, then playing by ear |
| **Surprise** | Something small and new on most trains: a visitor, a goat on the platform, rain, a shooting star |
| **Things to finish** | 12 pages, 21 photos, 6 songs |
| **Someone to tell** | The song of the day |
| **A place to rest** | After five trains, Meera pours herself a glass and the stall closes for a tea break. Playing on takes one tap |

Never: energy, gems, streaks that reset, countdown offers, sad faces for leaving, or random paid boxes.

### Song of the day
One short train, the same for everyone that day, about 45 seconds. Afterwards the player can copy a small result:

```
Chai Rush, song 27
🔔🔔🎵🔔💧🔔🎵🔔  6 in tune
```

A bell is Perfect, a note is Good, a drop is a miss. No account, no server: the date picks the train. Missing a day costs nothing.

## 8. Three goals per train

Shown as pictures while the train arrives. A missed goal costs nothing.

| Slot | Kind | Examples | Aim for beginners |
|---|---|---|---|
| Easy | Volume | Serve 10. Serve 2 grandmothers | 90% |
| Medium | Care | No spills. Nobody leaves. Shoo the monkey | 60% |
| Hard | Music | Full band. 6 Perfects. One duet | 25% |

Reward: 30, 50 and 80 coins the first time only. These rates and rewards are guesses to check in the simulator.

## 9. Journey

Something new on most trains. Bold is a new pour.

| Train | New | Train | New |
|---|---|---|---|
| 1 | Tutorial, the first note | 21 | **Bend.** Letter writer |
| 2 | Student, page 1 | 22 | Page 7 |
| 3 | Man in a hurry, monkey | 23-24 | Student as doctor. Sailor again |
| 4 | Page 2 | 25 | Night train with duets |
| 5 | Wedding train. First full song | 26 | Page 8 |
| 6 | **Two notes.** Guard | 27-28 | Mixed. Guard rides again |
| 7 | Page 3, busker | 29 | **Echo** |
| 8-9 | Student's exam day | 30 | Page 9, monsoon, a reply |
| 10 | Night train, page 4 | 31-33 | Mixed |
| 11-12 | Mixed. Guard's last day | 34-36 | Page 10. Sailor. Student and grandmother |
| 13 | **Duet.** Two strangers | 37 | **By ear** |
| 14 | Page 5, sailor | 38 | Page 11. The letter meets its reader |
| 15 | Monsoon | 39-40 | The baby. Mixed |
| 16-17 | The strangers' duet | 41 | Page 12 |
| 18-19 | Page 6, busker and drummer | 42 | **The last train, the whole song** |
| 20 | **Their** wedding train | 43+ | Endless express, song of the day |

A map on the title screen shows the line. Replay any train for missing goals, for half coins.

**After the ending, coins buy station decorations:** 30 items, about 40,000 coins in all, five per station. Each adds a sound to that station's tune as well as a look, such as wind chimes or a fountain.

## 10. Order of work

Size includes art, text and tests: S small, M medium, L large.

| Step | Contents | Size | Go on if |
|---|---|---|---|
| **0** | Five-person playtest, real phones, current game online | S, needs you | People ask for another go |
| **1** | Balance: stars, tips | S | Simulation matches section 6 |
| **2** | **Singing pour trial** on Nilavur | S | 7 of 10 prefer it |
| **3** | Singing pour and band everywhere, two notes, duet | L | More players reach train 13 |
| **4** | Song of the day, results that play your tune, quick restart | M | People share it. More return next day |
| **5** | Lives on the line, album, the last train | L | More players reach the ending |
| **6** | Goals, map, decorations | M | |
| **7** | Bend, echo, by ear, endless express | L | |
| **8** | Festival trains with festival songs: Pongal, Diwali, Eid, Christmas, New Year | M each | |

**If time is short,** steps 1 to 4 alone make a game people can describe in one sentence.

### Left out, and why
| Idea | Why |
|---|---|
| Mixing ingredients with buttons | Breaks the one-thumb rule, and others do it well |
| Milk foam that settles (in version 1) | Judging after release feels unfair next to a note you hit |
| Tapping on the beat | Common, and shuts people out |
| Online leaderboards | Needs a server and invites cheating |
| Long conversations | Slow for this game. Glances suit a passing train |

### How we measure
[The middle mobile game keeps about 22% of players the next day, and the top quarter near 30%](https://www.gameanalytics.com/reports/2026-mobile-pc-gaming-benchmarks). Our gate of 25% is a fair stretch, more so on the web. New events, with no personal data: `daily_song` (stars), `goal_done` (train, slot), `life_moment` (who, step), and `sound` (on or off), which tells us how many players can hear the idea at all.

## 11. For the owner to decide
1. **The name.** "Chai Rush" is close to "Chaiwala Rush", and "rush" no longer says what is special. A name about the song would stand apart, for example "Chai Rush: Song of the Stall". Check stores and the trade mark register before choosing.
2. **Real musicians.** The trial can use built-in sounds. If it works, a few recorded instruments would lift it a lot. That costs money or a favour, and needs written permission.
3. **When to start.** Recommended: steps 1 and 2 together, while you run step 0.
