// Lantern Lane — the economy: what a customer pays, how demand shifts with
// the day's event, and what a building is worth.
import { BUILDINGS, priceAt, serviceAt } from './config.js';
import { clamp } from './random.js';

// How many customers the lane draws each second. More stalls open means more
// reasons to visit; a festival doubles the flow, drizzle halves it.
export function spawnInterval(game) {
  const open = game.slots.filter(Boolean).length;
  if (open === 0) return Infinity;
  const base = 2.6 - open * 0.22;
  return Math.max(0.9, base) / game.dayEvent.demand;
}

// The price a customer actually pays at a stall: the level price, plus the
// Moonlight Stage aura (+25%) when a stage stands anywhere on the lane, plus
// a rain bonus for hot tea.
export function chargeFor(game, building) {
  const def = BUILDINGS[building.type];
  let price = priceAt(def, building.level);
  if (building.type === 'tea' && game.dayEvent.key === 'rain') price = Math.round(price * 1.5);
  const hasStage = game.slots.some((b) => b && b.type === 'stage');
  if (hasStage && building.type !== 'stage') price = Math.round(price * 1.25);
  return price;
}

export function serviceSecondsFor(building) {
  return serviceAt(BUILDINGS[building.type], building.level);
}

// A stall's pull: how likely a new customer picks it. Busy stalls with long
// queues look less inviting; the stage pulls a crowd on its own.
export function stallWeight(game, slotIndex) {
  const building = game.slots[slotIndex];
  if (!building) return 0;
  const def = BUILDINGS[building.type];
  let weight = def.price;
  if (building.type === 'stage') weight *= 1.6;
  const queue = game.customers.filter((c) => c.target === slotIndex && c.state !== 'leaving').length;
  weight /= 1 + queue * 0.7;
  return weight;
}

export function pickStall(game) {
  const weights = game.slots.map((_, i) => stallWeight(game, i));
  const total = weights.reduce((s, w) => s + w, 0);
  if (total <= 0) return -1;
  let roll = game.rng() * total;
  for (let i = 0; i < weights.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return i;
  }
  return weights.length - 1;
}

// Happiness is the lane's health: happy customers leave a tip in the ledger's
// served count, unhappy ones (long queues, no open stall) drag the mood.
export function mood(game) {
  const total = game.happy + game.unhappy;
  if (total === 0) return 100;
  return Math.round((game.happy / total) * 100);
}

export function moodWord(game) {
  const m = mood(game);
  if (m >= 85) return 'Buzzing';
  if (m >= 65) return 'Cheerful';
  if (m >= 45) return 'Mixed';
  return 'Grumbly';
}

export function clampMoney(game) {
  game.money = clamp(game.money, -9999, 999999);
}
