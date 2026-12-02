// Lantern Lane — the whole game state in one plain object, and the functions
// that create it, reset it, and move it between screens.
import { BUILDINGS, CANVAS_H, CANVAS_W, DAY_SECONDS, LANE_Y, STARTING_SLOTS, START_MONEY, TOTAL_DAYS, eventForDay } from './config.js';
import { mulberry32 } from './random.js';

// Slot positions: two rows of four plots along the market lane.
export function slotPositions() {
  const slots = [];
  const w = 190;
  const h = 120;
  const gapX = 40;
  const startX = (CANVAS_W - (4 * w + 3 * gapX)) / 2;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      slots.push({
        x: startX + col * (w + gapX),
        y: 150 + row * 150,
        w,
        h,
        row,
        col,
      });
    }
  }
  return slots;
}

export const SLOTS = slotPositions();

export function createGame() {
  return {
    screen: 'title', // title | play | dayEnd | profit
    money: START_MONEY,
    day: 1,
    dayTime: 0, // seconds into the current day
    running: false, // the lane is open and customers walk
    paused: false,
    speed: 1,
    selectedBuild: 'noodle', // building type picked in the build menu
    selectedSlot: -1, // slot index with its build panel open, -1 = none
    selectedBuilding: -1, // slot index with its manage panel open, -1 = none
    showLedger: false,
    muted: false,
    slots: Array.from({ length: STARTING_SLOTS }, () => null), // null or {type, level}
    customers: [],
    floats: [], // floating "+$9" coin popups
    ledger: [], // one row per finished day: {day, income, upkeep, profit, event}
    dayIncome: 0,
    dayUpkeep: 0,
    served: 0,
    servedToday: 0,
    happy: 0,
    unhappy: 0,
    spawnTimer: 0,
    rng: mulberry32(20261203),
    message: '',
    messageTimer: 0,
    bestProfit: 0,
    dayEvent: eventForDay(1),
    rain: false,
    stats: { built: 0, upgraded: 0 },
  };
}

export function startRun(game) {
  const fresh = createGame();
  fresh.bestProfit = game.bestProfit;
  Object.assign(game, fresh);
  game.screen = 'play';
  game.running = true;
  game.dayEvent = eventForDay(1);
}

export function openDay(game) {
  game.dayTime = 0;
  game.dayIncome = 0;
  game.servedToday = 0;
  game.spawnTimer = 0.5;
  game.dayEvent = eventForDay(game.day);
  game.rain = game.dayEvent.key === 'rain';
  game.running = true;
}

export function closeDay(game) {
  // Upkeep is charged once per building per day, at closing time.
  let upkeep = 0;
  for (const b of game.slots) {
    if (!b) continue;
    upkeep += upkeepFor(b);
  }
  game.dayUpkeep = upkeep;
  game.money -= upkeep;
  const profit = game.dayIncome - upkeep;
  game.ledger.push({
    day: game.day,
    income: game.dayIncome,
    upkeep,
    profit,
    event: game.dayEvent.name,
  });
  game.running = false;
  game.customers = [];
  if (game.day >= TOTAL_DAYS) {
    game.screen = 'profit';
    const total = game.ledger.reduce((s, r) => s + r.profit, 0);
    if (total > game.bestProfit) game.bestProfit = total;
  } else {
    game.screen = 'dayEnd';
  }
}

export function nextDay(game) {
  game.day += 1;
  game.screen = 'play';
  openDay(game);
}

export function upkeepFor(building) {
  return BUILDINGS[building.type].upkeep * building.level;
}

export function totalProfit(game) {
  return game.ledger.reduce((s, r) => s + r.profit, 0);
}

export function dayProgress(game) {
  return Math.min(1, game.dayTime / DAY_SECONDS);
}

export function setMessage(game, text, seconds = 2.5) {
  game.message = text;
  game.messageTimer = seconds;
}
