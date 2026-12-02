// Lantern Lane — sound: every effect is synthesized with WebAudio, no audio
// files. The context starts on the player's first click, as browsers require.
let ctx = null;

export function ensureAudio(muted) {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type, gain, when = 0) {
  if (!ctx) return;
  try {
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  } catch {
    // Sound is garnish; a blocked context never stops the game.
  }
}

export function sfx(game, name) {
  if (game.muted) return;
  if (!ensureAudio(false)) return;
  if (name === 'coin') {
    tone(1320, 0.12, 'sine', 0.12);
    tone(1760, 0.18, 'sine', 0.1, 0.06);
  } else if (name === 'build') {
    tone(220, 0.15, 'triangle', 0.16);
    tone(330, 0.2, 'triangle', 0.14, 0.08);
  } else if (name === 'error') {
    tone(160, 0.2, 'square', 0.07);
  } else if (name === 'click') {
    tone(660, 0.06, 'sine', 0.08);
  } else if (name === 'day') {
    tone(523, 0.25, 'sine', 0.12);
    tone(659, 0.25, 'sine', 0.12, 0.12);
    tone(784, 0.4, 'sine', 0.12, 0.24);
  } else if (name === 'win') {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'sine', 0.12, i * 0.13));
  }
}
