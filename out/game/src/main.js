// Tidewarden Tactics — entry point: wires battle, renderer, HUD, input, and the
// Scourge AI into a running game, including the victory/defeat overlays and the
// ?shot= deterministic states used to capture the entry's screenshots.

import { Battle } from './game.js';
import { makeRenderer } from './render.js';
import { buildHud } from './ui.js';
import { bindInput } from './input.js';
import { sfx } from './sfx.js';
import { planScourgeTurn, executePlan } from './ai.js';
import { livingUnits } from './units.js';
import { attackable } from './grid.js';
import { pushLog } from './log.js';

const canvas = document.getElementById('game');
const hudRoot = document.getElementById('hud');

const battle = new Battle(Number(new URLSearchParams(location.search).get('map') ?? 0));
const renderer = makeRenderer(canvas);
renderer.resize(battle);
const api = {
  selectUnit(id) {
    battle.select(id);
    if (battle.selected === id) sfx.select();
  },
  clickTile(x, y) {
    if (battle.phase !== 'warden') return;
    const sel = battle.selected ? battle.byId(battle.selected) : null;
    if (battle.mode === 'ability') {
      const target = livingUnits(battle.units).find((u) => u.x === x && u.y === y) ?? null;
      if (battle.useAbility(target, x, y)) sfx.ability();
      battle.clearSelection();
      return;
    }
    if (sel) {
      // Attack an enemy if the tile is a legal target.
      const foe = livingUnits(battle.units).find((u) => u.x === x && u.y === y && u.team === 'scourge');
      if (foe && !sel.acted) {
        const a = battle.attackMap?.get(`${x},${y}`);
        if (a && (sel.range === 1 || a.los)) {
          battle.attackTile(x, y);
          sfx.hit();
          return;
        }
      }
      if (battle.moveTo(x, y)) sfx.move();
      return;
    }
    const friendly = battle.wardenUnits().find((u) => u.x === x && u.y === y);
    if (friendly) api.selectUnit(friendly.id);
  },
  abilityMode() {
    if (!battle.selected) return;
    const u = battle.byId(battle.selected);
    if (u.acted || u.cooldown > 0) return;
    battle.mode = 'ability';
    battle.abilityMap = attackable(battle.terrainAt, battle.units, u, u.x, u.y, u.range + 1);
    if (u.cls === 'vanguard') {
      // Bulwark targets self: resolve immediately.
      battle.useAbility(u, u.x, u.y);
      sfx.ability();
    }
  },
  cancelAbility() { battle.clearSelection(); },
  attackModeHint() { battle.mode = 'move'; },
  endTurn() {
    if (battle.phase !== 'warden') return;
    battle.endWardenPhase();
    runScourge();
  },
};

function runScourge() {
  const plan = planScourgeTurn(battle);
  executePlan(battle, plan, () => {
    if (battle.phase === 'over') return finish();
    battle.finishScourgePhase();
    if (battle.phase === 'over') finish();
  });
}

let overlay = null;
function finish() {
  if (battle.result === 'win') sfx.win(); else sfx.lose();
  showOverlay();
}

function showOverlay() {
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.className = 'overlay';
    hudRoot.appendChild(overlay);
    overlay.addEventListener('click', () => {
      const last = battle.result === 'win';
      if (last && battle.nextMap()) { overlay.remove(); overlay = null; }
      else { location.reload(); }
    });
  }
  const won = battle.result === 'win';
  const hasNext = won && battle.mapIndex + 1 < 3;
  overlay.innerHTML = `<div class="panel ${won ? 'good' : 'bad'}">
    <h2>${won ? 'The Tide Recedes' : 'The Shore Is Lost'}</h2>
    <p>${won ? (hasNext ? 'Next: the next stretch of coast awaits.' : 'All three maps held. The wardens stand.') : 'The Scourge breaks through — try a different plan.'}</p>
    <button>${won ? (hasNext ? 'Next Map →' : 'Play Again') : 'Retry'}</button>
  </div>`;
}

bindInput(canvas, battle, api);
const hud = buildHud(hudRoot, battle, api);

// ---- Screenshot harness (?shot=…): deterministic states, no waiting. ----
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  const seed = Number(params.get('seed') ?? 1);
  // Seed "randomness" is already deterministic per map; shape a scene per shot name.
  if (shot === 'start') {
    battle.banner.t = 0;
    pushLog(battle, 'A fresh tide rolls in. Three wardens, four foes.');
    battle.select(battle.wardenUnits()[0].id);
  } else if (shot === 'play') {
    battle.banner.t = 0;
    // Stage a mid-fight tableau: the vanguard holds the flats against a wounded Driftclaw,
    // the Tidecaller covers from the grass, hover previews the strike.
    const v = battle.wardenUnits()[0];
    const foe = battle.scourgeUnits()[0];
    v.x = foe.x + 1; v.y = foe.y;
    foe.hp = Math.max(6, foe.hp - 8);
    battle.select(v.id);
    battle.hover = { x: foe.x, y: foe.y };
    pushLog(battle, 'Vanguard braces on the flats; Driftclaw is wounded.');
    pushLog(battle, 'Hover preview: Vanguard strikes the Driftclaw.');
  } else if (shot === 'end') {
    battle.banner.t = 0;
    // Force a near-victory tableau: drop every foe to 1-3 HP so the end is visible.
    for (const s of battle.scourgeUnits()) s.hp = Math.max(1, Math.min(3, s.hp));
    for (const w of battle.wardenUnits()) w.hp = Math.min(w.maxHp, w.hp + 4);
    const st = battle.wardenUnits()[2];
    const last = battle.scourgeUnits()[0];
    if (last) {
      st.x = last.x + 1; st.y = last.y;
      battle.select(st.id);
      battle.hover = { x: last.x, y: last.y };
      pushLog(battle, 'The last Scourge wavers — one strike ends it.');
    } else {
      battle.select(st.id);
    }
  }
}

let frames = 0;
function loop() {
  renderer.frame(battle);
  hud.update();
  frames++;
  requestAnimationFrame(loop);
}
loop();

// The status line for assistive tech.
const status = document.getElementById('status');
setInterval(() => {
  status.textContent = `${battle.def.name}, round ${battle.turn + 1}, ${battle.phase === 'warden' ? 'your move' : 'Scourge moving'}`;
}, 1000);
