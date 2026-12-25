# Design

The design is called *Øksehugget* ("the axe chop"). This document covers the visual system and the reasons behind it, so later changes keep its logic instead of drifting back to a generic scoreboard.

## The one idea

> Plain black on white. All the drama is spent on the one moment the game is about: a team misses and its score is chopped.

Most of the time the app is a quiet sheet: black numbers on off-white, thin rules, no colour. Red appears in only a few places, and they all mean the axe or "now":

- the slash and the new score in the chop animation,
- `½ fra N` / `ingen hits` in the standings, `halveret` in the table, and `halveret til N` in the last-turn line,
- the current round in the round strip,
- the text on the **Miss** key, which is the dart that might lead to a chop,
- in the history: blank-turn rates of 15% or more, a player's worst round (most blank turns), "most halvings" in the records, and a final score that ended in a halving.

If you add something red, it should be about halving or about "now". Anything else stays black, grey or green.

## Tokens

| Token | Value | Used for |
|---|---|---|
| `--bg` | `#fbfbfa` | Page background, a warm off-white (also `theme-color`) |
| `--ink` | `#111` | Text, rules, number keys, primary button |
| `--soft` | `#7a7a78` | Secondary text, labels, deltas |
| `--hair` | `#e4e4e2` | Hairline separators, input underlines |
| `--cell` | `#ececea` | Keys in the double/triple board |
| `--red` | `#d3241a` | Halving and "now" (above) |
| `--green` | `#2a9d4a` | The current-dart dot, and the ✓ in "Gemt i historikken" |
| `--grey` | `#cfcfcd` | Inactive dots, the fallen half in the chop, the dashed add-team column |
| `--cond` | DIN Condensed → DIN Alternate → Roboto Condensed → Arial Narrow → Helvetica Neue | All numbers and headlines |

Typography: the system UI font (`-apple-system`, Segoe UI, Roboto) for body text, and condensed bold (`.cond` or the `--cond` stack) for anything that is a score, a round or a name you read from across the room. No web fonts are loaded. On iPhone, DIN Condensed is built in. On other platforms it falls back, and wide names may be cut off (see Known issues).

## Layout principles

1. **Thumb zone.** On the game screen, everything you tap is at the bottom: the last-turn line, the player name, the keys and the dots. Everything you *read* is at the top. Setup does the same with Start. Both screens are full-height flex columns, so this holds on any phone height.
2. **One tap per dart.** Each key is the *finished result* of a dart (`51`, not "triple" then "17"). In the number rounds that is four keys. The double and triple rounds are the only place a grid is needed. The turn ends by itself after the third dart, so there is no confirm button.
3. **Miss is the biggest key.** In number rounds it takes 3 of 6 flex units. It is the most common dart and the one you must not miss-tap.
4. **The throwing team is the hero.** The biggest number on screen is always the score of the team that is throwing now, with its gap to the leader next to it in quieter text. The ranked standings below hold everything else.
5. **Feedback where you look.** The result of the previous turn appears in a small line just above the keys, next to the player name, not in a toast. An earlier toast covered the undo button.
6. **Undo is an icon in a fixed spot**, top right (circle with an arrow), 44px tap target. Because it steps back one dart at a time, a wrong tap costs one tap to fix.
7. **Teams side by side at setup.** Teams are rivals, so they stand head to head as columns. Adding a team adds a column. The rules are shown as the game's own round strip plus one line per round type, not hidden in a fold-out.

## The chop animation

Built entirely in CSS (`.chop` in the stylesheet, `playChop()` in the script):

1. The team's **old** score is drawn huge, twice: one copy clipped to the top part, one to the bottom part, split along a diagonal.
2. A red bar draws across the number from the left (0.22s).
3. The bottom half drops and rotates slightly while greying out (0.75s, starting at 0.2s).
4. The team name and the **new** score fade in at the right, in red (from 0.75s).
5. After 2.1s the overlay fades out (0.35s) and the normal hero comes back, showing the next team.

It plays only right after the turn that caused the halving (`justDone`), never on reload or undo. It doesn't play when the team was already on 0, because there is nothing to chop. Android also gets a double vibration (`[30, 60, 30]`).

## Decision history

All on 2026-12-25, in order. Commits are in `main`.

| Step | Change | Why |
|---|---|---|
| 1 | First version (`8575c65`): one tap per **turn**, team cards | A working baseline |
| 2 | Limits: max 4 teams × 4 players, min 2 teams × 1 player (`d3a371f`, `88075e9`) | The user's requirements. Also fixed the bug where saved games never restored (see architecture.md, Persistence). |
| 3 | "Ruler" design (`441d327`): scores as lengths on a shared folding-ruler scale, halving as a cut-off ghost | The first push away from a generic scoreboard |
| 4 | Removed the big target number, the "Hold N" label, round points and the "kun x tæller" hint (`9a03a86`) | User: too much on screen |
| 5 | One tap per turn with finished-result buttons, controls in the thumb zone (`83bc8a2`) | User: "the big boxes… you have to tap the phone that much, it feels clunky" |
| 6 | Five concepts shown as mockups: **Brændestabel** (a log pile), **Holdfarven** (full-screen team colour), **Øksehugget** (plain plus one dramatic event), **Andele** (share-of-total strips), **Stillingen** (the safe card list) | User: keep the layout, rework colours and concept, show options before coding |
| 7 | **Øksehugget** chosen and built (`bf9ecf4`), with per-dart input (`Miss n 2n 3n`), three dots with the current dart in green, and the circle-arrow undo icon | User picked concept 3 and specified the keys, the dots and the undo icon |
| 8 | Always show the throwing team's score, plus its gap to the lead (`969daa8`) | User request |
| 9 | Setup redesign (`199f3b4`): side-by-side team columns, dashed add-team column, Start at the bottom, rules as the round strip plus a list | User: "do something about the landing page + the teams page" → "just the setup" |
| 10 | Game history in the cloud: three mockups (**Logbogen** game list, **Tavlen** player board, **Spillerkortet** player card), all three built as one feature. Backend: Cloudflare Worker + D1 | User: "store historical games", with stats across all games from any phone. Supabase was ruled out (both free project slots in use); Cloudflare chosen over a NUC-hosted PocketBase |

Rejected along the way:

- **A chop effect on the title** "Skovhugger": unreadable, reverted.
- **A toast for turn feedback**: it covered the undo button, so it was replaced by the last-turn line.
- **A ✕ next to every player** at setup: with 4 columns the names had no room. Replaced by one `−` per team that removes the last player.

## Known issues

- Without DIN Condensed (most non-Apple devices), long team names are cut off in the 4-team setup and in the hero. Use short names, or add a self-hosted condensed font if this matters.
- The 7-column double/triple board has 46px-tall keys. They are fine for thumbs but denser than the other rounds.
