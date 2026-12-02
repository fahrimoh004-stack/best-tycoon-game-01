// Lantern Lane — the main loop: boots the game, ticks the simulation on a
// fixed clock, and draws every frame. A day runs its seconds, then closes
// itself; the player can also end it early from the HUD.
import { CANVAS_H, CANVAS_W, DAY_SECONDS } from './config.js';
import { createGame, closeDay } from './state.js';
import { updateCustomers } from './customers.js';
import { draw } from './render.js';
import { handleClick, handleKey } from './input.js';
import { applyShot, shotFromUrl } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const game = createGame();
window.__game = game; // exposed for the maker's own play-test assertions
const shot = shotFromUrl();
if (shot) applyShot(game, shot);

function scalePos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * CANVAS_W,
    y: ((event.clientY - rect.top) / rect.height) * CANVAS_H,
  };
}

canvas.addEventListener('click', (event) => {
  const { x, y } = scalePos(event);
  handleClick(game, x, y);
});

window.addEventListener('keydown', (event) => {
  if ([' ', 'ArrowUp', 'ArrowDown'].includes(event.key)) event.preventDefault();
  handleKey(game, event.key);
});

let last = performance.now();
let t = 0;
function frame(now) {
  const rawDt = Math.min(0.1, (now - last) / 1000);
  last = now;
  t += rawDt;
  if (game.screen === 'play' && game.running && !game.paused) {
    const dt = rawDt * game.speed;
    game.dayTime += dt;
    updateCustomers(game, dt);
    if (game.messageTimer > 0) game.messageTimer -= rawDt;
    if (game.dayTime >= DAY_SECONDS) {
      game.dayTime = DAY_SECONDS;
      sfx(game, 'day');
      closeDay(game);
    }
  } else if (game.messageTimer > 0) {
    game.messageTimer -= rawDt;
  }
  draw(ctx, game, t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
