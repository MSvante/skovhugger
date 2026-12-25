# Development

## Run it locally

There is nothing to build. Open the file:

```bash
xdg-open index.html        # Linux; on macOS: open index.html
```

`file://` works: the only requests are to the history API, which allows any origin. To try it on a phone on the same network, serve the folder:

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
| saved once | a finished game is PUT once, not again on reload; after undo + finishing again it is PUT under the same id |
| offline | with the API down the game waits in the outbox, and is sent on the next page load |
| history | game list, an old game's table, a player card and the player board, plus the back navigation |

The tests never touch the network: `fakeApi()` in `tests/smoke.mjs` answers `GET/PUT …workers.dev/games` in-process, like `worker/src/index.js`. `page.api.games` holds what was saved, and `page.api.down = true` simulates being offline.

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

The repo also contains `docs/`, `tests/`, `worker/` and `package.json`. Pages publishes them as static files, which is harmless. `node_modules/` is git-ignored.

Phones may hold the old page for a short while. A reload fixes it.

## The history backend (`worker/`)

A Cloudflare Worker with one D1 database. Code and API: [architecture.md → History](architecture.md#history-the-cloud-part).

```bash
cd worker
npm install                                   # once: installs wrangler
npm run db:local && npm run dev               # local Worker + local D1 on http://127.0.0.1:8787
```

Point a browser at the local Worker by running this in the app's console, then reload:

```js
localStorage.setItem("skovhugger.api", "http://127.0.0.1:8787")    // removeItem(...) to go back
```

Production: **https://skovhugger-api.skovhugger-api.workers.dev**, D1 database `skovhugger` (Western Europe), first deployed 2026-12-25.

**Auth:** wrangler needs either `npx wrangler login` (browser OAuth with a callback to `localhost:8976`, so the browser must run on the same machine as wrangler) or an API token in `CLOUDFLARE_API_TOKEN` (dashboard → My Profile → API Tokens → template *Edit Cloudflare Workers* + *Account · D1 · Edit*). On the NUC the token is in `~/.config/cloudflare-skovhugger.env`; load it with `set -a && . ~/.config/cloudflare-skovhugger.env && set +a`.

### First deploy (done once, kept for a rebuild)

```bash
cd worker
npx wrangler login                            # or export CLOUDFLARE_API_TOKEN
npx wrangler d1 create skovhugger             # prints a database_id: put it in wrangler.toml
npm run db:remote                             # creates the table
npm run deploy                                # prints https://skovhugger-api.<account>.workers.dev
```

Then set `API` in `index.html` to that URL and push.

### Later changes

- Worker code: `cd worker && npm run deploy`. Deploy the Worker **before** pushing an app change that depends on it.
- Schema: add the change to `schema.sql` as an idempotent statement and run `npm run db:remote`.
- Data: the D1 console in the Cloudflare dashboard, or `npx wrangler d1 execute skovhugger --remote --command "SELECT ..."`. To remove a junk game: `DELETE FROM games WHERE id = '...'`.
- Restore: D1 Time Travel can roll the database back to any minute in the last 7 days on the free plan (`npx wrangler d1 time-travel restore skovhugger --timestamp=...`).

Free-plan limits (100,000 Worker requests a day, 5 GB D1) are far above what this app uses.

### Imported games

The 5 games from 2026-12-25 (Leif Svante vs Markus) were imported from the Google Sheet "Skovhugger - Kirkeve" (tab `25/12`). The sheet holds only running team totals per round, so:

- ids are `kirkeve-2026-12-25-1` … `-5`; finish times were set to 18:00–20:00 local, 30 minutes apart (the sheet has no times),
- each round is stored as one **turn total** (a plain number, the oldest turn format `turnValue()` reads), worked out from the difference between round totals. A drop counts as a halving.
- Game 4 is stored as Leif Svante 18 – 2 Markus, while the sheet says 20. The sheet's 144 → 77 in round 20 isn't possible under the rules, so it became a halving (72). The user chose to keep the sheet's numbers wherever the rules allow.

Their per-game keys aren't kept. To change one of these games, edit the row in D1 directly (`wrangler d1 execute … --command "UPDATE games SET data = … WHERE id = …"`).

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

- **Keep it one file.** No build step, no dependencies at runtime. A static `index.html` is the deployment. The Worker is the one exception, and it stays one file too.
- UI text is **Danish**. Code, comments, commit messages and docs are **English**.
- Plain DOM and template strings. Escape user text with `esc()`.
- New colours go into `:root` tokens, and red is reserved (see [design.md](design.md#the-one-idea)).
- Commits: imperative summary line, then the "why" in the body.
