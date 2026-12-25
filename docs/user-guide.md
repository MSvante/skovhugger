# User guide

The app is in Danish. This guide gives each Danish label, then what it does. The rules themselves are in [rules.md](rules.md).

**Open it:** https://msvante.github.io/skovhugger/

**Tip:** on iPhone, tap Share → *Add to Home Screen* (*Føj til hjemmeskærm*). This gives the app an icon, but it still runs in the browser and needs the page to be loaded once while online (see [Known limits](#known-limits)).

---

## 1. Setup screen

<img src="img/setup.png" width="260" alt="Setup screen">

The first thing you see when no game is running.

| Element | What it does |
|---|---|
| **Columns** (`Hold 1`, `Hold 2`, …) | One column per team, side by side. The big text field is the team name; the fields under it are the players. Empty names become `Hold N` (team) and `Spiller N` (player). |
| **Dashed +** column on the right | Adds a team (starts with one player). It disappears at 4 teams. |
| **✕** next to `Hold N` | Removes that team. Only shown when there are 3 or more teams, so you can't go below 2. |
| **+ spiller** | Adds a player to that team. Shows `Max 4` when the team is full. |
| **−** | Removes that team's **last** player. Hidden when the team has only one. |
| **Rund op ved halvering (15 → 8)** | On: halving rounds up. Off: rounds down (15 → 7). |
| **Start spil** | Starts the game with these teams. |
| **Runderne** (scroll down) | The 10 rounds as a bar, plus one line of rules per round type. |

Everything you type is saved instantly. Half-filled setups survive a reload too.

## 2. Game screen

<img src="img/game.png" width="260" alt="Game screen">

From top to bottom:

| Element | What it shows |
|---|---|
| **☰ Menu** | Opens the menu (section 4). |
| **Runde x af 10** | The current round. |
| **↺** (top right) | Undo one dart (section 3). |
| **Round bar** `15 16 D 17 …` | Finished rounds in black, the current round in red and underlined, upcoming rounds in grey. |
| **Big number** | The score of the team that is **throwing now**, with its name next to it. Below the name is its position: `Fører med 45` (leading by 45), `Lige med Øksen` (level with Øksen), or `78 point efter Brænde-Bent` (78 points behind Brænde-Bent). |
| **Standings** | All teams, highest score first. The throwing team is in bold. The small text shows what happened in each team's latest finished round: `+64` (scored 64), `½ fra 30` in red (halved from 30), or `ingen hits` (halved from 0). |
| **Last line** (small, grey) | The previous turn, e.g. `Karen miss · Øksen halveret til 15` (Karen missed, Øksen was halved to 15), so you can check what was just entered. |
| **Player name** | Who throws now. On the right, darts entered so far this turn, e.g. `32 · 16` (`–` = miss). Before the first dart it shows the round name. |
| **Keys** | One tap per dart (below). |
| **Three dots** | Which dart you're on: green = current. |

### Entering darts

Tap once per dart. **After the third dart the turn ends by itself** and the next player is up. There is no confirm button.

| Round | Keys |
|---|---|
| 15, 16, 17, 18, 19, 20 | **Miss** · single · double · triple (e.g. for 17: `Miss 17 34 51`) |
| Double | A grid **D1–D20** + **Bull** (= 50), and a wide **Miss** |
| Triple | A grid **T1–T20**, and a wide **Miss** |
| 41 | **Ikke 41** (not 41) or **41**. One tap for the whole turn; no dots. |
| Bull | **Miss · 25 · 50** |

<img src="img/double.png" width="260" alt="The double round's board">

On Android phones the screen buzzes on each tap, with a longer double buzz when a team is halved. iPhones don't support web vibration.

### The chop

<img src="img/chop.png" width="260" alt="Halving animation">

When a team misses a whole round, the big number is replaced for about two seconds. The old score is cut by a red line and its lower half falls away. The team name and new score appear in red. Then the screen fades back to the next team.

## 3. Undo (↺)

- Each tap removes **one dart**.
- If the current player hasn't thrown yet, undo goes back into the **previous player's** turn and removes their third dart. Their first two darts stay, so you only re-enter the last one.
- In the 41 round, undo removes the whole "41" / "Ikke 41" entry.
- A halving is undone with the dart that caused it.
- On the end screen, **Fortryd sidste pil** (undo last dart) takes you back into the game with the final dart removed.
- You can undo all the way back to the first dart. Undo is greyed out when there is nothing left to undo.

## 4. Menu

| Button | What it does |
|---|---|
| **Fortsæt spillet** | Back to the game. |
| **Start forfra med samme hold** | Resets all scores to 0 and starts from round 1 with the same teams. Asks first. |
| **Nyt spil (nye hold)** | Ends the game and returns to setup. Asks first. The current teams and names stay filled in, so you can tweak them instead of retyping. |

Team and player names can only be changed on the setup screen, not during a game.

## 5. End screen

<img src="img/end.png" width="260" alt="End screen">

- **Vinder** (winner) or **Uafgjort** (draw), the winning team's name, and its score.
- Final standings.
- **Runde for runde**: a table with each team's total after every round. Each cell also shows that round's points or `halveret` (halved).
- **✓ Gemt i historikken**: the game has been saved to the shared history. Without a connection it says *Ikke gemt endnu* and is sent the next time the app is opened online.
- Buttons: **Fortryd sidste pil** (undo the last dart), **Spil igen med samme hold** (play again with the same teams), **Nyt spil** (new game), **Historik**.

The same round-by-round table is also available during the game: scroll down below the keys. A cell for a round that is under way shows `+N indtil nu` (N points so far).

## 6. Historik

Open it from **Historik ›** on the setup screen, from the menu or from the end screen. It holds every finished game from every phone.

- **Spil** (Logbogen): all games, newest first. Tap one to see its round-by-round table and who played.
- **Spillere** (Tavlen): one row per player with games, wins, average per turn and blank turns, plus records. Filter by **Altid**, **30 dage** or **I aften** (last 12 hours).
- Tap a player for their card: average per turn, average per round (the red bar is the round they most often miss completely), 41 hit rate, best turn, best teammate and longest winning run.

Players are matched by **name**, so type a name the same way every time. The name fields at setup suggest names from earlier games. Players left as "Spiller 2" are not counted. A draw is not a win.

## Saving and privacy

- The game is saved in your browser after **every tap**, mid-turn darts included. Reloading, locking the phone or closing the tab returns you to exactly where you were.
- Saving is **per browser on one device**. The game does not sync between phones, and a different browser on the same phone starts fresh.
- A game in progress stays on your phone. When a game is **finished**, its teams, player names and scores are sent to the history server. **The history is readable by anyone who knows its address**, so use first names or nicknames.
- There are no accounts and no tracking.
- Clearing the browser's website data for the site deletes the saved game.

## Troubleshooting

| Problem | Fix |
|---|---|
| Entered a wrong dart | ↺ once, then tap the right one. |
| Wrong dart several players ago | ↺ repeatedly back to it, then re-enter the later darts. There is no way to edit a single old dart in place. |
| The app opens the old game, but I want a fresh one | ☰ Menu → **Nyt spil (nye hold)**. |
| A new version doesn't show up | Reload the page. If that doesn't help, close the tab and reopen it. GitHub Pages can take about a minute to publish, and browsers cache for a short while. |
| Long team names are cut off in the 4-team setup | Use shorter names. The team-name text shrinks with more teams, but four columns on a phone are narrow. |

## Known limits

- **Not an installable offline app.** It has no service worker or web app manifest. The page loads quickly and keeps working once loaded, but it needs to be opened online.
- **One device keeps score.** There is no shared or live game across phones.
- **Games can't be deleted from the app.** Ask the owner to remove a test game from the database.
