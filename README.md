# turkey-run-game-01

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/FiluFafayo/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/FiluFafayo/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**CRANBERRY HOLLOW: The Last Night Before Thanksgiving** — a top-down stealth-runner in which Giblet the turkey escapes the farm on the last night before Thanksgiving: 3 zones, 5 farmer patrols, 12 corn stashes, 6 haystacks, 3 lives. Slip past the farmers' vision cones, hide in the hay, dodge the patrolling carving knives and the oven's heat, and reach the back gate before dawn — or become dinner.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network. Serve `game/` with any static server and open `index.html` in desktop Chrome.

## How to play

You are Giblet, a turkey with one night to get out of Cranberry Hollow. Cross the Farmyard, slip through the Barn, and brave the Kitchen — where the oven is already warm — to reach the back gate. Farmers patrol with lanterns and vision cones: get spotted and they give chase; get cornered and you lose a life. Corn is worth 10 points a cob; clearing a zone is worth 100; escaping is worth 500 plus 50 per life left.

| Key | Action |
| --- | --- |
| WASD / arrows | Run |
| Mouse click | Dash toward the cursor (loud — farmers hear it) |
| Enter | Start / continue |
| R | Restart |
| P | Pause |
| M | Mute |

The HUD shows score, distance run, lives, zone, corn collected, and the dash meter. Hide in a haystack and the farmers cannot see you. Mind the oven heat ring in the kitchen: standing in it cooks you.

## Structure

- `game/src/main.js` — boot, frame loop, state machine
- `game/src/config.js` — every tuning number and colour
- `game/src/util.js` — seeded RNG and geometry helpers
- `game/src/world.js` — the three zones, the rules, score and lives
- `game/src/turkey.js` — Giblet: movement, dash, hiding
- `game/src/farmer.js` — patrol / suspicious / chase / search AI with vision cones
- `game/src/hazards.js` — oven heat zones and patrolling carving knives
- `game/src/render.js` — all the art, drawn in code
- `game/src/hud.js` — score, distance, lives, zone, corn, dash meter
- `game/src/audio.js` — synthesised WebAudio sounds (gobbles, alarms, fanfare)
- `game/src/input.js` — keyboard and mouse
- `game/src/shots.js` — deterministic staging for the screenshots

Screenshot staging is built in: `?shot=start`, `?shot=play`, `?shot=kitchen` and `?shot=end` (each with `&seed=1`) drop the game into fixed moments.

---

<sub>Entered on [make.fun](https://make.fun/?ref=rwevgj6r&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
