// Tidewarden Tactics — game state machine: turns, actions, combat resolution,
// abilities, and the win/lose check. The UI and AI drive it through this API.

import { ACTION_POINTS_MESSAGE_MS } from './config.js';
import { dist, makeTerrainAt, parseRows, reachable, pathTo, attackable, inBounds } from './grid.js';
import { livingUnits, makeUnit, unitAt, spawnFromMap, effectiveGuard } from './units.js';
import { CAMPAIGN } from './config.js';
import { pushLog } from './log.js';

export class Battle {
  constructor(mapIndex = 0) {
    this.mapIndex = mapIndex;
    this.loadMap(mapIndex);
  }

  loadMap(i) {
    const def = CAMPAIGN[i];
    this.def = def;
    this.grid = parseRows(def.rows);
    this.terrainAt = makeTerrainAt(this.grid);
    this.units = spawnFromMap(def);
    this.turn = 0;                 // full round counter
    this.phase = 'warden';         // 'warden' | 'scourge' | 'over'
    this.result = null;            // 'win' | 'lose'
    this.selected = null;          // selected unit id
    this.hover = null;             // {x,y}
    this.reach = null;             // Map from grid.reachable for selected unit
    this.attackMap = null;         // Map from grid.attackable for selected unit
    this.mode = 'move';            // 'move' | 'ability' | 'anim'
    this.fx = [];                  // transient effects {kind,x,y,t,text}
    this.log = [];
    this.banner = { text: `${def.name} — ${def.goal}`, t: 3.5 };
    this.beginRound(true);
  }

  parseGrid(def) {
    return parseRows(def.rows);
  }

  beginRound(first = false) {
    if (!first) this.turn++;
    for (const u of this.units) {
      if (u.team === 'warden') { u.moveLeft = u.move; u.acted = false; }
      if (u.cooldown > 0) u.cooldown--;
      if (u.braced > 0 && u.team === 'warden' && !first) u.braced--;
    }
    this.phase = 'warden';
    if (!first) pushLog(this, `— Round ${this.turn + 1}: Tidewardens —`);
  }

  wardenUnits() { return livingUnits(this.units).filter((u) => u.team === 'warden'); }
  scourgeUnits() { return livingUnits(this.units).filter((u) => u.team === 'scourge'); }

  occupied(exceptId = -1) {
    const m = new Map();
    for (const u of livingUnits(this.units)) if (u.id !== exceptId) m.set(`${u.x},${u.y}`, u);
    return m;
  }

  byId(id) { return this.units.find((u) => u.id === id) ?? null; }

  select(id) {
    const u = this.byId(id);
    if (!u || u.team !== 'warden' || u.acted) { this.clearSelection(); return; }
    this.selected = id;
    this.mode = 'move';
    const occ = this.occupied(id);
    this.reach = reachable(this.terrainAt, occ, u.x, u.y, u.moveLeft);
    this.attackMap = attackable(this.terrainAt, this.units, u, u.x, u.y, u.range);
  }

  clearSelection() {
    this.selected = null;
    this.reach = null;
    this.attackMap = null;
    this.mode = 'move';
  }

  /** Warden player moves the selected unit to (tx,ty) — a tile in this.reach. */
  moveTo(tx, ty) {
    const u = this.byId(this.selected);
    if (!u || !this.reach) return false;
    const path = pathTo(this.reach, tx, ty);
    if (!path) return false;
    let cost = 0;
    for (const p of path) cost += this.terrainAt(p.x, p.y).cost;
    if (cost > u.moveLeft) return false;
    u.x = tx; u.y = ty;
    u.moveLeft -= cost;
    this.reach = reachable(this.terrainAt, this.occupied(u.id), u.x, u.y, u.moveLeft);
    this.attackMap = attackable(this.terrainAt, this.units, u, u.x, u.y, u.range);
    pushLog(this, `${u.name} moves to the ${this.terrainAt(tx, ty).name.toLowerCase()}.`);
    return true;
  }

  /** Preview damage of attacker `a` striking defender `d` (used for UI and resolution). */
  previewStrike(a, d) {
    const terrainDef = this.terrainAt(d.x, d.y)?.defense ?? 0;
    let dmg = Math.max(1, a.might - effectiveGuard(d) - Math.round(terrainDef / 5));
    // Tide slows and soaks: attackers on shallows strike 1 weaker.
    if (this.terrainAt(a.x, a.y)?.name === 'Shallows') dmg = Math.max(1, dmg - 1);
    return dmg;
  }

  applyDamage(target, dmg, why) {
    target.hp = Math.max(0, target.hp - dmg);
    target.flash = 0.4;
    this.fx.push({ kind: 'text', x: target.x, y: target.y, text: `-${dmg}`, t: 1.0, color: '#ffd76e' });
    if (target.hp <= 0) {
      pushLog(this, `${target.name} falls — ${why}.`);
      this.fx.push({ kind: 'sink', x: target.x, y: target.y, t: 0.8, unit: target });
    } else {
      pushLog(this, `${target.name} takes ${dmg} — ${why}.`);
    }
  }

