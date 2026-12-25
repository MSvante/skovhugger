# Development

## Run it locally

There is nothing to build. Open the file:

```bash
xdg-open index.html        # Linux; on macOS: open index.html
```

`file://` works because the app makes no requests. To try it on a phone on the same network, serve the folder:

```bash
python3 -m http.server 8000     # then open http://<this-machine's-LAN-IP>:8000 on the phone
```

Saved state is per origin, so `file://`, `localhost:8000` and the GitHub Pages site each keep their own game.

To reset a local game, open the browser console and run `localStorage.removeItem("skovhugger.v1")`, or use Menu → Nyt spil.

## Tests

[`tests/smoke.mjs`](../tests/smoke.mjs) drives the real `index.html` in headless Chromium with Playwright. It is a plain Node script, not a test-runner config.

```bash
npm install                          # once: installs Playwright
npx playwright install chromium      # once: downloads a browser, if none is cached
npm test
```

If Playwright's expected browser build isn't installed but another one is, point it at a binary:

```bash
CHROME_PATH=~/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell npm test
```

What it checks:

| Test | Covers |
|---|---|
| setup limits | starts with 2×2. The add-team column disappears at 4 teams, `+ spiller` at 4 players, `−` at 1 player, and remove-team at 2 teams. |
| full game | a 2×1 game through all 10 rounds ends **363 vs 93** with "Vinder Hold 1". This is the worked example in [rules.md](rules.md#worked-example) and exercises every round type, three halvings and the end screen. |
| round down | with the toggle off, 15 halves to 7 |
| undo | undo steps back into the previous player's turn and restores its first two darts, then removes one more |
| reload | a game reloaded mid-turn resumes on the right player and dart |

Every test also fails on any uncaught page error. Run `npm test` after every change to `index.html`. Expected output ends with `all passed`.

**Writing tests:** tap darts with `page.click('#padArea [data-p="<points>"]')`. The points must exist on the current round's pad: in round 2 there is no `15` key, and the click hangs until the 30s timeout. That timeout almost always means the script's darts don't match the round.

## Screenshots

`docs/img/*.png` are generated, not hand-made:

```bash
npm run shots          # writes docs/img/{setup,game,chop,double,end}.png (390×844 @2x)
```

Re-run this after visible UI changes, so the README and user guide stay true.

## Deploying

GitHub Pages serves `index.html` from the root of `main` in the public repo `MSvante/skovhugger`. There is no Actions workflow; Pages builds on every push.

```bash
git push origin main
# about a minute later:
gh api repos/MSvante/skovhugger/pages/builds/latest --jq '.status + " " + .commit[0:7]'
#   -> "built <sha>" means it is live at https://msvante.github.io/skovhugger/
```

The repo also contains `docs/`, `tests/` and `package.json`. Pages publishes them as static files, which is harmless. `node_modules/` is git-ignored.

Phones may hold the old page for a short while. A reload fixes it.

## Changing the rules

Most changes touch only `ROUNDS`, the limits and the pad. Checklist:

### Limits (teams, players)

1. Change `MIN_TEAMS` / `MAX_TEAMS` / `MAX_PLAYERS`.
2. `renderSetup()` has a font-size table indexed by team count: `["", "", "24px", "19px", "17px"][n]`. Extend it for more than 4 teams, and check that the columns still fit at 390px width. More than 4 columns will probably need a different setup layout.
3. Update the setup subline text (`2–4 hold …`), [rules.md](rules.md), the README and the setup test.

### Round order, or a new number round

1. Edit `ROUNDS`. A number round needs `{ key, label, num }`, and the pad and scoring handle it automatically.
2. The setup rules strip is **static HTML** (`<div class="strip">` under `<h2>Runderne</h2>`), and so is the `ruleslist`. Update both by hand.
3. `renderEnd()` says "efter 10 runder" literally. Change it to `${ROUNDS.length}` if the count changes.
4. **Saved games break** if the order changes, because turns map to rounds by position. Either accept that a game in progress may score wrongly after the update, or change `STORE` and migrate.
5. Update the full-game test, since its dart values are per round.

### A new kind of round

1. Add `{ key, label, type: "yourtype" }` to `ROUNDS`.
2. Add a branch in `renderPad()` that renders keys with `data-p="<points>"`. Points are what the dart scored for the team, and `0` is a miss.
3. If it is judged per turn rather than per dart (like 41), follow the 41 pattern: a `data-t` key, the `endTurn([value])` path in the pad click handler, and `dots = false`.
4. `oldDartPoints()` only matters for very old saves and can ignore new types.

### Scoring changes

- The halving rule is one line in `compute()`: `const halved = pts === 0` and the `Math.ceil`/`Math.floor` after it.
- Per-player halving, or any rule that needs to know *which* segment was hit, needs a richer turn format. Bump the format, extend `turnValue()` to keep reading the old ones, and see the invariants in [architecture.md](architecture.md#invariants-dont-break-these).

## Conventions

- **Keep it one file.** No build step, no dependencies at runtime. A static `index.html` is the deployment.
- UI text is **Danish**. Code, comments, commit messages and docs are **English**.
- Plain DOM and template strings. Escape user text with `esc()`.
- New colours go into `:root` tokens, and red is reserved (see [design.md](design.md#the-one-idea)).
- Commits: imperative summary line, then the "why" in the body.
