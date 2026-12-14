// Tidewarden Tactics — mouse + keyboard input, mapped to battle actions.

import { livingUnits } from './units.js';
import { TILE } from './config.js';

export function bindInput(canvas, battle, api) {
  const tileFromEvent = (e) => {
    const r = canvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left - 16) / TILE);
    const y = Math.floor((e.clientY - r.top - 16) / TILE);
    return { x, y };
  };

  canvas.addEventListener('mousemove', (e) => {
    const t = tileFromEvent(e);
    battle.hover = t;
  });

  canvas.addEventListener('click', (e) => {
    const { x, y } = tileFromEvent(e);
    api.clickTile(x, y);
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') api.cancelAbility();
    else if (e.key === 'Enter' || e.key.toLowerCase() === 'e') api.endTurn();
    else if ('123'.includes(e.key)) {
      const w = battle.wardenUnits()[Number(e.key) - 1];
      if (w) api.selectUnit(w.id);
    } else if (e.key.toLowerCase() === 'q') api.abilityMode();
    else if (e.key.toLowerCase() === 'a') api.attackModeHint();
  });
}
