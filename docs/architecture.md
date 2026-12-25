# Architecture

The app is in [`index.html`](../index.html), about 860 lines. The only other code is the small game-history backend in [`worker/`](../worker) (see [History](#history-the-cloud-part)). This document maps that file: what each part does, the data model, and the rules the code relies on. Line numbers are left out on purpose because they drift. Search for the names given here instead.

## File layout

```
index.html
├── <head>
│   ├── meta viewport (viewport-fit=cover for the iPhone notch), theme-color
│   ├── favicon: inline SVG, an "S" with a red slash
│   └── <style>        all CSS: design tokens, setup, game, chop animation, table, end
├── <body><main>
│   ├── <section id="setup">   team columns, rounding toggle, Start, rules strip + list
│   ├── <section id="game">    topbar, round strip, hero (score + chop), standings, pad, table
│   ├── <section id="menu">    resume / restart / new
│   ├── <section id="end">     winner, final standings, save status, table, undo/again/new/history
│   ├── <section id="history"> Logbogen (game list) and Tavlen (player board), as two tabs
│   ├── <section id="hgame">   one old game: winner, standings, table, players
│   ├── <section id="player">  Spillerkortet: one player's stats
│   └── <datalist>s            name suggestions for the setup inputs
├── <div id="toast">           short error messages (only used by Start validation)
└── <script>                   all logic, "use strict", no modules
```

Only one `<section>` is visible at a time. `show(id)` toggles the `.hidden` class and records the current view in the `view` variable.

## Constants

```js
ROUNDS     // 10 entries, in play order. Each: { key, label, num } or { key, label, type }
           //   num rounds: 15 16 17 18 19 20            -> round.num set
           //   type rounds: "double" "triple" "41" "bull" -> round.type set
           //   key   = short label for the strip (15, D, T, 41, B)
           //   label = long label for tables and the "who" line (Dobbelt, Tripel, Bullseye)
STORE      // "skovhugger.v1", the localStorage key
MIN_TEAMS = 2, MAX_TEAMS = 4, MAX_PLAYERS = 4
```

`ROUNDS` and the limits are the only places the game's shape is defined. See [development.md](development.md#changing-the-rules) for what else must change with them.

## State

There are four module-level variables:

| Variable | Type | Meaning |
|---|---|---|
| `S` | object | The persistent game, shape below |
| `cur` | `number[]` | Points of the darts already entered in the **current, unfinished** turn (0–2 entries) |
| `justDone` | boolean | Set by `endTurn()`. Tells the next render to play the chop animation if that turn caused a halving. Cleared right after. |
| `view` | string | Which section is visible: `setup`, `game`, `menu` or `end` |

### `S`, the saved game

```js
{
  teams: [ { name: "Brænde-Bent", players: ["Mathias", "Anne Sofie"] }, ... ],  // 2..4 teams, 1..4 players
  roundUp: true,        // halving rounds up (Math.ceil) or down (Math.floor)
  turns: null | [...],  // null = no game running (setup screen); array = game in progress or finished
  // history fields, see "History" below:
  gid, gkey,            // random game id + secret key, made at Start and Restart
  finishedAt,           // ISO time the game first finished
  sentSig               // JSON of [teams, roundUp, turns] last put in the outbox, so a re-render doesn't send twice
}
```

`S.turns` is the **only game record**. It is an append-only list of finished turns, in throwing order. Totals, the current round, whose turn it is, who is leading and the final result are not stored; they are **recomputed from `S.turns` on every render** (see `compute()`). This is what makes undo trivial and saved games consistent.

### Turn format

One entry in `S.turns` per player-turn. In the current format, a turn is an **array of points per dart**:

| Round | Example turn | Meaning |
|---|---|---|
| 17 | `[51, 0, 17]` | T17, miss, single 17 = 68 points |
| Double | `[40, 50, 0]` | D20, inner bull, miss = 90 |
| Bull | `[25, 0, 0]` | outer bull = 25 |
| 41 | `[41]` or `[0]` | made 41 / didn't: one element, not three |

The app records the **points** a dart scored, not which segment it hit. In the number rounds, a dart outside the target is recorded as `0`.

### Backward compatibility (`turnValue`)

Earlier versions of the app stored turns in two other shapes, and a saved game from any version still loads:

| Shape | Era | Read as |
|---|---|---|
| `68` (a number) | First version: one tap per turn | the turn total |
| `[{n:17,m:3}, {n:0,m:1}, ...]` | Dart-by-dart with segment and multiplier | scored by `oldDartPoints(round, darts)`, which re-applies the round's hit rule |
| `[51, 0, 17]` | Current | sum |

`turnValue(t, r)` hides this from the rest of the code. **Always read a turn through `turnValue`**; never sum `S.turns[i]` directly.

### Persistence

- `save()` writes `JSON.stringify({ ...S, cur })` to `localStorage[STORE]`. It is called after **every** state change: each keystroke in setup, each dart, undo, start, restart, new game.
- `load()` parses it and pulls `cur` back out into its own variable. Any parse error is swallowed and the app starts fresh. A corrupt save means a new game, never a crash.
- `cur` is stored, so a game reloaded mid-turn resumes on the right dart.
- **Declaration order matters.** `cur` and `justDone` are declared with `let` *before* `let S = load() || ...`, because `load()` assigns `cur`. With the order reversed, `load()` throws a temporal-dead-zone error, the `catch` swallows it, and **every reload silently loses the game**. This happened once (fixed in `88075e9`). Nothing in the code warns about it, so keep the order.

### Boot sequence

At the bottom of the script:

1. Repair the loaded teams: pad to `MIN_TEAMS`, and give every empty team one player.
2. Sync the rounding checkbox with `S.roundUp`.
3. If `S.turns` is set, render the game, which switches itself to the end screen if the game is finished. Otherwise, show setup.
4. `flush()` sends any games still in the outbox, and `loadHistory()` fetches the history in the background to fill the name suggestions.

## The scoring engine

### `order()`: the throwing sequence

```js
for each round r: for each team ti: for each player pi: push { r, ti, pi }
```

This gives the full list of every turn in the game, `ROUNDS.length × Σ players` long. Turn `i` in `S.turns` belongs to `order()[i]`. **Whose turn it is now** is simply `order()[S.turns.length]`.

Because the sequence comes from the current teams, changing teams mid-game would reassign every recorded turn. The UI prevents this: teams can only be edited on the setup screen, and Start always clears `S.turns`.

### `compute()`: replaying the game

`compute()` is the heart of the app and is called on every render. It replays `S.turns` and returns:

| Field | Meaning |
|---|---|
| `seq` | `order()` |
| `done` | `S.turns.length`, the number of finished turns |
| `finished` | `done >= seq.length` |
| `roundPts[ti][r]` | Points team `ti` has scored so far in round `r`, including a round still under way |
| `totals[ti]` | Team total after all **closed** rounds |
| `hist[ti][r]` | Present only once team `ti`'s round `r` is **closed**: `{ pts, halved, total, before, at, ti }` |
| `last` | The `hist` entry with the highest `at`: the most recently closed team-round |

How it works:

1. Sum every turn into `roundPts[ti][r]` via `turnValue`.
2. Walk rounds in order, and teams within each round. A team-round is **closed** when the turn of that team's **last player** in that round has been recorded (`at < done`, where `at` is that turn's index in `seq`).
3. For a closed team-round: if `pts === 0` it is a halving, `total = ceil(before/2)` or `floor(before/2)` depending on `S.roundUp`. Otherwise `total = before + pts`.

`hist[ti][r].at` is used to ask "did the turn just entered close a round, and was it a halving?" (`c.last.at === c.done - 1 && c.last.halved`). That drives the chop animation and the double vibration.

`order(g)`, `compute(g)`, `rowsHTML(c, ti, g)` and `tableHTML(c, r, ti, g)` take a game object, defaulting to `S`. The history screens pass old games through the same functions, so an old game is scored and drawn exactly like a live one.

Cost: O(turns × turns) because of the `findIndex` per team-round, at most 160 × 160. That is negligible, and the simplicity is worth more than caching.

## Rendering

The app has no virtual DOM and no framework. Each view is rebuilt from scratch with `innerHTML` template strings on every change. That is cheap at this size, and it means the screen can never drift from the state.

| Function | Builds |
|---|---|
| `renderSetup()` | Team columns. It sets the grid columns (`repeat(n, minmax(0,1fr))` plus a 34px `+` column while `n < MAX_TEAMS`) and the `--tn` CSS variable for team-name font size (2 teams 24px, 3 teams 19px, 4 teams 17px). |
| `renderGame()` | Everything on the game screen. It hands over to `renderEnd()` when finished. |
| `mineHTML(c, ti)` | The hero: the throwing team's big score, its name, and its gap to the best other team (`Fører med N` / `Lige med X` / `N point efter X`) |
| `chopHTML(c)` | The halving overlay for `c.last`, or `""` if `c.last` isn't a halving from a non-zero score |
| `playChop(html)` | Shows the overlay with the `.anim` class (slash 0.22s, fall 0.75s, result fade), then fades it out after 2.1s. It hides `#mine` meanwhile via `.hero.chopping`. |
| `rowsHTML(c, activeTi)` | Standings sorted by total, with the delta of each team's latest closed round. `activeTi = -1` bolds nobody (used for a draw). |
| `lastText(c)` | The small line about the previous turn, plus the team result if that turn closed a round |
| `renderPad(round)` | The input keys for the current round, and the three dots |
| `tableHTML(c, curR, curTi)` | The round-by-round table. Open rounds show `+N indtil nu` for the current team, or for any team that has points in the current round. |
| `renderEnd(c)` | Winner or draw, final standings, table |

All user text (team and player names) goes through `esc()` before it is put into HTML.

## Input

### Setup

The `#teamsEdit` container uses **event delegation**: one `input` listener and one `click` listener, dispatching on `data-*` attributes:

| Attribute | Action | Guard |
|---|---|---|
| `data-team="ti"` (input) | rename team | |
| `data-player="ti:pi"` (input) | rename player | |
| `data-addteam` | push `{ name: "Hold N", players: [""] }` | `< MAX_TEAMS` |
| `data-rmteam="ti"` | remove team | `> MIN_TEAMS` |
| `data-addplayer="ti"` | push `""` | `< MAX_PLAYERS` |
| `data-rmplayer="ti:pi"` | remove that player (the button always targets the last one) | `> 1` |

The guards are enforced in the handler as well as by hiding the buttons. Inputs are **not** re-rendered on typing, so focus and the caret position survive. Only clicks re-render.

On **Start**, empty team names become `Hold N`, player names are trimmed, and `S.turns = []` starts the game. Empty player names stay `""` in storage; `pname()` shows them as `Spiller N`.

### Game pad

`#padArea` also uses one delegated click listener:

| Key | Attribute | Effect |
|---|---|---|
| Miss / value keys | `data-p="<points>"` | push to `cur`. On the 3rd dart, `endTurn(cur)`. |
| `41` | `data-t="41"` | `endTurn([41])` |
| `Ikke 41` | `data-p="0"` in a 41 round | `endTurn([0])` (detected by checking the current round's type) |

`endTurn(turn)` appends to `S.turns`, clears `cur`, sets `justDone`, saves, vibrates (15ms, or `[30,60,30]` on a halving), and re-renders.

Key values per round, from `renderPad`:

- Number round `n`: `0, n, 2n, 3n`
- Bull: `0, 25, 50`
- Double: `2·1 … 2·20`, plus `50` (Bull), plus `0`
- Triple: `3·1 … 3·20`, plus an empty grid cell, plus `0`

### Undo

`undo()` steps back exactly one dart:

1. If `cur` has darts, pop one.
2. Otherwise pop the last turn from `S.turns`. If it was a current-format 3-dart array, put its first two darts back into `cur`, so the user is back on that player's third dart. Old-format turns and 41 turns are removed whole.
3. Save, re-render, and switch to the game view (this is how **Fortryd sidste pil** on the end screen returns to the game).

There is no redo.

### Menu actions

- `restart()`: `S.turns = []`, keep the teams. It asks `confirm()` only when opened from the menu with turns recorded (not from the end screen).
- `newGame()`: `S.turns = null`, back to setup with the teams still filled in. It asks `confirm()` from the menu.

## History: the cloud part

Finished games are stored in a Cloudflare Worker with a D1 (SQLite) database, so stats cover every game, whichever phone kept score ([ADR-0001](adr/0001-cloudflare-worker-d1-for-game-history.md)). Code: [`worker/src/index.js`](../worker/src/index.js), table: [`worker/schema.sql`](../worker/schema.sql). The URL is the `API` constant at the top of the history section of the script (override it per browser with `localStorage["skovhugger.api"]`, used for local development).

### API

| Call | Does |
|---|---|
| `GET /games` | `{ games: [{ id, finishedAt, game }] }`, newest first, at most 5000 |
| `PUT /games/:id` with `{ key, game }` | Creates the game, or replaces it if `key` is the key it was created with (else 403). `game` is `{ teams, roundUp, turns, finishedAt }`. |

There are no accounts. The Worker rejects anything that isn't a **finished** game in the app's shape (2–4 teams, 1–4 players, names ≤ 40 characters, exactly 10 turns per player, turns in one of the three known formats), stores only the known fields, and keeps only a SHA-256 of the key. Nothing can be deleted through the API. CORS is open (`*`): there are no cookies, so CORS isn't a security boundary here.

**No club code, on purpose** ([ADR-0002](adr/0002-open-history-api-without-club-code.md), 2026-12-25): reads and writes are open to anyone with the URL. A shared code checked against a Worker secret (for writes, or writes + reads) was offered and declined: the risk is junk games, which can be deleted in the D1 console. Revisit if junk shows up or player names should be private.

### Saving a game

1. **Start** and **Restart** call `newGameId()`: a fresh random `S.gid` and secret `S.gkey`.
2. `renderEnd()` calls `recordGame()`. If `[teams, roundUp, turns]` differs from `S.sentSig`, it writes `{ key, game }` into the **outbox** (`localStorage["skovhugger.outbox"]`, keyed by game id) and calls `flush()`.
3. `flush()` PUTs every outbox entry. A 2xx or a permanent 4xx removes the entry (unless it was replaced while sending); network errors, 408 and 429 leave it for later. It runs at boot, on the `online` event, and after each finished game.
4. The end screen's `#saveMsg` shows `Gemmer…`, `✓ Gemt i historikken`, `Ikke gemt endnu…` or `Kunne ikke gemmes`.

**Undo after the end** (`Fortryd sidste pil`) and finishing again changes `turns`, so the game is sent again under the **same id and key** and replaces the stored row. Restart makes a new id, so the next game is a new row. A game in progress from before this feature has no `gid`; `recordGame()` makes one when it finishes.

### Reading the history

`loadHistory()` GETs `/games`, caches the result in `localStorage["skovhugger.history"]` (used when offline, marked "offline" in the header), adds any outbox games on top (shown as "ikke sendt endnu"), and turns each record into an *info* with `gameInfo()`: `{ id, g, c: compute(g), at, top, halvings, pending }`.

`stats(infos)` replays every game, oldest first, and returns per player:

| Stat | Definition |
|---|---|
| identity | name trimmed and lower-cased (`pkey`). The display name is the latest spelling. **Unnamed players are left out.** |
| `games`, `wins` | a win is a **sole** first place; a draw counts for nobody |
| snit/tur | points ÷ turns, via `turnValue()` |
| blanke | turns that scored 0, as % of turns |
| per round | turns, points and blank turns per round; the card marks the round with the highest blank rate in red |
| rammer 41 | 41-round turns that scored 41, as % |
| bedste makker | teammate with the best win rate together (ties: more games) |
| flest sejre i træk | longest run of wins, in time order |

plus records across the filtered games: highest team total, best single turn, most halvings in one game. The board's chips filter by time: all, 30 days, or the last 12 hours ("I aften").

Name suggestions at setup (`refreshNames()`) come from the same data, so typing "be" offers "Bent" and the same person keeps one row on the board.

### Navigation

`go(id)` pushes the current view on `navStack` and shows `id`; every `‹ Tilbage` button (`data-back`) calls `back()`, which pops it. The history screens open from setup (`Historik ›`), the menu and the end screen.

## CSS structure

- Tokens in `:root`: colours (`--bg --ink --soft --hair --cell --red --green --grey`) and `--cond`, the condensed font stack. See [design.md](design.md) for what each one is for.
- Layout: `main` is at most 600px wide and centred. `.setupscreen` and `.play` are full-height flex columns (`min-height: calc(100svh - safe areas)`), with the bottom block pushed down by `margin-top: auto`. That puts Start and the keypad in the thumb zone on any phone height.
- Safe areas: `body` padding uses `env(safe-area-inset-*)`.
- The chop is pure CSS: two copies of the number clipped by complementary `clip-path` polygons, plus a red bar. Three keyframes: `slash`, `fall`, `fade`.

## Invariants: don't break these

1. `S.turns` contains only **finished** turns; the turn in progress lives in `cur`.
2. Turn `i` belongs to `order()[i]`. Anything that changes teams must reset `S.turns`.
3. Read turns only through `turnValue()`.
4. Declare `cur` and `justDone` before `S`.
5. Escape every user string with `esc()`.
6. Call `save()` after every state mutation.
7. The storage key stays `skovhugger.v1` unless you also migrate old saves. A new key orphans every saved game.
8. Changing `ROUNDS`, the limits or the turn format also changes what the Worker must accept (`worker/src/index.js`) and how **stored** games are read. Old games in D1 are replayed with today's `ROUNDS`, so a new round order would mis-score every stored game unless games carry a format version.
9. Only `recordGame()` writes to the outbox, and only `flush()` sends. Keep the outbox the single path to the server, so offline games are never lost.
