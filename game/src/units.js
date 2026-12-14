// Tidewarden Tactics — unit creation and per-unit runtime state.
// A unit carries its class template plus mutable battle state (hp, cooldowns, buffs).

import { CLASSES } from './config.js';

let nextId = 1;

export function makeUnit(clsKey, team, x, y, name) {
  const cls = CLASSES[clsKey];
  return {
    id: nextId++,
    cls: clsKey,
    name: name ?? cls.name,
    team,                       // 'warden' | 'scourge'
    x, y,
    hp: cls.hp,
    maxHp: cls.hp,
    move: cls.move,
    range: cls.range,
    might: cls.might,
    guard: cls.guard,
    ability: cls.ability ?? null,
    abilityDesc: cls.abilityDesc ?? '',
    abilityRange: cls.abilityRange ?? 0,
    moveLeft: cls.move,
    acted: false,               // used its attack or ability this turn
    braced: 0,                  // turns left of Bulwark buff
    cooldown: 0,                // turns left before ability is ready
    facing: team === 'warden' ? -1 : 1,
    flash: 0,                   // hit-flash timer (render)
    bobPhase: Math.random() * Math.PI * 2,
  };
}

export function spawnFromMap(mapDef) {
  const units = [];
  for (const w of mapDef.wardens) units.push(makeUnit(w.cls, 'warden', w.x, w.y));
  for (const s of mapDef.scourge) units.push(makeUnit(s.cls, 'scourge', s.x, s.y));
  return units;
}

export function isAlive(u) { return u.hp > 0; }

export function livingUnits(units) { return units.filter(isAlive); }

export function unitAt(units, x, y) {
  return units.find((u) => isAlive(u) && u.x === x && u.y === y) ?? null;
}

export function effectiveGuard(u) {
  let g = u.guard;
  if (u.braced > 0) g += 8;
  return g;
}

export function defenseAtUnit(terrainAt, u) {
  // Terrain defense bonus applies to the tile the unit stands on.
  const t = terrainAt(u.x, u.y);
  return t ? t.defense : 0;
}
