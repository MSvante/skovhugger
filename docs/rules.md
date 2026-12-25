# Skovhugger: the rules

These are the rules exactly as the app scores them. Where house rules differ, see [Variants the app does not support](#variants-the-app-does-not-support).

## Teams and players

- **2 to 4 teams.** The app won't start with fewer than 2 or allow more than 4.
- **1 to 4 players per team.** Teams may have different sizes. A team of 1 gets three darts per round, and a team of 4 gets twelve. The app doesn't compensate for this, so even the teams out if you want a fair game.

## Turn order

The game has 10 rounds. Within a round, **one whole team throws before the next team starts**:

```
Round 1:  Team 1 player 1 → Team 1 player 2 → … → Team 2 player 1 → … → Team 4 last player
Round 2:  Team 1 player 1 → …
```

Each player throws **three darts** per turn. The order of teams and players is the order on the setup screen.

## The 10 rounds

| # | Round | What counts | Points for a hit |
|---|---|---|---|
| 1 | **15** | Only the 15 segment | single 15 · double 30 · triple 45 |
| 2 | **16** | Only 16 | 16 · 32 · 48 |
| 3 | **Double** (D) | Any double ring, **plus inner bull** | the double's value: D1 = 2 … D20 = 40, inner bull = 50 |
| 4 | **17** | Only 17 | 17 · 34 · 51 |
| 5 | **18** | Only 18 | 18 · 36 · 54 |
| 6 | **Triple** (T) | Any triple ring | the triple's value: T1 = 3 … T20 = 60 |
| 7 | **19** | Only 19 | 19 · 38 · 57 |
| 8 | **20** | Only 20 | 20 · 40 · 60 |
| 9 | **41** | A player's three darts must add up to **exactly 41** | 41, or nothing |
| 10 | **Bull** (B) | Outer or inner bull | outer 25 · inner 50 |

Notes:

- In the number rounds, any other segment scores **0**. Hitting 20 in the 15 round counts as a miss.
- **Inner bull counts as a double** (it is the double of 25). Outer bull is not a triple, so bull scores nothing in the triple round.
- **41 is judged per player, on the whole turn.** Any combination works, e.g. 20 + 20 + 1, T7 + 20 or D10 + 20 + 1. Players check this themselves and the app just records "41" or "not 41". Two players who both make 41 give the team 82.

## Scoring a round

A team's round score is the **sum of every hit by every player on the team**.

Example, 17 round, team of 2: player A throws T17, 17, miss = 68. Player B throws miss, miss, D17 = 34. The team scores **102**.

The round **closes** when the team's last player has thrown. Only then is the round score added to the team's total, or the halving applied.

## Halving (the axe)

If a team's round score is **0**, so that no player on the team hit the target with any dart, the team's total is **halved**:

- **Rounded up** by default: 15 → 8, 1 → 1.
- With *Rund op ved halvering* switched off on the setup screen, it is **rounded down**: 15 → 7, 1 → 0.
- A team on **0** stays on 0. The app shows "ingen hits" ("no hits") rather than "½ fra 0" ("½ from 0").

A single hit by anyone on the team saves the team, even a single 1-point dart.

## Winning

The team with the highest total after round 10 (bull) wins. If two or more teams share the top score, the game is a draw (**Uafgjort**), and the end screen lists all the tied teams.

## Worked example

Two teams of one player each. This is the exact game the automated test plays (`tests/smoke.mjs`):

| Round | Team 1 darts | Team 1 total | Team 2 darts | Team 2 total |
|---|---|---|---|---|
| 15 | 45, 15, miss | **60** | 15, miss, miss | **15** |
| 16 | 32, 16, miss | **108** | miss ×3 → halved, 15 → 8 | **8** |
| D | D20, miss, miss | **148** | D18, D5, miss | **54** |
| 17 | miss ×3 → halved, 148 → 74 | **74** | 51, 17, miss | **122** |
| 18 | 18, 18, 18 | **128** | 36, miss, miss | **158** |
| T | T20, miss, miss | **188** | T19, miss, miss | **215** |
| 19 | 19, miss, miss | **207** | 38, 19, miss | **272** |
| 20 | 20, 20, miss | **247** | miss ×3 → halved, 272 → 136 | **136** |
| 41 | made 41 | **288** | not 41 → halved, 136 → 68 | **68** |
| Bull | 50, 25, miss | **363** | 25, miss, miss | **93** |

Team 1 wins 363 to 93. Team 2 was ahead by 65 after round 19 and then lost it all in two rounds, which is what this game is about.

## Variants the app does not support

These are common house rules that the app doesn't handle. Each would need a code change; see [development.md](development.md#changing-the-rules).

- A different round order, or extra rounds (e.g. 14, or "any treble 20").
- Halving each **player** separately instead of the team.
- 41 counting only with three scoring darts, or "41 or more".
- Bull counting in the triple round.
- Handicaps, or evening out teams of different sizes.
