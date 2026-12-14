// Tidewarden Tactics — canvas renderer: board, terrain, overlays, units, fx.
// Everything is drawn procedurally (no image assets) so the game ships as pure code.

import { TILE, BOARD_W, BOARD_H } from './config.js';
import { livingUnits } from './units.js';

const TEAM_COLORS = {
  warden: { body: '#3fa7d6', dark: '#2b6f95', trim: '#e8f4fa' },
  scourge: { body: '#c96a3f', dark: '#8a4326', trim: '#f7e2d4' },
};

export function makeRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let time = 0;

  function resize(battle) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = BOARD_W * TILE + 32, h = BOARD_H * TILE + 32;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawTintRect(x, y, color, alpha) {
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha;
    ctx.fillRect(x * TILE + 16, y * TILE + 16, TILE, TILE);
    ctx.globalAlpha = 1;
  }

  function drawTile(battle, x, y) {
    const t = battle.terrainAt(x, y);
    const px = x * TILE + 16, py = y * TILE + 16;
    if (!t) return;
    ctx.fillStyle = t.color;
    ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = t.accent;
    // Texture strokes per terrain kind — cheap and readable.
    if (t.name === 'Shallows' || t.name === 'Reef') {
      const wave = Math.sin(time * 2 + x * 0.9 + y * 1.3) * 3;
      ctx.fillRect(px + 8, py + 24 + wave, TILE - 24, 4);
      ctx.fillRect(px + 20, py + 42 + wave, TILE - 34, 4);
      if (t.name === 'Reef') { ctx.fillRect(px + 30, py + 14, 8, 8); }
    } else if (t.name === 'High Rock') {
      ctx.fillRect(px + 10, py + 40, 18, 14);
      ctx.fillRect(px + 34, py + 30, 20, 24);
    } else if (t.name === 'Sea Wall') {
      ctx.fillRect(px, py + 8, TILE, 10);
      ctx.fillRect(px, py + 30, TILE, 10);
      ctx.fillRect(px, py + 52, TILE, 10);
    } else {
      ctx.fillRect(px + 12, py + 14, 6, 3);
      ctx.fillRect(px + 40, py + 46, 8, 3);
      ctx.fillRect(px + 26, py + 30, 5, 3);
    }
    ctx.strokeStyle = 'rgba(20,26,34,0.25)';
    ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
    if (t.name === 'Beacon') {
      ctx.fillStyle = '#f2d38a';
      ctx.beginPath();
      ctx.arc(px + TILE / 2, py + TILE / 2, 10 + Math.sin(time * 3) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawUnit(battle, u) {
    const c = TEAM_COLORS[u.team];
    const px = u.x * TILE + 16, py = u.y * TILE + 16;
    const bob = Math.sin(time * 3 + u.bobPhase) * 2;
    const cx = px + TILE / 2, cy = py + TILE / 2 + bob;
    ctx.save();
    if (u.flash > 0) { ctx.globalAlpha = 0.6 + Math.sin(time * 40) * 0.3; }
    // Silhouette differs per class: crab (heavy round), caster (tall hat), grunt (triangle).
    ctx.fillStyle = c.body;
    ctx.strokeStyle = c.dark;
    ctx.lineWidth = 2;
    if (u.cls === 'drumcrab' || u.cls === 'bully') {
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, 20, 14, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.dark;
      ctx.fillRect(cx - 22, cy - 8, 8, 4);
      ctx.fillRect(cx + 14, cy - 8, 8, 4);
    } else if (u.cls === 'tidecaller' || u.cls === 'spitter') {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 20);
      ctx.lineTo(cx + 14, cy + 12);
      ctx.lineTo(cx - 14, cy + 12);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.trim;
      ctx.fillRect(cx - 3, cy - 26, 6, 8);
    } else {
      ctx.beginPath();
      ctx.moveTo(cx - 13, cy + 12);
      ctx.lineTo(cx + 13, cy + 12);
      ctx.lineTo(cx, cy - 16);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
    // HP bar.
    const hpw = 36;
    ctx.fillStyle = 'rgba(10,14,20,0.7)';
    ctx.fillRect(cx - hpw / 2, py + 4, hpw, 6);
    ctx.fillStyle = u.team === 'warden' ? '#5ee6a8' : '#ff8f5e';
    ctx.fillRect(cx - hpw / 2, py + 4, (hpw * u.hp) / u.maxHp, 6);
    // Ready/acted markers.
    if (u.team === 'warden' && !u.acted && u.moveLeft > 0) {
      ctx.fillStyle = '#ffd76e';
      ctx.beginPath(); ctx.arc(px + 6, py + 6, 4, 0, Math.PI * 2); ctx.fill();
    }
    if (u.braced > 0) {
      ctx.strokeStyle = '#9fd7ff'; ctx.lineWidth = 2;
      ctx.strokeRect(px + 4, py + 4, TILE - 8, TILE - 8);
    }
  }

  function drawOverlays(battle) {
    const sel = battle.selected ? battle.byId(battle.selected) : null;
    if (!sel) return;
    if (battle.mode === 'move' && battle.reach) {
      for (const key of battle.reach.keys()) {
        const [x, y] = key.split(',').map(Number);
        drawTintRect(x, y, '#5ee6a8', 0.18);
      }
    }
    if (battle.attackMap) {
      for (const [key, info] of battle.attackMap) {
        const [x, y] = key.split(',').map(Number);
        const foe = livingUnits(battle.units).some((u) => u.team === 'scourge' && u.x === x && u.y === y);
        if (foe) drawTintRect(x, y, '#ff6a5e', 0.35);
        else if (info.los) drawTintRect(x, y, '#ff6a5e', 0.10);
      }
    }
    if (battle.mode === 'ability' && battle.abilityMap) {
      for (const key of battle.abilityMap.keys()) {
        const [x, y] = key.split(',').map(Number);
        drawTintRect(x, y, '#b48fff', 0.25);
      }
    }
    // Hover damage preview over an enemy.
    const h = battle.hover;
    if (h && battle.attackMap) {
      const target = livingUnits(battle.units).find((u) => u.x === h.x && u.y === h.y && u.team === 'scourge');
      if (target && battle.attackMap.has(`${h.x},${h.y}`) && !sel.acted) {
        const dmg = battle.previewStrike(sel, target);
        drawTintRect(h.x, h.y, '#ffd76e', 0.30);
        drawDamageCard(ctx, h.x, h.y, dmg, target.hp);
      }
    }
  }

  function drawDamageCard(ctx, tx, ty, dmg, targetHp) {
    const px = tx * TILE + 16, py = ty * TILE + 16;
    ctx.fillStyle = 'rgba(12,16,24,0.85)';
    ctx.fillRect(px + 2, py - 26, 96, 24);
    ctx.fillStyle = '#ffd76e';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(`DMG ${dmg} → ${Math.max(0, targetHp - dmg)} HP`, px + 8, py - 9);
  }

  function drawFx(battle) {
    for (const f of battle.fx) {
      const px = f.x * TILE + 16, py = f.y * TILE + 16;
      if (f.kind === 'slash') {
        ctx.strokeStyle = '#fff2c9'; ctx.lineWidth = 3;
        const p = 1 - f.t / 0.35;
        ctx.beginPath();
        ctx.moveTo(px + 10, py + 8 + p * 20);
        ctx.lineTo(px + TILE - 10, py + TILE - 12 - p * 20);
        ctx.stroke();
      } else if (f.kind === 'text') {
        ctx.fillStyle = f.color;
        ctx.font = 'bold 16px system-ui, sans-serif';
        ctx.globalAlpha = Math.min(1, f.t);
        ctx.fillText(f.text, px + 14, py + 8 - (1 - f.t) * 22);
        ctx.globalAlpha = 1;
      } else if (f.kind === 'pull') {
        ctx.strokeStyle = '#9fd7ff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(px + TILE / 2, py + TILE / 2, (0.5 - f.t) * 60 + 8, 0, Math.PI * 2); ctx.stroke();
      } else if (f.kind === 'shield') {
        ctx.strokeStyle = '#9fd7ff'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(px + TILE / 2, py + TILE / 2, 22, 0, Math.PI * 2); ctx.stroke();
      } else if (f.kind === 'lunge') {
        ctx.strokeStyle = '#ffd76e'; ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(px + 6, py + TILE - 6);
        ctx.lineTo(px + TILE - 6, py + 6);
        ctx.stroke();
      }
    }
  }

  function frame(battle) {
    time += 1 / 60;
    ctx.fillStyle = '#101623';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(0, 0);
    for (let y = 0; y < BOARD_H; y++) for (let x = 0; x < BOARD_W; x++) drawTile(battle, x, y);
    drawOverlays(battle);
    for (const u of livingUnits(battle.units).slice().sort((a, b) => a.y - b.y)) drawUnit(battle, u);
    drawFx(battle);
    ctx.restore();
    // Hit flashes and fx timers tick here (60fps assumption is fine for feel).
    for (const u of battle.units) if (u.flash > 0) u.flash -= 1 / 60;
    battle.fx = battle.fx.filter((f) => { f.t -= 1 / 60; return f.t > 0; });
  }

  return { frame, resize };
}
