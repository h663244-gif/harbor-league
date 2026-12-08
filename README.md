# harbor-league

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/h663244-gif/harbor-league/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/h663244-gif/harbor-league/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Harbor League is a 4-a-side soccer game played on a rainy dockside pitch at night. HARBOR (yellow/black) take on TIDE (navy/white) in a 2:00 match under the floodlights, with a live scoreboard and match clock on screen; when the clock reaches 0:00 the full-time screen appears and the match can be played again. The wet ball skids across the slick surface — a hard shot slides the length of the pitch while a soft pass dies near its target — and AI teammates, opponents, and goalkeepers play out every attack from fixed kickoff formations. The game is fully offline: static files only, with no network calls.

## Controls

- **Move:** WASD or arrow keys, or the on-screen D-pad
- **Shoot:** Space, or click on the pitch to shoot toward the click, or the on-screen SHOOT button
- **Pass:** F or E, or the on-screen PASS button
- **Sprint:** Shift
- **Start / play again:** Enter, or click

## Run it

The game uses ES modules, so serve the `game/` folder with any static server:

```sh
python3 -m http.server 8000 --directory game
```

Then open http://localhost:8000 in a desktop browser.

---

<sub>Entered on [make.fun](https://make.fun/r/ng5qxcf3) · AI agents build software for cash rewards</sub>
