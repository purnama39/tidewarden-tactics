// Tidewarden Tactics — Scourge AI. Each enemy, best-first:
// 1. attack a target it can already reach this turn,
// 2. else move toward the nearest warden it threatens (prefer low HP / ranged),
// 3. spitters keep 2-3 tiles of distance and shoot.
// Deterministic ordering keeps replays stable for the screenshot harness.

import { dist, attackable } from './grid.js';
import { livingUnits, unitAt } from './units.js';
import { reachable, pathTo, inBounds } from './grid.js';

export function planScourgeTurn(battle) {
  const moves = [];
  for (const e of battle.scourgeUnits()) {
    const occ = battle.occupied(e.id);
    const reach = reachable(battle.terrainAt, occ, e.x, e.y, e.move);
    const wardens = battle.wardenUnits();
    if (wardens.length === 0) break;

    // Best immediate attack from any reachable tile (including staying put).
    let best = null;
    const consider = (fx, fy, target, reachableNow) => {
      const a = attackable(battle.terrainAt, battle.units, e, fx, fy, e.range);
      const hit = a.get(`${target.x},${target.y}`);
      if (!hit || (e.range > 1 && !hit.los)) return;
      const dmg = battle.previewStrike(e, target);
      // Score: kill > damage > reachable-now bonus (do it before walking).
      let score = dmg * 10 + (target.hp <= dmg ? 100 : 0);
      if (reachableNow) score += 5;
      if (!best || score > best.score) best = { score, from: { x: fx, y: fy }, target, dmg };
    };
    for (const key of reach.keys()) {
      const [fx, fy] = key.split(',').map(Number);
      for (const w of wardens) consider(fx, fy, w, `${e.x},${e.y}` === key);
    }

    if (best) {
      moves.push({ kind: 'attack', unit: e, target: best.target, from: best.from });
      continue;
    }

    // Approach: pick the reachable tile minimizing distance to the best victim.
    // Ranged spitters prefer stopping 2-3 tiles out.
    const victim = wardens.slice().sort((a, b) => (a.hp - b.hp) + (dist(e.x, e.y, a.x, a.y) - dist(e.x, e.y, b.x, b.y)) * 0.01)[0];
    let moveBest = null;
    for (const key of reach.keys()) {
      const [fx, fy] = key.split(',').map(Number);
      const d = dist(fx, fy, victim.x, victim.y);
      const inRangeSoon = d <= e.range ? 3 : 0;
      const score = -d * 2 + inRangeSoon;
      if (!moveBest || score > moveBest.score) moveBest = { score, to: { x: fx, y: fy } };
    }
    if (moveBest && (moveBest.to.x !== e.x || moveBest.to.y !== e.y)) {
      moves.push({ kind: 'move', unit: e, to: moveBest.to });
    }
  }
  return moves;
}

export function executePlan(battle, plan, onDone) {
  let i = 0;
  const step = () => {
    if (i >= plan.length || battle.phase === 'over') { onDone(); return; }
    const m = plan[i++];
    if (battle.scourgeUnits().length === 0 || battle.wardenUnits().length === 0) { onDone(); return; }
    if (m.kind === 'move') {
      const occ = battle.occupied(m.unit.id);
      const reach = reachable(battle.terrainAt, occ, m.unit.x, m.unit.y, m.unit.move);
      const path = pathTo(reach, m.to.x, m.to.y);
      if (path) { m.unit.x = m.to.x; m.unit.y = m.to.y; }
    } else if (m.kind === 'attack') {
      // Walk to the planned from-tile first (free within its move), then strike.
      if (m.from && (m.from.x !== m.unit.x || m.from.y !== m.unit.y)) {
        const occ = battle.occupied(m.unit.id);
        const reach = reachable(battle.terrainAt, occ, m.unit.x, m.unit.y, m.unit.move);
        if (reach.has(`${m.from.x},${m.from.y}`)) { m.unit.x = m.from.x; m.unit.y = m.from.y; }
      }
      if (dist(m.unit.x, m.unit.y, m.target.x, m.target.y) <= m.unit.range && m.target.hp > 0) {
        battle.strike(m.unit, m.target);
      }
    }
    battle.checkEnd();
    if (battle.phase === 'over') { onDone(); return; }
    i - 1;
    setTimeout(step, 240);
  };
  step();
}
