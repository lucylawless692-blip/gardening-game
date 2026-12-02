# gardening-game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/lucylawless692-blip/gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/lucylawless692-blip/gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**SUNPATCH** — an original garden-tending game played over one season of twelve days. You work twelve soil beds with three tools in hand: seed packets from your sack, a watering can, and harvest gloves. Four crops grow on four different schedules — a Pip Radish is ready tomorrow, a Sunpetal takes two days, an Ember Pepper three (and pays double in its prime picking window), and a thirsty Moonmelon four — and they only grow while their soil is wet, so the moisture you leave in a bed at dusk carries into the next day. Pick blooms before they wilt, shoo the snails and aphids that come to nibble, meet each day's harvest quota, and watch the season calendar for fair days that double a crop's price. Miss a quota or let a crop die and a sun burns out; lose all five and the garden rests. Everything is drawn and sounded in code — canvas vector art for every growth stage and fully synthesised WebAudio — so the game is a handful of static files with no assets and no network requests.

## Run it

```sh
node serve.ts          # serves game/ at http://localhost:8080 — open it in desktop Chrome
# or hand the entry in (writes game/, screenshots/ and dossier.json to the output dir):
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
