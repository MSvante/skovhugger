# 🪓 Skovhugger

Score app for the darts game *Skovhugger* (a team "halve-it"). Play it at **https://msvante.github.io/skovhugger/**.

## Rules

Ten rounds: 15 · 16 · any double · 17 · 18 · any triple · 19 · 20 · 41 · bullseye.

- Teams take turns. Every player on the team throws 3 darts at the round's target.
- The team scores the value of everything that hits the target (D15 = 30, T15 = 45; in the double/triple rounds any double/triple counts at its value).
- 41: a player's three darts must add up to exactly 41 to score 41.
- Bullseye: outer bull 25, inner bull 50.
- If **nobody** on the team hits the target, the team's score is halved (rounded up by default; toggle in setup).
- Highest score after ten rounds wins.

## Tech

One static `index.html`, no build step. The game is saved in `localStorage`, so a reload keeps the game going. Hosted on GitHub Pages from `main`.
