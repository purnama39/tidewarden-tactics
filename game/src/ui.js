// Tidewarden Tactics — HUD: turn banner, unit cards, ability hint, log, end turn.
// Pure DOM on top of the canvas; keyboard shortcuts mirror the buttons.

export function buildHud(root, battle, api) {
  root.innerHTML = '';
  const wrap = document.createElement('div');
  wrap.className = 'hud';
  wrap.innerHTML = `
    <header class="hud-top">
      <div class="title">TIDEWARDEN TACTICS</div>
      <div class="map-name"></div>
      <div class="phase-pill"></div>
      <button class="end-turn" title="End the Tidewarden phase (E)">End Turn ⏎</button>
    </header>
    <div class="hud-mid">
      <div class="cards"></div>
      <div class="side">
        <div class="order"></div>
        <div class="hint"></div>
        <div class="log" role="log"></div>
      </div>
    </div>`;
  root.appendChild(wrap);

  const q = (s) => wrap.querySelector(s);
  q('.end-turn').addEventListener('click', () => api.endTurn());

  return {
    update() {
      q('.map-name').textContent = `${battle.def.name} — Round ${battle.turn + 1}`;
      const pill = q('.phase-pill');
      pill.textContent = battle.phase === 'warden' ? 'Your move' : battle.phase === 'scourge' ? 'Scourge turn' : battle.result === 'win' ? 'Victory' : 'Defeat';
      pill.className = `phase-pill ${battle.phase}`;

      // Unit cards for the player's field.
      const cards = q('.cards');
      cards.innerHTML = '';
      for (const u of battle.wardenUnits()) {
        const el = document.createElement('div');
        const cls = battle.selected === u.id ? 'card selected' : u.acted ? 'card done' : 'card';
        el.className = cls;
        const ready = u.cooldown === 0 && !u.acted ? '✦ ready' : u.acted ? '· spent' : `ability in ${u.cooldown}`;
        const info = u.ability
          ? `${u.ability}: ${u.abilityDesc} (${ready})`
          : '';
        el.innerHTML = `<div class="cname">${u.name}</div>
          <div class="cstats">HP ${u.hp}/${u.maxHp} · Move ${u.moveLeft}/${u.move} · Might ${u.might} · Guard ${u.guard} · Range ${u.range}</div>
          <div class="cability">${info}</div>`;
        el.addEventListener('click', () => api.selectUnit(u.id));
        cards.appendChild(el);
      }

      // Turn order strip: every living unit, team-colored.
      const order = q('.order');
      order.innerHTML = '<span class="olabel">FIELD</span>';
      for (const u of [...battle.wardenUnits(), ...battle.scourgeUnits()]) {
        const dot = document.createElement('span');
        dot.className = `odot ${u.team}${battle.selected === u.id ? ' now' : ''}`;
        dot.textContent = u.name[0];
        dot.title = `${u.name} — HP ${u.hp}/${u.maxHp}`;
        order.appendChild(dot);
      }

      // Context hint.
      const hint = q('.hint');
      if (battle.mode === 'ability') hint.textContent = 'Choose an ability target (Esc cancels).';
      else if (battle.selected) hint.textContent = 'Green tiles: move. Red tiles: attack. Hover a foe for a damage preview.';
      else hint.textContent = 'Click a glowing Warden, then move or attack. Keys: 1-3 select, A attack mode, Q ability, E end turn.';

      const log = q('.log');
      log.innerHTML = battle.log.slice(-8).map((l) => `<div>${l}</div>`).join('');
    },
  };
}
