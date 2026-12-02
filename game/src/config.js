// Lantern Lane — configuration: every number that shapes the economy lives here.
// All building definitions, day events, prices and timings. Nothing here is
// copied from any other game; the names, costs and balance are this game's own.
export const CANVAS_W = 1280;
export const CANVAS_H = 720;
export const HUD_H = 64;
export const LANE_Y = 430;

export const START_MONEY = 600;
export const TOTAL_DAYS = 7;
export const DAY_SECONDS = 50;
export const STARTING_SLOTS = 8;

// A building type: what it costs, what a customer pays, how long service takes,
// what it costs to keep open each day, and how it looks on the lane.
export const BUILDINGS = {
  noodle: {
    key: 'noodle',
    name: 'Noodle Cart',
    short: 'Noodles',
    cost: 120,
    price: 6,
    serviceSeconds: 3.0,
    upkeep: 8,
    color: '#e4572e',
    roof: '#f2a541',
    blurb: 'Steaming bowls, quick queue.',
  },
  tea: {
    key: 'tea',
    name: 'Bubble Tea Stand',
    short: 'Bubble Tea',
    cost: 200,
    price: 9,
    serviceSeconds: 2.5,
    upkeep: 12,
    color: '#2a9d8f',
    roof: '#8ecae6',
    blurb: 'Sweet tea, rain or shine.',
  },
  kite: {
    key: 'kite',
    name: 'Kite & Toy Stall',
    short: 'Kites & Toys',
    cost: 260,
    price: 11,
    serviceSeconds: 3.5,
    upkeep: 14,
    color: '#588157',
    roof: '#e9c46a',
    blurb: 'Bright kites for small hands.',
  },
  game: {
    key: 'game',
    name: 'Lantern Game Booth',
    short: 'Lantern Game',
    cost: 320,
    price: 14,
    serviceSeconds: 4.0,
    upkeep: 18,
    color: '#7b2cbf',
    roof: '#ffbe0b',
    blurb: 'Ring the lantern, win a prize.',
  },
  stage: {
    key: 'stage',
    name: 'Moonlight Stage',
    short: 'Moon Stage',
    cost: 500,
    price: 22,
    serviceSeconds: 5.0,
    upkeep: 30,
    color: '#3d348b',
    roof: '#f7b801',
    blurb: 'Songs that pull a crowd. Nearby stalls earn +25%.',
    aura: true,
  },
};

export const BUILD_ORDER = ['noodle', 'tea', 'kite', 'game', 'stage'];

// Upgrade costs are a share of the base cost; each level pays 40% more per
// customer and serves 15% faster.
export function upgradeCost(def, level) {
  if (level === 1) return Math.round(def.cost * 0.8);
  if (level === 2) return Math.round(def.cost * 1.2);
  return null;
}
export function priceAt(def, level) {
  return Math.round(def.price * (1 + 0.4 * (level - 1)));
}
export function serviceAt(def, level) {
  return def.serviceSeconds * Math.pow(0.85, level - 1);
}
export function sellValue(def, level) {
  const spent = def.cost + (level > 1 ? upgradeCost(def, 1) : 0) + (level > 2 ? upgradeCost(def, 2) : 0);
  return Math.round(spent * 0.6);
}

// One weather / street event per day, seeded by the day number so a run is
// repeatable. Demand shifts what customers do, and the rain note teaches the
// player that tea sells better when it pours.
export const DAY_EVENTS = [
  { key: 'sunny', name: 'Clear Evening', demand: 1.0, note: 'A calm clear evening on the lane.' },
  { key: 'breeze', name: 'Cool Breeze', demand: 1.15, note: 'A cool breeze brings strollers out.' },
  { key: 'rain', name: 'Drizzle', demand: 0.6, note: 'Drizzle thins the crowd — but tea sells fast in the rain.' },
  { key: 'festival', name: 'Lantern Festival', demand: 1.8, note: 'Festival night! The lane is packed.' },
  { key: 'sunny', name: 'Clear Evening', demand: 1.0, note: 'A calm clear evening on the lane.' },
  { key: 'breeze', name: 'Cool Breeze', demand: 1.15, note: 'A cool breeze brings strollers out.' },
  { key: 'festival', name: 'Lantern Festival', demand: 1.8, note: 'Festival night! The lane is packed.' },
];

export function eventForDay(day) {
  return DAY_EVENTS[(day - 1) % DAY_EVENTS.length];
}

// Star thresholds for the final profit screen, on total weekly profit.
export const STAR_PROFIT = [400, 900, 1600];
