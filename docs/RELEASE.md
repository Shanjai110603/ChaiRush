# Putting Chai Rush on the website

The game is a folder of plain files. It works in any folder and needs no server code.

## 1. Build and copy

```bash
npm ci
```

```bash
npm run build
```

Copy everything inside `dist/` to `/games/chai-rush/` on the website. For a React site that is usually `public/games/chai-rush/` in the website's repository.

Then check:

- `https://www.springwebsolutions.in/games/chai-rush/` opens the game, not the website's own "not found" page. If the site sends every address to its app, add an exception for `/games/`.
- The address ends in a slash. Without it, pictures are looked for in the wrong folder. Redirect `/games/chai-rush` to `/games/chai-rush/` if the host does not already.
- `.svg` files are served compressed (gzip or Brotli). Most hosts do this already.

Add a card to the games page. `share.png` (1200x630) can be its picture.

If the address changes, update the four `springwebsolutions.in` links in `index.html`.

## 2. Analytics

The game reports five events, but only when the page has Google Analytics. Without it nothing is sent. To turn it on, paste the site's own Google tag into the `<head>` of `index.html` before building.

| Event | Data |
|---|---|
| `game_start` | `player`: new or returning |
| `tutorial_done` | `seconds` |
| `train_complete` | `train`, `served`, `perfects` |
| `upgrade_bought` | `upgrade`, `level` |
| `page_found` | `page` |

Use the same consent banner as the rest of the site, if it has one.

### Line for the privacy policy

A draft. Have whoever looks after the policy check it.

> Our games save your progress in your own browser. If analytics are on, we record simple play events, such as a level finished, to improve the game. We do not collect names, email addresses or anything you type.

## 3. Before announcing it

- [ ] A fluent Tamil speaker and a fluent Hindi speaker read `src/i18n/ta.json` and `src/i18n/hi.json`
- [ ] Play on a real budget Android phone and an iPhone: smooth, sound starts, nothing cut off
- [ ] Five people play with no explanation. They should pour within 10 seconds and ask for another go
- [ ] Share the link in WhatsApp and check the picture and title

## 4. Measuring (Phase 7)

Wait for at least 300 new players, then compare with the gate in `PLAN.md`:

| Gate | How to work it out |
|---|---|
| 80% finish the tutorial | players with `tutorial_done` / players with `game_start` where `player` is new |
| 50% finish train 3 | players with `train_complete` where `train` is 3 / the same new players |
| 25% return the next day | day 1 in the Analytics retention report |

In Google Analytics, register `player`, `train`, `served`, `perfects`, `upgrade`, `level`, `page` and `seconds` as custom dimensions or metrics first. They are not recorded in reports until then.
