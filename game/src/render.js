// Lantern Lane — rendering: every pixel of the game is drawn on one canvas:
// the night sky, the market lane, the stalls, the customers, the HUD strip
// holding money, day and mood, the build and manage panels, the ledger, the
// day-end summary and the final profit screen. The hit regions the mouse
// uses are rebuilt here each frame and shared with input.js through `hits`.
import { BUILDINGS, BUILD_ORDER, CANVAS_H, CANVAS_W, DAY_SECONDS, HUD_H, LANE_Y, STAR_PROFIT, TOTAL_DAYS, priceAt, sellValue, upgradeCost } from './config.js';
import { fmtMoney } from './random.js';
import { mood, moodWord } from './economy.js';
import { drawCustomer } from './customers.js';
import { SLOTS, dayProgress, totalProfit } from './state.js';

export const hits = {
  slots: [],
  buildCards: [],
  hud: {},
  panel: {},
  title: {},
  dayEnd: {},
  profit: {},
};

const NIGHT_TOP = '#1b2a4a';
const NIGHT_MID = '#2c3e63';
const GROUND = '#3a2f2a';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function button(ctx, x, y, w, h, label, opts = {}) {
  const { disabled = false, accent = false, font = 'bold 15px system-ui, sans-serif' } = opts;
  ctx.fillStyle = disabled ? '#5a5a6e' : accent ? '#f2a541' : '#4a5d8a';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = disabled ? '#b9b9c9' : accent ? '#241a05' : '#ffffff';
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  return { x, y, w, h };
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(16, 20, 38, 0.96)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = '#f2a541';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawSky(ctx, game, t) {
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  g.addColorStop(0, NIGHT_TOP);
  g.addColorStop(0.55, NIGHT_MID);
  g.addColorStop(1, '#54423a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // stars
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 70; i++) {
    const sx = (i * 173) % CANVAS_W;
    const sy = (i * 97) % 150;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.7 + i));
    ctx.globalAlpha = tw * 0.8;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // moon
  ctx.fillStyle = '#f7e8b0';
  ctx.beginPath();
  ctx.arc(1120, 70, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8d28a';
  ctx.beginPath();
  ctx.arc(1108, 62, 8, 0, Math.PI * 2);
  ctx.arc(1130, 80, 5, 0, Math.PI * 2);
  ctx.fill();
  // distant rooftops
  ctx.fillStyle = '#232c47';
  for (let i = 0; i < 9; i++) {
    const bx = i * 150 - 20;
    const bh = 40 + ((i * 37) % 50);
    ctx.fillRect(bx, 150 - bh, 130, bh);
    ctx.beginPath();
    ctx.moveTo(bx - 6, 150 - bh);
    ctx.lineTo(bx + 65, 150 - bh - 26);
    ctx.lineTo(bx + 136, 150 - bh);
    ctx.closePath();
    ctx.fill();
  }
  // string lights across the top of the lane
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 118);
  ctx.quadraticCurveTo(CANVAS_W / 2, 150, CANVAS_W, 118);
  ctx.stroke();
  const bulbs = ['#ffd60a', '#ff6b6b', '#8ecae6', '#06d6a0'];
  for (let i = 0; i < 24; i++) {
    const bx = (i / 23) * CANVAS_W;
    const by = 118 + Math.sin((i / 23) * Math.PI) * 26;
    ctx.fillStyle = bulbs[i % 4];
    ctx.beginPath();
    ctx.arc(bx, by + 6, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGround(ctx) {
  ctx.fillStyle = GROUND;
  ctx.fillRect(0, 150, CANVAS_W, CANVAS_H - 150);
  // cobble lane
  ctx.fillStyle = '#4a3a30';
  ctx.fillRect(0, LANE_Y - 10, CANVAS_W, 90);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let x = 0; x < CANVAS_W; x += 46) {
    ctx.fillRect(x, LANE_Y + 62, 30, 4);
  }
  // lane edge
  ctx.fillStyle = '#6b5646';
  ctx.fillRect(0, LANE_Y - 12, CANVAS_W, 4);
  ctx.fillRect(0, LANE_Y + 78, CANVAS_W, 4);
}

function drawRain(ctx, t) {
  ctx.strokeStyle = 'rgba(174, 194, 224, 0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 60; i++) {
    const x = (i * 53 + t * 220) % (CANVAS_W + 40) - 20;
    const y = (i * 89 + t * 520) % CANVAS_H;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 6, y + 14);
  }
  ctx.stroke();
}

