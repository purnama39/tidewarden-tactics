// Tidewarden Tactics — grid math: terrain parsing, movement ranges (Dijkstra),
// attack ranges (BFS with walls blocking sight), and line of sight.

import { BOARD_H, BOARD_W, TERRAIN } from './config.js';

export function parseRows(rows) {
  const grid = [];
  for (let y = 0; y < BOARD_H; y++) {
    const line = [];
    for (let x = 0; x < BOARD_W; x++) {
      const ch = rows[y][x] ?? 's';
      const key = { s: 'sand', g: 'grass', r: 'rock', t: 'tide', f: 'reef', w: 'wall', b: 'beacon' }[ch] ?? 'sand';
      line.push(key);
    }
    grid.push(line);
  }
  return grid;
}

export function inBounds(x, y) { return x >= 0 && y >= 0 && x < BOARD_W && y < BOARD_H; }

export function makeTerrainAt(grid) {
  return (x, y) => (inBounds(x, y) ? TERRAIN[grid[y][x]] : null);
}

export function walkable(terrainAt, x, y) {
  const t = terrainAt(x, y);
  return !!t && t.walk;
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/**
 * Movement tiles reachable by `unit` from (sx, sy) with `budget` move points.
 * Returns a Map key "x,y" -> { cost, from } for path reconstruction.
 * Occupied tiles (other units) cannot be entered but can be passed? No —
 * units block: you may not pass through any unit.
 */
export function reachable(terrainAt, occupied, sx, sy, budget) {
  const best = new Map();
  best.set(`${sx},${sy}`, { cost: 0, from: null });
  const frontier = [{ x: sx, y: sy, cost: 0 }];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    const curKey = `${cur.x},${cur.y}`;
    if (best.get(curKey).cost !== cur.cost) continue;
    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBounds(nx, ny)) continue;
      if (occupied.has(`${nx},${ny}`)) continue;
      const t = terrainAt(nx, ny);
      if (!t || !t.walk) continue;
      const nc = cur.cost + t.cost;
      if (nc > budget) continue;
      const key = `${nx},${ny}`;
      const prev = best.get(key);
      if (!prev || nc < prev.cost) {
        best.set(key, { cost: nc, from: curKey });
        frontier.push({ x: nx, y: ny, cost: nc });
      }
    }
  }
  return best;
}

/** Path (array of {x,y} from start-exclusive to target inclusive) from a reachable map. */
export function pathTo(reach, tx, ty) {
  const key = `${tx},${ty}`;
  if (!reach.has(key)) return null;
  const path = [];
  let k = key;
  while (k) {
    const [x, y] = k.split(',').map(Number);
    path.unshift({ x, y });
    k = reach.get(k).from;
  }
  path.shift(); // drop the start tile
  return path;
}

/**
 * Tiles a ranged/melee attack can target from (sx, sy): within `range` by
 * Chebyshev? No — by movement-style 4-direction distance up to `range`, with
 * sea walls and high rocks blocking line of sight for range >= 2.
 * The attacker's own tile counts as range 0 (a unit can hit adjacent foes
 * and, for ranged classes, any tile within range with clear sight).
 */
export function attackable(terrainAt, units, attacker, sx, sy, range) {
  const out = new Map(); // key -> {dist, los}
  if (range <= 0) return out;
  const seen = new Set([`${sx},${sy}`]);
  let ring = [{ x: sx, y: sy, d: 0 }];
  while (ring.length) {
    const next = [];
    for (const cell of ring) {
      if (cell.d >= range) continue;
      for (const [dx, dy] of DIRS) {
        const nx = cell.x + dx, ny = cell.y + dy;
        const key = `${nx},${ny}`;
        if (!inBounds(nx, ny) || seen.has(key)) continue;
        seen.add(key);
        const d = cell.d + 1;
        // A wall or rock tile blocks sight beyond it (units still stand on rocks).
        const t = terrainAt(nx, ny);
        const blocksSight = t && (nx !== sx || ny !== sy) && t.cost >= 2 && t.name === 'Sea Wall';
        out.set(key, { dist: d, los: !blocksSight });
        if (!blocksSight) next.push({ x: nx, y: ny, d });
      }
    }
    ring = next;
  }
  return out;
}

/** Manhattan distance helper used everywhere for ranges. */
export function dist(ax, ay, bx, by) { return Math.abs(ax - bx) + Math.abs(ay - by); }
