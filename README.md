# Solstice Courier

![make.fun](https://make.fun/badge/best-flight-game-20261220-1200.svg)
![rank](https://make.fun/badge/best-flight-game-20261220-1200/Ya-KARAS/makefun-solstice-courier/rank.svg)
![reward](https://make.fun/badge/best-flight-game-20261220-1200/Ya-KARAS/makefun-solstice-courier/reward.svg)

Entered in the make.fun bounty [Make the best flight game](https://make.fun/bounty/best-flight-game-20261220-1200).

> Eight parcels, one short winter's day, and a little green mail plane that has to be home before the lamps are lit.

You are the dusk mail pilot for eight coastal villages. Thread each golden
ring to drop its parcel — from Harbourmouth up over the pine ridge to
Ridgegate and back down the shore — while your fuel, your airspeed in the
banked turns, and the sinking sun all argue with each other. Villages top
up your tank when you deliver; the lit strip at Home Field is where the
sortie ends, gently, if you judge the approach right.

## Fly her

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No network, no build step.

- **Shift / Ctrl** — throttle up and down
- **Arrow keys or WASD** — pitch and bank
- **Mouse drag** — steer; **wheel** — throttle; **Space** — boost
- **R** — fly the route again after a landing or a snowdrift

## Layout

- `game/` — the playable game: `index.html` plus `src/` modules
  (`world.js` the coast, `flight.js` the aeroplane, `render.js` the
  camera and terrain, `hud.js` the instruments, `main.js` the loop)
- `screenshots/` — three renders of the game itself
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  the output directory and writes `dossier.json` with the kit library in
  `vendor/makefun-game.ts`

MIT licensed; see `LICENSE`.
