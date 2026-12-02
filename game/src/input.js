// Lantern Lane — input: mouse clicks hit-tested against the regions render.js
// rebuilds each frame, plus the keyboard shortcuts. Every action here is a
// plain function on the game state so the main loop stays thin.
import { BUILDINGS, BUILD_ORDER, priceAt, sellValue, upgradeCost } from './config.js';
import { hits } from './render.js';
import { closeDay, nextDay, setMessage, startRun } from './state.js';
import { sfx } from './audio.js';

function inside(r, x, y) {
  return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function buildOnSlot(game, slotIndex) {
  const def = BUILDINGS[game.selectedBuild];
  if (game.slots[slotIndex]) return;
  if (game.money < def.cost) {
    setMessage(game, `Not enough money for a ${def.name} — need ${def.cost - game.money} more.`);
    sfx(game, 'error');
    return;
  }
  game.money -= def.cost;
  game.slots[slotIndex] = { type: game.selectedBuild, level: 1 };
  game.stats.built += 1;
  game.selectedSlot = -1;
  setMessage(game, `${def.name} opens for business!`);
  sfx(game, 'build');
}

export function upgradeBuilding(game, slotIndex) {
  const b = game.slots[slotIndex];
  if (!b) return;
  const def = BUILDINGS[b.type];
  const cost = upgradeCost(def, b.level);
  if (cost === null) return;
  if (game.money < cost) {
    setMessage(game, `Upgrade needs ${cost - game.money} more.`);
    sfx(game, 'error');
    return;
  }
  game.money -= cost;
  b.level += 1;
  game.stats.upgraded += 1;
  setMessage(game, `${def.name} is now Level ${b.level} — charges $${priceAt(def, b.level)} a guest.`);
  sfx(game, 'build');
}

export function sellBuilding(game, slotIndex) {
  const b = game.slots[slotIndex];
  if (!b) return;
  const def = BUILDINGS[b.type];
  const value = sellValue(def, b.level);
  game.money += value;
  game.slots[slotIndex] = null;
  game.selectedBuilding = -1;
  setMessage(game, `${def.name} sold for $${value}.`);
  sfx(game, 'click');
}

export function handleClick(game, x, y) {
  // Title screen
  if (game.screen === 'title') {
    if (inside(hits.title.start, x, y)) {
      sfx(game, 'click');
      startRun(game);
    }
    return;
  }
  // Profit screen
  if (game.screen === 'profit') {
    if (inside(hits.profit.again, x, y)) {
      sfx(game, 'click');
      startRun(game);
    }
    return;
  }
  // Day-end summary
  if (game.screen === 'dayEnd') {
    if (inside(hits.dayEnd.next, x, y)) {
      sfx(game, 'day');
      nextDay(game);
    }
    return;
  }
  // Ledger overlay eats clicks first (only its close button does anything).
  if (game.showLedger) {
    if (inside(hits.panel.close, x, y)) {
      game.showLedger = false;
      sfx(game, 'click');
    }
    return;
  }
  // Build panel cards
  if (game.selectedSlot >= 0) {
    if (inside(hits.panel.close, x, y)) {
      game.selectedSlot = -1;
      sfx(game, 'click');
      return;
    }
    for (const card of hits.buildCards) {
      if (inside(card, x, y)) {
        game.selectedBuild = card.key;
        sfx(game, 'click');
        buildOnSlot(game, game.selectedSlot);
        return;
      }
    }
    // Clicking another empty slot switches the panel to it.
    for (const s of hits.slots) {
      if (inside(s, x, y) && !game.slots[s.index]) {
        game.selectedSlot = s.index;
        sfx(game, 'click');
        return;
      }
    }
    game.selectedSlot = -1;
    return;
  }
  // Manage panel
  if (game.selectedBuilding >= 0) {
    if (inside(hits.panel.close, x, y)) {
      game.selectedBuilding = -1;
      sfx(game, 'click');
      return;
    }
    if (inside(hits.panel.upgrade, x, y)) {
      upgradeBuilding(game, game.selectedBuilding);
      return;
    }
    if (inside(hits.panel.sell, x, y)) {
      sellBuilding(game, game.selectedBuilding);
      return;
    }
    for (const s of hits.slots) {
      if (inside(s, x, y)) {
        if (game.slots[s.index]) game.selectedBuilding = s.index;
        else {
          game.selectedBuilding = -1;
          game.selectedSlot = s.index;
        }
        sfx(game, 'click');
        return;
      }
    }
    game.selectedBuilding = -1;
    return;
  }
  // HUD buttons
  if (inside(hits.hud.pause, x, y)) {
    game.paused = !game.paused;
    sfx(game, 'click');
    return;
  }
  if (inside(hits.hud.speed, x, y)) {
    game.speed = game.speed === 1 ? 2 : 1;
    sfx(game, 'click');
    return;
  }
  if (inside(hits.hud.ledger, x, y)) {
    game.showLedger = true;
    sfx(game, 'click');
    return;
  }
  if (inside(hits.hud.mute, x, y)) {
    game.muted = !game.muted;
    sfx(game, 'click');
    return;
  }
  if (inside(hits.hud.endDay, x, y)) {
    sfx(game, 'day');
    closeDay(game);
    return;
  }
  // Slots
  for (const s of hits.slots) {
    if (inside(s, x, y)) {
      if (game.slots[s.index]) game.selectedBuilding = s.index;
      else game.selectedSlot = s.index;
      sfx(game, 'click');
      return;
    }
  }
}

export function handleKey(game, key) {
  if (game.screen === 'title') {
    if (key === 'Enter' || key === ' ') {
      sfx(game, 'click');
      startRun(game);
    }
    return;
  }
  if (game.screen === 'profit') {
    if (key === 'Enter' || key === ' ') {
      sfx(game, 'click');
      startRun(game);
    }
    return;
  }
  if (game.screen === 'dayEnd') {
    if (key === 'Enter' || key === ' ') {
      sfx(game, 'day');
      nextDay(game);
    }
    return;
  }
  if (key === 'Escape') {
    game.selectedSlot = -1;
    game.selectedBuilding = -1;
    game.showLedger = false;
    return;
  }
  if (key === ' ' || key.toLowerCase() === 'p') {
    game.paused = !game.paused;
    return;
  }
  if (key.toLowerCase() === 'l') {
    game.showLedger = !game.showLedger;
    return;
  }
  if (key.toLowerCase() === 'm') {
    game.muted = !game.muted;
    return;
  }
  if (key.toLowerCase() === 'f') {
    game.speed = game.speed === 1 ? 2 : 1;
    return;
  }
  if (key === 'Enter' && game.screen === 'play') {
    sfx(game, 'day');
    closeDay(game);
    return;
  }
  const n = Number.parseInt(key, 10);
  if (n >= 1 && n <= BUILD_ORDER.length) {
    game.selectedBuild = BUILD_ORDER[n - 1];
    sfx(game, 'click');
  }
}