  strike(attacker, defender) {
    if (dist(attacker.x, attacker.y, defender.x, defender.y) > attacker.range) return false;
    const dmg = this.previewStrike(attacker, defender);
    this.fx.push({ kind: 'slash', x: defender.x, y: defender.y, t: 0.35 });
    this.applyDamage(defender, dmg, `${attacker.name} strikes`);
    // Bulwark retaliation: a braced vanguard bites back.
    if (defender.braced > 0 && defender.hp > 0 && dist(attacker.x, attacker.y, defender.x, defender.y) <= 1) {
      this.applyDamage(attacker, 3, 'Bulwark spikes');
    }
    return true;
  }

  useAbility(targetUnitOrNull, tx, ty) {
    const u = this.byId(this.selected);
    if (!u || u.acted || u.cooldown > 0) return false;
    const ok = this.castAbility(u, targetUnitOrNull, tx, ty);
    if (ok) {
      u.acted = true;
      u.cooldown = 2;
      this.endUnitTurn(u);
    }
    return ok;
  }

  castAbility(u, target, tx, ty) {
    const rng = u.range + 1; // abilities reach 1 further than weapons
    switch (u.cls) {
      case 'vanguard': {
        if (target !== u) return false;
        u.braced = 2;
        this.fx.push({ kind: 'shield', x: u.x, y: u.y, t: 0.6 });
        pushLog(this, `${u.name} braces behind the shield (Bulwark).`);
        return true;
      }
      case 'tidecaller': {
        if (!target || target.team === u.team) return false;
        const d = dist(u.x, u.y, target.x, target.y);
        if (d > 4) return false;
        // Pull 2 tiles toward the caller, stopping before occupied/blocked tiles.
        const occ = this.occupied(target.id);
        for (let step = 0; step < 2; step++) {
          const dx = Math.sign(u.x - target.x), dy = Math.sign(u.y - target.y);
          const nx = target.x + dx, ny = target.y + dy;
          if ((dx !== 0 && nx === u.x && target.y === u.y) || (dy !== 0 && ny === u.y && target.x === u.x)) break;
          if (!inBounds(nx, ny) || occ.has(`${nx},${ny}`)) break;
          const t = this.terrainAt(nx, ny);
          if (!t || !t.walk) break;
          target.x = nx; target.y = ny;
          occ.set(`${nx},${ny}`, target);
        }
        this.fx.push({ kind: 'pull', x: target.x, y: target.y, t: 0.5 });
        const dmg = Math.max(1, 3 - effectiveGuard(target) + 3);
        this.applyDamage(target, Math.min(dmg, 4), 'dragged through the undertow');
        pushLog(this, `${u.name} drags ${target.name} into the undertow.`);
        return true;
      }
      case 'striker': {
        if (!target || target.team === u.team) return false;
        if (dist(u.x, u.y, target.x, target.y) > 3) return false;
        // Lunge adjacent to the target, then hit for double might.
        const adj = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        let landed = null;
        for (const [dx, dy] of adj) {
          const nx = target.x + dx, ny = target.y + dy;
          const t = this.terrainAt(nx, ny);
          if (t && t.walk && !unitAt(livingUnits(this.units), nx, ny)) { landed = { nx, ny }; break; }
        }
        if (!landed) return false;
        u.x = landed.nx; u.y = landed.ny;
        this.fx.push({ kind: 'lunge', x: target.x, y: target.y, t: 0.4 });
        this.applyDamage(target, u.might * 2 - effectiveGuard(target), 'Riptide Lunge');
        pushLog(this, `${u.name} lunges like a riptide!`);
        return true;
      }
      default:
        return false;
    }
  }

  /** Warden attack action from the UI (selected unit, clicked enemy tile). */
  attackTile(tx, ty) {
    const u = this.byId(this.selected);
    if (!u || u.acted) return false;
    const target = unitAt(livingUnits(this.units), tx, ty);
    if (!target || target.team === u.team) return false;
    const atk = this.attackMap?.get(`${tx},${ty}`);
    if (!atk || (u.range > 1 && !atk.los)) return false;
    this.strike(u, target);
    u.acted = true;
    this.endUnitTurn(u);
    return true;
  }

  endUnitTurn(u) {
    this.clearSelection();
    this.checkEnd();
    if (this.phase === 'over') return;
    const remaining = this.wardenUnits().filter((w) => !w.acted || w.moveLeft > 0);
    if (remaining.length === 0) this.startScourgePhase();
  }

  endWardenPhase() {
    // Force-finish: any unspent wardens keep their position but yield the turn.
    for (const w of this.wardenUnits()) w.acted = true;
    this.startScourgePhase();
  }

  startScourgePhase() {
    this.phase = 'scourge';
    this.clearSelection();
    pushLog(this, '— The Scourge surges —');
  }

  finishScourgePhase() {
    this.checkEnd();
    if (this.phase === 'over') return;
    this.beginRound();
  }

  checkEnd() {
    if (this.scourgeUnits().length === 0) {
      this.phase = 'over'; this.result = 'win';
      pushLog(this, 'The cove is clear. Victory!');
    } else if (this.wardenUnits().length === 0) {
      this.phase = 'over'; this.result = 'lose';
      pushLog(this, 'The tide takes the shore. Defeat.');
    }
  }

  nextMap() {
    if (this.mapIndex + 1 < CAMPAIGN.length) {
      this.loadMap(this.mapIndex + 1);
      return true;
    }
    return false;
  }
}
