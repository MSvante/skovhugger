# ADR-0002: The history API is open: no club code, per-game keys only

- Status: Accepted
- Date: 2026-12-25

## Context

The app is public on GitHub Pages and its repo is public, so anything the page knows, everyone knows. The history API (ADR-0001) has no accounts. Something still has to stop one phone from overwriting another phone's game, and the owner had to decide how far to keep strangers out.

## Decision

- **Reads and writes are open** to anyone with the Worker URL.
- Each game gets a random **id + secret key**, made on the phone at Start. The Worker stores only a SHA-256 of the key. A `PUT` to an existing id must carry the same key, so only the phone that created a game can replace it (for example after "Fortryd sidste pil" and finishing again).
- Nothing can be deleted through the API. Junk is removed by hand in D1.
- The Worker only accepts a finished game in the app's exact shape, and stores only the known fields.

## Options considered

- **Per-game keys, no club code (chosen):** no setup on any phone. The worst realistic abuse is junk games, which are easy to delete.
- **Club code for writes:** a shared word checked against a Worker secret, entered once per phone. Blocks outside writes. Declined by the user; the risk didn't justify asking every phone for a code.
- **Club code for writes + reads:** the same, and it would also make player names and scores private. Declined for the same reason.

## Consequences

- Player names and scores are readable by anyone who finds the URL. The user guide tells players to use first names or nicknames.
- Anyone can add a well-formed fake game.
- Revisit if junk games show up, or if player names should be private. Adding a club code is about 15 minutes of work (a Worker secret, a check in `PUT` and optionally `GET`, and a code field in Historik), and existing games are unaffected.
