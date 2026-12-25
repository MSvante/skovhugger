# ADR-0001: Store finished games in a Cloudflare Worker + D1, compute stats in the app

- Status: Accepted
- Date: 2026-12-25

## Context

Until 2026-12-25 the app was one static `index.html` on GitHub Pages with no backend: a game lived in `localStorage` on the phone that kept score, and was gone after "Nyt spil". The user wanted finished games kept, with statistics across **all** games, including games kept on other phones. That needs shared storage reachable over HTTPS from a public GitHub Pages page, by phones that are not on the owner's Tailscale network.

Constraints: the owner's Supabase free plan already has its two active projects in use, so a third project is not possible. Free hosting is preferred, and so is little to operate.

## Decision

- A **Cloudflare Worker** (`worker/src/index.js`) with one **D1** table (`worker/schema.sql`), deployed as `skovhugger-api` at `https://skovhugger-api.skovhugger-api.workers.dev`.
- The API is two calls: `GET /games` and `PUT /games/:id`. The Worker validates the game's shape and stores the **full game record** (`teams`, `roundUp`, `turns`, `finishedAt`) as JSON.
- **All statistics are computed in the app** by replaying stored games with the same `compute()` used for a live game. The database has no derived columns.
- Phones send through a `localStorage` outbox, so a game finished offline is sent later.

## Options considered

- **Cloudflare Worker + D1 (chosen):** free plan far above need (100,000 requests a day, 5 GB). It never pauses, has no project limit, has 7-day point-in-time restore (Time Travel), and doesn't depend on the NUC. Cons: there is no generated API or row-level security, so the Worker (about 100 lines) is code to maintain. It needs a Cloudflare account, and `wrangler login` fails on the NUC (see Consequences).
- **A third Supabase project:** a ready REST API, row-level security and a good table editor. It lost because both free project slots are taken. Free projects also pause after 7 days without traffic, which is likely for a darts app played now and then.
- **A `skovhugger` schema inside an existing Supabase project:** least new setup. It lost because it mixes an unrelated app into another project, and the Opskrifter repo's CI replays migrations against prod.
- **PocketBase on the NUC, exposed with Tailscale Funnel:** self-hosted and covered by the existing backups. Funnel makes it public, so phones need no Tailscale. The user chose Cloudflare instead. The NUC is already a single point of failure for Home Assistant and Zigbee, and this would add another public service to it.

## Consequences

- New stats need no migration: they're new code over the same records.
- **Stored games are replayed with today's `ROUNDS`.** Changing round order or the turn format would mis-score every stored game unless games get a format version. The Worker's validation (team/player limits, 10 turns per player, turn formats) must change together with the app's rules.
- Every `GET` returns all games (capped at 5000). That's fine for years at this pace. Paging or `?since=` would be needed long before the cap.
- Deploys use an API token in `~/.config/cloudflare-skovhugger.env` on the NUC. `wrangler login` can't finish there: its OAuth callback goes to `localhost:8976` on whichever device runs the browser.
- Revisit if Cloudflare's free plan changes, or if the app needs live (multi-phone) games, which this design doesn't cover.