function drawAwning(ctx, x, y, w, c1, c2) {
  const stripes = 5;
  const sw = w / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? c1 : c2;
    ctx.fillRect(x + i * sw, y, sw, 16);
    ctx.beginPath();
    ctx.arc(x + i * sw + sw / 2, y + 16, sw / 2, 0, Math.PI);
    ctx.fill();
  }
}

function drawBuilding(ctx, game, slotIndex, t) {
  const s = SLOTS[slotIndex];
  const b = game.slots[slotIndex];
  const cx = s.x + s.w / 2;
  if (!b) {
    // Empty buildable plot: dashed outline, a plus, and its price hint.
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = game.selectedSlot === slotIndex ? '#ffd60a' : 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    roundRect(ctx, s.x + 6, s.y + 6, s.w - 12, s.h - 12, 10);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('+', cx, s.y + s.h / 2 - 12);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText('Empty plot — click to build', cx, s.y + s.h - 18);
    return;
  }
  const def = BUILDINGS[b.type];
  const baseY = s.y + s.h - 8;
  // stall shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 4, s.w / 2 - 8, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  if (b.type === 'noodle') {
    ctx.fillStyle = def.color;
    roundRect(ctx, s.x + 22, baseY - 52, s.w - 44, 52, 6);
    ctx.fill();
    drawAwning(ctx, s.x + 16, baseY - 74, s.w - 32, def.roof, '#fff3d6');
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.arc(cx - 24, baseY - 78, 5, 0, Math.PI * 2);
    ctx.arc(cx + 18, baseY - 84, 6, 0, Math.PI * 2);
    ctx.fill();
    // steam
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 24, baseY - 84);
    ctx.quadraticCurveTo(cx - 18, baseY - 98 - Math.sin(t * 2) * 3, cx - 24, baseY - 108);
    ctx.moveTo(cx + 18, baseY - 90);
    ctx.quadraticCurveTo(cx + 24, baseY - 104 - Math.cos(t * 2) * 3, cx + 18, baseY - 114);
    ctx.stroke();
    ctx.fillStyle = '#3a2f2a';
    ctx.beginPath();
    ctx.arc(s.x + 42, baseY + 2, 9, 0, Math.PI * 2);
    ctx.arc(s.x + s.w - 42, baseY + 2, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (b.type === 'tea') {
    ctx.fillStyle = def.color;
    roundRect(ctx, s.x + 26, baseY - 46, s.w - 52, 46, 6);
    ctx.fill();
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(s.x + 26, baseY - 52, s.w - 52, 8);
    drawAwning(ctx, s.x + 18, baseY - 76, s.w - 36, def.roof, '#ffffff');
    // cups with straws
    for (const [ox, col] of [[-34, '#ffbe0b'], [0, '#ff8fa3'], [34, '#8ecae6']]) {
      ctx.fillStyle = col;
      roundRect(ctx, cx + ox - 9, baseY - 74, 18, 20, 4);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + ox + 4, baseY - 74);
      ctx.lineTo(cx + ox + 10, baseY - 86);
      ctx.stroke();
    }
  } else if (b.type === 'kite') {
    ctx.fillStyle = def.color;
    roundRect(ctx, s.x + 30, baseY - 40, s.w - 60, 40, 6);
    ctx.fill();
    ctx.strokeStyle = '#8d6b4a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, baseY - 40);
    ctx.lineTo(cx, baseY - 108);
    ctx.stroke();
    // diamond kite swaying
    const sway = Math.sin(t * 1.4) * 8;
    ctx.fillStyle = '#ef476f';
    ctx.beginPath();
    ctx.moveTo(cx + sway, baseY - 128);
    ctx.lineTo(cx + sway + 16, baseY - 110);
    ctx.lineTo(cx + sway, baseY - 94);
    ctx.lineTo(cx + sway - 16, baseY - 110);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd60a';
    ctx.beginPath();
    ctx.moveTo(cx + sway, baseY - 128);
    ctx.lineTo(cx + sway + 16, baseY - 110);
    ctx.lineTo(cx + sway, baseY - 110);
    ctx.closePath();
    ctx.fill();
    // bunting
    ctx.fillStyle = '#e9c46a';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(s.x + 34 + i * 26, baseY - 40);
      ctx.lineTo(s.x + 47 + i * 26, baseY - 28);
      ctx.lineTo(s.x + 60 + i * 26, baseY - 40);
      ctx.closePath();
      ctx.fill();
    }
  } else if (b.type === 'game') {
    ctx.fillStyle = def.color;
    roundRect(ctx, s.x + 20, baseY - 48, s.w - 40, 48, 6);
    ctx.fill();
    drawAwning(ctx, s.x + 14, baseY - 70, s.w - 28, def.roof, '#7b2cbf');
    // hanging lanterns, gently swinging
    for (const [ox, col] of [[-40, '#ff6b6b'], [0, '#ffd60a'], [40, '#ff8fa3']]) {
      const swing = Math.sin(t * 1.8 + ox) * 3;
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx + ox, baseY - 56);
      ctx.lineTo(cx + ox + swing, baseY - 40);
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(cx + ox + swing, baseY - 32, 9, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillRect(cx + ox + swing - 2, baseY - 38, 4, 4);
    }
    // target board
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.arc(cx, baseY - 14, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e4572e';
    ctx.beginPath();
    ctx.arc(cx, baseY - 14, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd60a';
    ctx.beginPath();
    ctx.arc(cx, baseY - 14, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (b.type === 'stage') {
    // spotlight cone
    ctx.fillStyle = 'rgba(255, 214, 10, 0.12)';
    ctx.beginPath();
    ctx.moveTo(cx - 60, baseY - 118);
    ctx.lineTo(cx + 60, baseY - 118);
    ctx.lineTo(cx + 34, baseY);
    ctx.lineTo(cx - 34, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = def.color;
    roundRect(ctx, s.x + 16, baseY - 44, s.w - 32, 44, 8);
    ctx.fill();
    // arch
    ctx.strokeStyle = def.roof;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, baseY - 44, 42, Math.PI, 0);
    ctx.stroke();
    // curtain
    ctx.fillStyle = '#9b2226';
    ctx.fillRect(s.x + 30, baseY - 40, 18, 40);
    ctx.fillRect(s.x + s.w - 48, baseY - 40, 18, 40);
    // music notes
    ctx.fillStyle = '#ffd60a';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('♪', cx - 18, baseY - 66 + Math.sin(t * 2) * 3);
    ctx.fillText('♫', cx + 20, baseY - 74 + Math.cos(t * 2) * 3);
  }
  // level stars (top-left) and price tag (top-right), clear of the stall art
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd60a';
  ctx.fillText('★'.repeat(b.level), s.x + 12, s.y + 15);
  ctx.fillStyle = 'rgba(16,20,38,0.85)';
  roundRect(ctx, s.x + s.w - 82, s.y + 5, 70, 20, 10);
  ctx.fill();
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`$${priceAt(def, b.level)} / guest`, s.x + s.w - 47, s.y + 16);
  // name label
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, s.x + 10, s.y + s.h - 22, s.w - 20, 18, 9);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText(def.short, cx, s.y + s.h - 12);
}

function drawHud(ctx, game) {
  ctx.fillStyle = '#141a30';
  ctx.fillRect(0, 0, CANVAS_W, HUD_H);
  ctx.fillStyle = '#f2a541';
  ctx.fillRect(0, HUD_H - 3, CANVAS_W, 3);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  // logo
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillStyle = '#ffd60a';
  ctx.fillText('🏮 Lantern Lane', 16, 26);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#c9d1e3';
  ctx.fillText('Night Market Tycoon', 16, 48);
  // money
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = game.money < 0 ? '#ff8fa3' : '#7bf1a8';
  ctx.fillText(fmtMoney(game.money), 250, 26);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#c9d1e3';
  ctx.fillText(`today ${fmtMoney(game.dayIncome)}`, 250, 48);
  // day
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(`Day ${game.day} / ${TOTAL_DAYS}`, 420, 26);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#c9d1e3';
  ctx.fillText(game.dayEvent.name, 420, 48);
  // day progress bar
  ctx.fillStyle = '#2c3e63';
  roundRect(ctx, 560, 22, 130, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#f2a541';
  roundRect(ctx, 560, 22, 130 * dayProgress(game), 10, 5);
  ctx.fill();
  ctx.fillStyle = '#c9d1e3';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(game.running ? 'lane open' : 'lane closed', 560, 48);
  // served + mood
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(`😊 ${game.served} served`, 720, 26);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#c9d1e3';
  ctx.fillText(`mood: ${moodWord(game)} (${mood(game)}%)`, 720, 48);
  // HUD buttons
  hits.hud = {};
  let bx = 900;
  hits.hud.pause = button(ctx, bx, 14, 74, 36, game.paused ? '▶ Play' : '⏸ Pause');
  bx += 82;
  hits.hud.speed = button(ctx, bx, 14, 54, 36, `${game.speed}×`);
  bx += 62;
  hits.hud.ledger = button(ctx, bx, 14, 76, 36, 'Ledger');
  bx += 84;
  hits.hud.mute = button(ctx, bx, 14, 44, 36, game.muted ? '🔇' : '🔊');
  bx += 52;
  hits.hud.endDay = button(ctx, bx, 14, 92, 36, 'End Day ⏭', { accent: true });
}

function drawBuildPanel(ctx, game) {
  const x = 190;
  const y = 470;
  const w = 900;
  const h = 220;
  panel(ctx, x, y, w, h);
  const slot = SLOTS[game.selectedSlot];
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Build on plot ${game.selectedSlot + 1} — pick a stall (keys 1–5)`, x + 20, y + 26);
  hits.panel.close = button(ctx, x + w - 40, y + 10, 28, 28, '✕');
  hits.buildCards = [];
  const cw = 164;
  const gap = 12;
  BUILD_ORDER.forEach((key, i) => {
    const def = BUILDINGS[key];
    const cx0 = x + 16 + i * (cw + gap);
    const cy0 = y + 46;
    const afford = game.money >= def.cost;
    ctx.fillStyle = afford ? '#232c47' : '#2c2c3a';
    roundRect(ctx, cx0, cy0, cw, 150, 10);
    ctx.fill();
    ctx.strokeStyle = game.selectedBuild === key ? '#ffd60a' : 'rgba(255,255,255,0.2)';
    ctx.lineWidth = game.selectedBuild === key ? 3 : 1;
    ctx.stroke();
    ctx.fillStyle = def.color;
    roundRect(ctx, cx0 + 12, cy0 + 10, cw - 24, 26, 6);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(def.name, cx0 + cw / 2, cy0 + 24);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(fmtMoney(def.cost), cx0 + cw / 2, cy0 + 56);
    ctx.fillStyle = '#ffd60a';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`$${def.price} / guest`, cx0 + cw / 2, cy0 + 78);
    ctx.fillStyle = '#c9d1e3';
    ctx.font = '12px system-ui, sans-serif';
    const words = def.blurb.split(' ');
    let line = '';
    let ly = cy0 + 100;
    for (const word of words) {
      if (ctx.measureText(`${line} ${word}`.trim()).width > cw - 20) {
        ctx.fillText(line.trim(), cx0 + cw / 2, ly);
        ly += 15;
        line = word;
      } else line += ` ${word}`;
    }
    ctx.fillText(line.trim(), cx0 + cw / 2, ly);
    ctx.fillStyle = afford ? '#7bf1a8' : '#ff8fa3';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(afford ? `[${i + 1}] Click to build` : 'Not enough money', cx0 + cw / 2, cy0 + 136);
    hits.buildCards.push({ x: cx0, y: cy0, w: cw, h: 150, key });
  });
}

function drawManagePanel(ctx, game) {
  const b = game.slots[game.selectedBuilding];
  if (!b) return;
  const def = BUILDINGS[b.type];
  const x = 330;
  const y = 470;
  const w = 620;
  const h = 200;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = def.color;
  roundRect(ctx, x + 20, y + 18, 10, 64, 4);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText(`${def.name} — Level ${b.level} ${'★'.repeat(b.level)}`, x + 44, y + 30);
  ctx.fillStyle = '#c9d1e3';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(def.blurb, x + 44, y + 56);
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(
    `$${priceAt(def, b.level)} per guest  •  upkeep ${fmtMoney(def.upkeep * b.level)} / day  •  sell for ${fmtMoney(sellValue(def, b.level))}`,
    x + 20,
    y + 100,
  );
  hits.panel.close = button(ctx, x + w - 40, y + 10, 28, 28, '✕');
  const up = upgradeCost(def, b.level);
  hits.panel.upgrade = button(
    ctx,
    x + 20,
    y + 128,
    260,
    44,
    up === null ? 'Max level reached' : `Upgrade to Lv${b.level + 1} — ${fmtMoney(up)}`,
    { disabled: up === null || game.money < up, accent: true },
  );
  hits.panel.sell = button(ctx, x + 300, y + 128, 150, 44, `Sell (${fmtMoney(sellValue(def, b.level))})`);
  ctx.fillStyle = '#c9d1e3';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Upgrades pay 40% more per guest and serve faster.', x + 20, y + 186);
}

function drawLedger(ctx, game) {
  panel(ctx, 340, 130, 600, 420);
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('📒 Weekly Ledger', 370, 160);
  hits.panel.close = button(ctx, 900, 142, 28, 28, '✕');
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#c9d1e3';
  const rows = [['Day', 'Event', 'Income', 'Upkeep', 'Profit']];
  for (const r of game.ledger) rows.push([`Day ${r.day}`, r.event, fmtMoney(r.income), fmtMoney(-r.upkeep), fmtMoney(r.profit)]);
  rows.push(['So far', '', fmtMoney(game.ledger.reduce((s, r) => s + r.income, 0)), fmtMoney(-game.ledger.reduce((s, r) => s + r.upkeep, 0)), fmtMoney(totalProfit(game))]);
  const colX = [370, 450, 620, 720, 820];
  let y = 195;
  rows.forEach((row, ri) => {
    ctx.fillStyle = ri === 0 ? '#8ecae6' : ri === rows.length - 1 ? '#ffd60a' : '#fff';
    ctx.font = ri === 0 || ri === rows.length - 1 ? 'bold 14px system-ui, sans-serif' : '14px system-ui, sans-serif';
    row.forEach((cell, ci) => ctx.fillText(cell, colX[ci], y));
    y += 30;
    if (ri === 0 || ri === rows.length - 2) {
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.beginPath();
      ctx.moveTo(370, y - 12);
      ctx.lineTo(910, y - 12);
      ctx.stroke();
    }
  });
  ctx.fillStyle = '#c9d1e3';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Rainy days thin the crowd — bubble tea sells 1.5× in the rain.', 370, y + 30);
  ctx.fillText('A Moonlight Stage lifts every other stall by 25%.', 370, y + 52);
}

function drawMessage(ctx, game) {
  if (game.messageTimer <= 0) return;
  ctx.globalAlpha = Math.min(1, game.messageTimer);
  ctx.fillStyle = 'rgba(16,20,38,0.9)';
  ctx.font = 'bold 15px system-ui, sans-serif';
  const w = ctx.measureText(game.message).width + 32;
  roundRect(ctx, (CANVAS_W - w) / 2, 84, w, 34, 17);
  ctx.fill();
  ctx.fillStyle = '#ffd60a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(game.message, CANVAS_W / 2, 102);
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, game, t) {
  drawSky(ctx, game, t);
  // festive stalls silhouetted on the title lane
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, 470, CANVAS_W, 250);
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🏮 Lantern Lane', CANVAS_W / 2, 210);
  ctx.fillStyle = '#fff';
  ctx.font = '28px Georgia, serif';
  ctx.fillText('A Night Market Tycoon', CANVAS_W / 2, 268);
  ctx.fillStyle = '#c9d1e3';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Build stalls on an empty lane. Serve the evening crowd. Survive seven nights and bank a profit.', CANVAS_W / 2, 312);
  ctx.fillText('Rain thins the crowd, festivals pack it in — and a Moonlight Stage lifts every stall around it.', CANVAS_W / 2, 338);
  hits.title.start = button(ctx, CANVAS_W / 2 - 130, 390, 260, 56, '▶  Open the Lane', { accent: true, font: 'bold 20px system-ui, sans-serif' });
  ctx.fillStyle = '#c9d1e3';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Click a plot to build  •  Click a stall to upgrade or sell  •  Keys 1–5 pick a stall  •  Space pauses  •  L opens the ledger', CANVAS_W / 2, 478);
  ctx.fillText('Five stall types, upgrades, weather, festivals, and a weekly profit reckoning.', CANVAS_W / 2, 502);
  if (game.bestProfit > 0) {
    ctx.fillStyle = '#ffd60a';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`Best week so far: ${fmtMoney(game.bestProfit)} profit`, CANVAS_W / 2, 540);
  }
  // lantern row
  for (let i = 0; i < 7; i++) {
    const lx = 140 + i * 160;
    const ly = 620 + Math.sin(t * 1.5 + i) * 6;
    ctx.fillStyle = ['#ff6b6b', '#ffd60a', '#ff8fa3'][i % 3];
    ctx.beginPath();
    ctx.ellipse(lx, ly, 22, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillRect(lx - 4, ly - 8, 8, 10);
  }
}

function drawDayEnd(ctx, game) {
  const row = game.ledger[game.ledger.length - 1];
  ctx.fillStyle = 'rgba(10, 12, 26, 0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  panel(ctx, 340, 150, 600, 380);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText(`Day ${row.day} closes — ${row.event}`, 640, 195);
  ctx.fillStyle = '#fff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(`Income   ${fmtMoney(row.income)}`, 640, 250);
  ctx.fillText(`Upkeep   −${fmtMoney(row.upkeep)}`, 640, 284);
  ctx.fillStyle = row.profit >= 0 ? '#7bf1a8' : '#ff8fa3';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`Profit   ${fmtMoney(row.profit)}`, 640, 326);
  ctx.fillStyle = '#c9d1e3';
  ctx.font = '15px system-ui, sans-serif';
  const tip =
    row.profit < 0
      ? 'A losing day — check the ledger: rain days favour bubble tea, and empty plots earn nothing.'
      : row.day === TOTAL_DAYS - 1
        ? 'One night left. Make it count — a festival crowd pays for everything.'
        : 'The lane is yours. Build, upgrade, and keep the crowd happy.';
  ctx.fillText(tip, 640, 372);
  ctx.fillStyle = '#fff';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(`Week so far: ${fmtMoney(totalProfit(game))} profit  •  ${game.served} guests served`, 640, 420);
  hits.dayEnd.next = button(ctx, 640 - 130, 452, 260, 50, game.day >= TOTAL_DAYS ? 'See the Week' : `▶  Open Day ${game.day + 1}`, { accent: true, font: 'bold 18px system-ui, sans-serif' });
}

function drawProfit(ctx, game) {
  drawSky(ctx, game, 0);
  drawGround(ctx);
  panel(ctx, 240, 80, 800, 560);
  const total = totalProfit(game);
  const stars = STAR_PROFIT.filter((p) => total >= p).length;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('🏮 The Week Is Done', 640, 125);
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillStyle = total >= 0 ? '#7bf1a8' : '#ff8fa3';
  ctx.fillText(`Total profit: ${fmtMoney(total)}`, 640, 180);
  ctx.font = '34px system-ui, sans-serif';
  ctx.fillStyle = '#ffd60a';
  ctx.fillText('★'.repeat(stars) + '☆'.repeat(3 - stars), 640, 222);
  ctx.fillStyle = '#c9d1e3';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(
    stars === 3 ? 'A legendary week — the lane sings your name.' : stars === 2 ? 'A fine week — one more festival push and it would be legendary.' : stars === 1 ? 'The lane survived. Upgrade stalls and mind the rain next week.' : 'A hard week. Fill every plot early and upgrade what earns.',
    640,
    252,
  );
  // ledger table
  ctx.textAlign = 'left';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = '#8ecae6';
  const colX = [300, 400, 590, 700, 810];
  const head = ['Day', 'Event', 'Income', 'Upkeep', 'Profit'];
  head.forEach((h, i) => ctx.fillText(h, colX[i], 292));
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(300, 306);
  ctx.lineTo(980, 306);
  ctx.stroke();
  let y = 330;
  ctx.font = '15px system-ui, sans-serif';
  for (const r of game.ledger) {
    ctx.fillStyle = '#fff';
    ctx.fillText(`Day ${r.day}`, colX[0], y);
    ctx.fillText(r.event, colX[1], y);
    ctx.fillText(fmtMoney(r.income), colX[2], y);
    ctx.fillText(fmtMoney(-r.upkeep), colX[3], y);
    ctx.fillStyle = r.profit >= 0 ? '#7bf1a8' : '#ff8fa3';
    ctx.fillText(fmtMoney(r.profit), colX[4], y);
    y += 28;
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(300, y - 8);
  ctx.lineTo(980, y - 8);
  ctx.stroke();
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('TOTAL', colX[0], y + 14);
  ctx.fillText(fmtMoney(game.ledger.reduce((s, r) => s + r.income, 0)), colX[2], y + 14);
  ctx.fillText(fmtMoney(-game.ledger.reduce((s, r) => s + r.upkeep, 0)), colX[3], y + 14);
  ctx.fillText(fmtMoney(total), colX[4], y + 14);
  ctx.fillStyle = '#c9d1e3';
  ctx.font = '14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${game.served} guests served over ${TOTAL_DAYS} nights  •  ${game.stats.built} stalls built  •  ${game.stats.upgraded} upgrades`, 640, y + 52);
  hits.profit.again = button(ctx, 640 - 130, 580, 260, 50, '↻  Play Again', { accent: true, font: 'bold 18px system-ui, sans-serif' });
}

export function draw(ctx, game, t) {
  hits.slots = [];
  hits.buildCards = [];
  hits.panel = {};
  if (game.screen === 'title') {
    drawTitle(ctx, game, t);
    return;
  }
  drawSky(ctx, game, t);
  drawGround(ctx);
  for (let i = 0; i < SLOTS.length; i++) {
    drawBuilding(ctx, game, i, t);
    hits.slots.push({ ...SLOTS[i], index: i });
  }
  // customers walk the lane between the two rows
  for (const c of game.customers) drawCustomer(ctx, c);
  // coin floats
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of game.floats) {
    ctx.globalAlpha = 1 - f.t / 1.2;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - f.t * 30);
  }
  ctx.globalAlpha = 1;
  if (game.rain && game.running) drawRain(ctx, t);
  drawHud(ctx, game);
  if (game.selectedSlot >= 0 && !game.slots[game.selectedSlot]) drawBuildPanel(ctx, game);
  if (game.selectedBuilding >= 0 && game.slots[game.selectedBuilding]) drawManagePanel(ctx, game);
  if (game.showLedger) drawLedger(ctx, game);
  drawMessage(ctx, game);
  if (game.screen === 'dayEnd') drawDayEnd(ctx, game);
  if (game.screen === 'profit') drawProfit(ctx, game);
  if (game.paused && game.screen === 'play') {
    ctx.fillStyle = 'rgba(10,12,26,0.45)';
    ctx.fillRect(0, HUD_H, CANVAS_W, CANVAS_H - HUD_H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 36px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Paused — Space to resume', CANVAS_W / 2, CANVAS_H / 2);
  }
}
