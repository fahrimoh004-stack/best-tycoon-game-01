// Lantern Lane — customers: they stroll in from the left, pick a stall,
// queue, pay, and wander out the right. Their walk, their patience and the
// coins they drop are the game's visible life.
import { CANVAS_W, LANE_Y } from './config.js';
import { chargeFor, pickStall, serviceSecondsFor, spawnInterval } from './economy.js';
import { clamp, pick } from './random.js';
import { SLOTS } from './state.js';

const SHIRTS = ['#e63946', '#f4a261', '#2a9d8f', '#e9c46a', '#9b5de5', '#ef476f', '#06d6a0', '#118ab2'];
const SKINS = ['#f2c89b', '#d9a066', '#a97142', '#8c5a2b', '#f7d7b0'];

export function spawnCustomer(game) {
  const target = pickStall(game);
  const rng = game.rng;
  const customer = {
    x: -30,
    y: LANE_Y + 18 + rng() * 26,
    speed: 70 + rng() * 50,
    shirt: pick(rng, SHIRTS),
    skin: pick(rng, SKINS),
    hat: rng() < 0.3,
    target,
    state: target >= 0 ? 'walking' : 'browsing',
    wait: 0,
    patience: 14 + rng() * 8,
    paid: 0,
    bob: rng() * Math.PI * 2,
  };
  game.customers.push(customer);
}

export function updateCustomers(game, dt) {
  if (game.running && !game.paused) {
    game.spawnTimer -= dt;
    if (game.spawnTimer <= 0) {
      spawnCustomer(game);
      game.spawnTimer = spawnInterval(game) * (0.7 + game.rng() * 0.6);
    }
  }
  const laneX = (i) => SLOTS[i].x + SLOTS[i].w / 2;
  for (const c of game.customers) {
    c.bob += dt * 6;
    if (c.state === 'walking') {
      const dest = laneX(c.target);
      const dir = dest > c.x ? 1 : -1;
      c.x += dir * c.speed * dt;
      if ((dir > 0 && c.x >= dest) || (dir < 0 && c.x <= dest)) {
        c.x = dest;
        c.state = 'queued';
        c.wait = 0;
      }
    } else if (c.state === 'queued') {
      c.wait += dt;
      c.patience -= dt;
      const building = game.slots[c.target];
      if (!building) {
        c.state = 'leaving';
        game.unhappy += 1;
        continue;
      }
      const queueAhead = game.customers.filter(
        (o) => o !== c && o.target === c.target && (o.state === 'queued' || o.state === 'served') && o.wait < c.wait,
      ).length;
      // Only the head of the queue is served; the rest wait their turn.
      if (queueAhead === 0 && c.wait >= serviceSecondsFor(building) * 0.3) {
        c.state = 'served';
        c.wait = 0;
      } else if (c.patience <= 0) {
        c.state = 'leaving';
        game.unhappy += 1;
        game.floats.push({ x: c.x, y: c.y - 34, text: 'too slow…', color: '#ff8fa3', t: 0 });
      }
    } else if (c.state === 'served') {
      c.wait += dt;
      if (c.wait >= serviceSecondsFor(game.slots[c.target]) * 0.7) {
        const building = game.slots[c.target];
        if (building) {
          const price = chargeFor(game, building);
          c.paid = price;
          game.money += price;
          game.dayIncome += price;
          game.served += 1;
          game.servedToday += 1;
          game.happy += 1;
          game.floats.push({ x: c.x, y: c.y - 40, text: `+$${price}`, color: '#ffd60a', t: 0 });
        }
        c.state = 'leaving';
      }
    } else if (c.state === 'browsing') {
      c.x += c.speed * 0.6 * dt;
      c.patience -= dt;
      if (c.patience <= 0) {
        const retry = pickStall(game);
        if (retry >= 0) {
          c.target = retry;
          c.state = 'walking';
          c.patience = 14 + game.rng() * 8;
        }
      }
    } else if (c.state === 'leaving') {
      c.x += c.speed * 1.4 * dt;
      c.y += (LANE_Y + 30 - c.y) * dt * 0.5;
    }
  }
  game.customers = game.customers.filter((c) => c.x < CANVAS_W + 40 && c.x > -60);
  for (const f of game.floats) f.t += dt;
  game.floats = game.floats.filter((f) => f.t < 1.2);
}

export function drawCustomer(ctx, c) {
  const bob = Math.sin(c.bob) * 1.5;
  const x = c.x;
  const y = c.y + bob;
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(x, c.y + 16, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // body
  ctx.fillStyle = c.shirt;
  ctx.beginPath();
  ctx.roundRect(x - 8, y - 6, 16, 18, 6);
  ctx.fill();
  // head
  ctx.fillStyle = c.skin;
  ctx.beginPath();
  ctx.arc(x, y - 13, 8, 0, Math.PI * 2);
  ctx.fill();
  if (c.hat) {
    ctx.fillStyle = '#ffd60a';
    ctx.beginPath();
    ctx.moveTo(x - 10, y - 16);
    ctx.lineTo(x + 10, y - 16);
    ctx.lineTo(x, y - 26);
    ctx.closePath();
    ctx.fill();
  }
  // patience ring while queued
  if (c.state === 'queued') {
    const p = clamp(c.patience / 20, 0, 1);
    ctx.strokeStyle = p > 0.4 ? '#8ecae6' : '#ff8fa3';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y - 13, 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
    ctx.stroke();
  }
}
