# 🌊 Arus Rimba 🏮

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/fajartmtm/arus-rimba/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/fajartmtm/arus-rimba/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

Entry for the make.fun bounty [Make the best open world game](https://make.fun/bounty/best-open-world-game-20261224-0000).

Open-world archipelago game set among Indonesian river islands: a floating market,
an old lighthouse, mangrove forest, a stilt village and a volcano. Sail or walk
between five landmarks, follow the buoyed routes, collect festival lanterns,
help the villagers through a six-stage quest chain, fend off crocodiles and
river pirates, and relight the Festival Arus.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` with any static file server and open `game/index.html`.
The game runs fully offline; Three.js is vendored at `game/vendor/three.min.js`.

## Controls

| Key | Action |
| --- | --- |
| WASD / arrows | Move / sail |
| Mouse drag + wheel | Camera orbit + zoom |
| Shift | Sprint / fast sail |
| Space | Jump |
| E | Talk, board/leave boat, light the lighthouse |
| F / click | Swing paddle (combat) |
| M | Big map |
| H | Help |

## World & systems

- Five landmarks with signs, a minimap and big map drawn from the same terrain
  height function as the 3D world, compass, and a golden quest marker.
- Six-stage quest chain with NPC dialogue (Nenek Sari, Pak Bimo, Laras,
  Kepala Desa Darto), 12 collectible lanterns, crocodile and pirate-boat combat,
  health/stamina, day–night cycle with rotating lighthouse beam, rain weather,
  volcano smoke, fireworks finale, and generated WebAudio music/sound.

## Layout

- `game/index.html`, `game/style.css` — page and HUD
- `game/src/config.js` — landmarks, terrain height, NPC/lantern data
- `game/src/world.js` — terrain, sea, sky, vegetation, landmarks
- `game/src/actors.js` — player, boat, NPCs, crocodiles, pirates, particles
- `game/src/quests.js` — quest chain and dialogue
- `game/src/hud.js` — minimap/big map, compass, quest panel, dialogue UI
- `game/src/audio.js` — generated music and sound effects
- `game/src/main.js` — state, input, movement, camera, combat, main loop
- `main.ts` + `vendor/makefun-game.ts` — make.fun hand-in (writes `dossier.json`)
- `screenshots/` — four staged scenes (`?shot=1..4`), first is the cover

## Hand-in check

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
