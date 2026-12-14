// Tidewarden Tactics — scrolling battle log (also read by screen readers).

export function pushLog(battle, line) {
  battle.log.push(line);
  if (battle.log.length > 40) battle.log.shift();
}
