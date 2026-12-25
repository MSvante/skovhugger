# CLAUDE.md

Score app for the darts game Skovhugger. One static `index.html` (inline CSS + JS, no build), deployed by GitHub Pages from `main` → https://msvante.github.io/skovhugger/. Finished games go to a Cloudflare Worker + D1 in `worker/` (game history + stats). Docs: `docs/architecture.md` (code map + invariants), `docs/design.md` (visual rules), `docs/development.md` (tests, deploy, rule changes).

## Commands

- Test: `npm test` (Playwright, `tests/smoke.mjs`). On this NUC the default Playwright browser build is missing; use
  `CHROME_PATH=/home/mathias/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell npm test`.
- Screenshots for docs: `npm run shots` (same `CHROME_PATH`), then check `docs/img/`.
- Worker: live at https://skovhugger-api.skovhugger-api.workers.dev (D1 `skovhugger`, id in `worker/wrangler.toml`). Local: `cd worker && npm run db:local && npm run dev`. Deploy: `cd worker && set -a && . ~/.config/cloudflare-skovhugger.env && set +a && npx wrangler deploy` (API token, Workers + D1 edit). `wrangler login` does **not** work on this NUC: its OAuth callback goes to `localhost:8976`, which the browser on another device can't reach. Deploy the Worker before pushing app changes that depend on it.
- Deploy check after push: `gh api repos/MSvante/skovhugger/pages/builds/latest --jq '.status+" "+.commit[0:7]'`.

## Git / GitHub

- Remote `git@github.com:MSvante/skovhugger.git`. SSH authenticates as the personal account MSvante. The default `gh` account on this box is the **work** account, so for `gh` calls on this repo run `export GH_TOKEN=$(gh auth token -u MSvante)` first.
- No global git identity: commit with `git -c user.name="Mathias Svante" -c user.email="MSvante@users.noreply.github.com" commit …`.
- Pushing to `main` publishes to the public site immediately.

## Traps

- `let cur` / `let justDone` must stay declared **before** `let S = load()`. Reversed, `load()` hits a TDZ error that its `try/catch` swallows, and saved games silently never restore.
- Turns map to rounds and players by position (`order()[i]`). Changing teams or `ROUNDS` order invalidates saved games.
- Read turns only via `turnValue()`: three historical formats exist in users' localStorage.
- In tests, `data-p` values must exist on the current round's pad, or the click hangs for 30s.
- Stored games in D1 are replayed with today's `ROUNDS`: changing round order or turn format mis-scores history unless games get a format version. The Worker validates the game shape too, so update `worker/src/index.js` with any rule/limit change.
- Only `recordGame()` writes the outbox and only `flush()` sends; keep that single path so offline games aren't lost. Tests fake the API (`fakeApi` in `tests/smoke.mjs`); never let them hit the network.

## Working with the user

- UI copy in Danish; code/docs in English.
- Visual changes: keep the Øksehugget rules (black on white; red only for halving and "now"; inputs in the thumb zone). For open design questions the user likes to see a few options as mockups before anything is coded.
