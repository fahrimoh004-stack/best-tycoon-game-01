// Lantern Lane — screenshot presets: deterministic states the maker drives
// with ?shot=title|plot|customers|profit so each screenshot is a real render
// of the game's own code, with the simulation paused for a steady frame.
import { mulberry32 } from './random.js';

// Build a lively mid-game lane: several stalls, some upgraded, customers
// mid-queue and coins in the air.
export function applyShot(game, name) {
  game.rng = mulberry32(7);
  if (name === 'title') {
    game.screen = 'title';
    game.bestProfit = 1240;
    return;
  }
  if (name === 'plot') {
    game.screen = 'play';
    game.money = 480;
    game.day = 2;
    game.running = false; // lane closed: the build panel stays readable, no pause veil
    game.paused = false;
    game.slots[0] = { type: 'noodle', level: 1 };
    game.slots[1] = { type: 'tea', level: 2 };
    game.selectedSlot = 5;
    game.selectedBuild = 'game';
    game.dayIncome = 96;
    game.served = 14;
    game.happy = 13;
    game.unhappy = 1;
    return;
  }
  if (name === 'customers') {
    game.screen = 'play';
    game.money = 1130;
    game.day = 4;
    game.dayEvent = { key: 'festival', name: 'Lantern Festival', demand: 1.8, note: '' };
    game.running = true;
    game.slots[0] = { type: 'noodle', level: 2 };
    game.slots[1] = { type: 'tea', level: 1 };
    game.slots[2] = { type: 'kite', level: 1 };
    game.slots[3] = { type: 'game', level: 2 };
    game.slots[4] = { type: 'stage', level: 1 };
    game.slots[5] = { type: 'noodle', level: 1 };
    game.dayIncome = 342;
    game.served = 47;
    game.happy = 44;
    game.unhappy = 3;
    // A crowd frozen mid-lane: walkers, queuers and a few fresh coins.
    const spots = [
      { x: 180, y: 470, target: 0, state: 'queued', wait: 1.2, patience: 12 },
      { x: 420, y: 462, target: 1, state: 'queued', wait: 0.8, patience: 15 },
      { x: 660, y: 478, target: 2, state: 'walking', wait: 0, patience: 16 },
      { x: 900, y: 466, target: 3, state: 'served', wait: 1.0, patience: 14 },
      { x: 1080, y: 472, target: 4, state: 'walking', wait: 0, patience: 18 },
      { x: 300, y: 490, target: 5, state: 'walking', wait: 0, patience: 13 },
      { x: 780, y: 494, target: 3, state: 'queued', wait: 2.0, patience: 9 },
      { x: 60, y: 468, target: 0, state: 'walking', wait: 0, patience: 17 },
    ];
    const shirts = ['#e63946', '#f4a261', '#2a9d8f', '#e9c46a', '#9b5de5', '#ef476f', '#06d6a0', '#118ab2'];
    const skins = ['#f2c89b', '#d9a066', '#a97142', '#f7d7b0'];
    game.customers = spots.map((s, i) => ({
      ...s,
      speed: 60,
      shirt: shirts[i % shirts.length],
      skin: skins[i % skins.length],
      hat: i % 3 === 0,
      paid: 0,
      bob: i * 1.3,
    }));
    game.floats = [
      { x: 900, y: 420, text: '+$14', color: '#ffd60a', t: -1.2 },
      { x: 420, y: 415, text: '+$9', color: '#ffd60a', t: -1.0 },
      { x: 180, y: 425, text: '+$8', color: '#ffd60a', t: -0.8 },
    ];
    game.paused = false; // live lane: customers walk, coins float, no pause veil
    return;
  }
  if (name === 'profit') {
    game.money = 2140;
    game.day = 7;
    game.slots[0] = { type: 'noodle', level: 3 };
    game.slots[1] = { type: 'tea', level: 2 };
    game.slots[2] = { type: 'kite', level: 2 };
    game.slots[3] = { type: 'game', level: 2 };
    game.slots[4] = { type: 'stage', level: 1 };
    game.served = 212;
    game.stats.built = 7;
    game.stats.upgraded = 6;
    game.ledger = [
      { day: 1, income: 148, upkeep: 20, profit: 128, event: 'Clear Evening' },
      { day: 2, income: 236, upkeep: 42, profit: 194, event: 'Cool Breeze' },
      { day: 3, income: 122, upkeep: 58, profit: 64, event: 'Drizzle' },
      { day: 4, income: 512, upkeep: 74, profit: 438, event: 'Lantern Festival' },
      { day: 5, income: 298, upkeep: 88, profit: 210, event: 'Clear Evening' },
      { day: 6, income: 344, upkeep: 88, profit: 256, event: 'Cool Breeze' },
      { day: 7, income: 618, upkeep: 96, profit: 522, event: 'Lantern Festival' },
    ];
    game.dayIncome = 618;
    game.dayUpkeep = 96;
    game.screen = 'profit';
    game.bestProfit = 1812;
    return;
  }
}

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot');
}
