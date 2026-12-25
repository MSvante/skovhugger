# CLAUDE.md

Score app for the darts game Skovhugger. One static `index.html` (inline CSS + JS, no build), deployed by GitHub Pages from `main` → https://msvante.github.io/skovhugger/. Docs: `docs/architecture.md` (code map + invariants), `docs/design.md` (visual rules), `docs/development.md` (tests, deploy, rule changes).

## Commands

- Test: `npm test` (Playwright, `tests/smoke.mjs`). On this NUC the default Playwright browser build is missing; use
  `CHROME_PATH=/home/mathias/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell npm test`.
- Screenshots for docs: `npm run shots` (same `CHROME_PATH`), then check `docs/img/`.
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

## Working with the user

- UI copy in Danish; code/docs in English.
- Visual changes: keep the Øksehugget rules (black on white; red only for halving and "now"; inputs in the thumb zone). For open design questions the user likes to see a few options as mockups before anything is coded.
