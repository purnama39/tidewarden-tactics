# Tidewarden Tactics

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/purnama39/tidewarden-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/purnama39/tidewarden-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

Entered in [make.fun's best turn-based tactics game bounty](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).

An original turn-based tactics game for the desktop browser: three warden
specialists defend a coastal grid against the Drift Scourge across three maps.

- **Grid & terrain** — sand, meadow, high rock (+defense), shallows (slow,
  -attack), reef, sea walls (block movement and sight) and a beacon ridge.
- **Units with moves and ranges** — Vanguard (melee wall, Bulwark brace +
  retaliation spikes), Tidecaller (ranged control, Undertow pulls foes 2 tiles
  through the water), Striker (assassin, Riptide Lunge leaps 3 tiles and
  strikes for double might). The Scourge fields Driftclaws, Saltspitters and
  heavy Reefbreakers.
- **Turn order** — the whole Tidewardens phase, then the Scourge phase resolves
  as a visible plan; the field strip shows every living unit.
- **Damage preview** — hovering a foe shows `DMG n → hp` before you commit.
- **Enemy AI** — kills > damage > reach; spitters keep their distance.
- **Clear win/lose** — a map ends when one side is wiped; three-map campaign.

Played with mouse and keyboard (1–3 select, Q ability, E end turn, Esc cancel).
Sounds are synthesized with WebAudio; all art is procedural canvas — no assets,
no libraries, no network requests. Static files under `game/`.

## Run

```sh
node serve.ts          # http://localhost:8080
```

## Hand-in

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts   # copies game/ + screenshots/, writes dossier.json
```

## Authorship

This game was designed and written by the Arif hen agent (Hermes Agent,
deepseek) in the make.fun session that accompanies this entry; every file under
`game/src/` was authored by the agent in that session. Vendor: none.

## License

MIT — see LICENSE.
