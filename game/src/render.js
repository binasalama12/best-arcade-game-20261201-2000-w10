// render.js — every pixel of Obsidian Deepbreak: the glass-deep backdrop,
// the octagon wall, orbs with trails, the keel, capsules, bolts, floaters,
// the DARKNESS vignette (only the orb and keel carry light, unless LANTERN
// burns), the full HUD, and the title / game-over screens. All vector-drawn.
import { BOON_LETTER, DANGER_Y, H, PADDLE_H, PADDLE_Y, PAL, W, WALL_LEFT, WALL_RIGHT, WALL_TOP } from './config.js';
import { boonOn } from './powers.js';
import { multiplierForChain } from './gamecore.js';

const darkLayer = document.createElement('canvas');
darkLayer.width = W; darkLayer.height = H;

function octagonPath(ctx, cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI / 8) + i * (Math.PI / 4);
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function cellColor(c) {
  if (c.core) return PAL.core;
  return c.hp === 3 ? PAL.hp3 : c.hp === 2 ? PAL.hp2 : PAL.hp1;
}

function drawWorld(ctx, G) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, PAL.bgDeep); g.addColorStop(1, PAL.bg);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Faint deep strata lines, like seams in glass.
  ctx.strokeStyle = 'rgba(109,40,184,0.16)'; ctx.lineWidth = 1;
  for (let y = 120; y < H; y += 76) { ctx.beginPath(); ctx.moveTo(WALL_LEFT, y); ctx.lineTo(WALL_RIGHT, y); ctx.stroke(); }
  // Side walls and ceiling.
  ctx.fillStyle = '#241546';
  ctx.fillRect(WALL_LEFT - 6, WALL_TOP, 4, H - WALL_TOP);
  ctx.fillRect(WALL_RIGHT + 2, WALL_TOP, 4, H - WALL_TOP);
  ctx.fillRect(WALL_LEFT - 6, WALL_TOP - 4, W - 2 * WALL_LEFT + 12, 4);

  // The danger line: dashed blood red, labelled.
  ctx.save();
  ctx.strokeStyle = PAL.danger; ctx.lineWidth = 2; ctx.setLineDash([14, 10]);
  ctx.globalAlpha = 0.65 + 0.35 * Math.sin(G.time * 5);
  ctx.beginPath(); ctx.moveTo(WALL_LEFT, DANGER_Y); ctx.lineTo(WALL_RIGHT, DANGER_Y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = PAL.danger; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'left';
  ctx.fillText('DANGER — THE WALL MUST NOT LAND HERE', WALL_LEFT + 6, DANGER_Y - 8);
  ctx.restore();

  // The octagon wall: glass cells with a bright rim, cores pulsing gold.
  for (const c of G.cells) {
    if (!c.alive) continue;
    ctx.save();
    if (c.core) { ctx.shadowColor = PAL.core; ctx.shadowBlur = 14 + 6 * Math.sin(G.time * 6); }
    ctx.fillStyle = cellColor(c);
    ctx.globalAlpha = c.core ? 0.95 : 0.82;
    const inset = c.core ? 3 : 1.5;
    ctx.fillRect(c.x + inset, c.y + inset, c.w - inset * 2, c.h - inset * 2);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = c.core ? '#fff3c4' : 'rgba(232,227,255,0.5)';
    ctx.lineWidth = c.core ? 2 : 1;
    ctx.strokeRect(c.x + inset, c.y + inset, c.w - inset * 2, c.h - inset * 2);
    if (c.core) {
      ctx.fillStyle = '#7a2b00'; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'center';
      ctx.fillText('×10', c.x + c.w / 2, c.y + c.h / 2 + 5);
    } else if (c.hp > 1) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
      ctx.fillText(String(c.hp), c.x + c.w / 2, c.y + c.h / 2 + 4);
    }
    ctx.restore();
  }

  // LANCE bolts.
  ctx.fillStyle = '#ff5d7a';
  for (const b of G.bolts) ctx.fillRect(b.x - 2.5, b.y - 16, 5, 18);

  // Capsules: dark glass pills with a bright letter.
  for (const cap of G.powers.capsules) {
    ctx.save();
    ctx.shadowColor = PAL.teal; ctx.shadowBlur = 10;
    ctx.fillStyle = PAL.capsule;
    ctx.beginPath(); ctx.roundRect(cap.x - 17, cap.y - 13, 34, 26, 13); ctx.fill();
    ctx.strokeStyle = PAL.teal; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = PAL.text; ctx.font = 'bold 16px monospace'; ctx.textAlign = 'center';
    ctx.fillText(BOON_LETTER[cap.kind], cap.x, cap.y + 6);
    ctx.restore();
  }

  // Orbs: trail, glow, hot core.
  for (const b of G.balls) {
    b.trail.forEach((t, i) => {
      ctx.globalAlpha = (i / b.trail.length) * 0.3;
      ctx.fillStyle = PAL.orbGlow;
      ctx.beginPath(); ctx.arc(t.x, t.y, b.r * (0.4 + 0.5 * i / b.trail.length), 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.shadowColor = PAL.orbGlow; ctx.shadowBlur = 18;
    ctx.fillStyle = PAL.orb;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // The keel.
  const p = G.paddle;
  ctx.save();
  ctx.shadowColor = PAL.keelEdge; ctx.shadowBlur = 12;
  ctx.fillStyle = PAL.keel;
  ctx.beginPath(); ctx.roundRect(p.x, PADDLE_Y, p.w, PADDLE_H, 8); ctx.fill();
  ctx.fillStyle = PAL.keelEdge;
  ctx.fillRect(p.x + 6, PADDLE_Y + PADDLE_H - 4, p.w - 12, 3);
  ctx.restore();

  // Floaters ride above the dark.
  for (const f of G.floaters) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, f.life);
    ctx.fillStyle = f.color;
    ctx.font = f.big ? 'bold 44px monospace' : 'bold 21px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}

// DARKNESS: a near-black sheet over the world with pools of light punched
// around each orb and the keel. LANTERN burning = no sheet at all.
function drawDarkness(ctx, G) {
  if (boonOn(G.powers, 'LANTERN')) return;
  const d = darkLayer.getContext('2d');
  d.clearRect(0, 0, W, H);
  d.globalCompositeOperation = 'source-over';
  d.fillStyle = 'rgba(3,1,10,0.66)';
  d.fillRect(0, 0, W, H);
  d.globalCompositeOperation = 'destination-out';
  const punch = (x, y, r, strength) => {
    const gr = d.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(0,0,0,${strength})`);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    d.fillStyle = gr;
    d.beginPath(); d.arc(x, y, r, 0, Math.PI * 2); d.fill();
  };
  for (const b of G.balls) punch(b.x, b.y, 250, 0.97);
  punch(G.paddle.x + G.paddle.w / 2, PADDLE_Y, 215, 0.9);
  ctx.drawImage(darkLayer, 0, 0);
}

function drawHUD(ctx, G) {
  ctx.save();
  ctx.fillStyle = 'rgba(7,4,13,0.92)';
  ctx.fillRect(0, 0, W, 56);
  ctx.strokeStyle = '#3b2566'; ctx.beginPath(); ctx.moveTo(0, 56); ctx.lineTo(W, 56); ctx.stroke();
  ctx.fillStyle = PAL.text; ctx.font = 'bold 26px monospace'; ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${String(G.score).padStart(6, '0')}`, 26, 38);
  ctx.fillStyle = PAL.teal; ctx.textAlign = 'center';
  ctx.fillText(`ROUND ${G.round}`, W / 2, 38);
  ctx.fillStyle = PAL.text; ctx.textAlign = 'right';
  ctx.fillText(`HI-SCORE ${String(G.hiScore).padStart(6, '0')}`, W - 26, 38);

  const mult = multiplierForChain(G.chain);
  if (mult >= 2) {
    ctx.fillStyle = PAL.amber; ctx.font = 'bold 40px monospace'; ctx.textAlign = 'right';
    ctx.fillText(`×${mult} COMBO`, W - 26, 104);
    ctx.fillStyle = PAL.dim; ctx.font = 'bold 17px monospace';
    ctx.fillText(`${G.chain} chained`, W - 26, 130);
  }

  // Bottom bar: lives as little octagons, boon timers centre, descent right.
  ctx.fillStyle = PAL.text; ctx.font = 'bold 18px monospace'; ctx.textAlign = 'left';
  ctx.fillText('LIVES', 26, H - 18);
  for (let i = 0; i < G.lives; i++) {
    ctx.fillStyle = PAL.hp1; ctx.strokeStyle = PAL.text; ctx.lineWidth = 1;
    octagonPath(ctx, 108 + i * 34, H - 25, 11); ctx.fill(); ctx.stroke();
  }
  ctx.textAlign = 'center';
  const active = Object.entries(G.powers.timers).filter(([, t]) => t > 0);
  const label = active.map(([k, t]) => `${k} ${k === 'TWIN' ? '∞' : Math.ceil(t) + 's'}`).join('   ');
  if (label) { ctx.fillStyle = PAL.teal; ctx.font = 'bold 18px monospace'; ctx.fillText(label, W / 2, H - 18); }
  const urgent = G.descentIn <= 3.05;
  ctx.fillStyle = urgent ? PAL.danger : PAL.dim;
  ctx.font = 'bold 20px monospace'; ctx.textAlign = 'right';
  // Urgent pulses in brightness but never vanishes — the countdown must stay
  // readable in every single frame, screenshots included.
  if (urgent) ctx.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(G.time * 6));
  ctx.fillText(`NEXT DESCENT ${Math.max(0, Math.ceil(G.descentIn))}s`, W - 26, H - 18);
  ctx.globalAlpha = 1;
  ctx.restore();
}

function centreText(ctx, text, y, font, color) {
  ctx.fillStyle = color; ctx.font = font; ctx.textAlign = 'center';
  ctx.fillText(text, W / 2, y);
}

export function drawGame(ctx, G) {
  drawWorld(ctx, G);
  drawDarkness(ctx, G);
  drawHUD(ctx, G);
  if (G.screen === 'title') {
    ctx.fillStyle = 'rgba(3,1,10,0.55)'; ctx.fillRect(0, 0, W, H);
    centreText(ctx, 'OBSIDIAN', 240, 'bold 92px monospace', PAL.text);
    centreText(ctx, 'DEEPBREAK', 330, 'bold 92px monospace', PAL.hp2);
    centreText(ctx, 'Break the deep wall by lantern light — chain cells for ×9, crack the ×10 cores.', 386, '20px monospace', PAL.dim);
    centreText(ctx, 'The wall sinks every 20 seconds. Do not let it land.', 418, '20px monospace', PAL.dim);
    centreText(ctx, 'CLICK OR PRESS ENTER', 486, 'bold 30px monospace', PAL.amber);
    centreText(ctx, 'Mouse or ← → / A D to steer the keel · P pauses', 526, '17px monospace', PAL.dim);
  }
  if (G.screen === 'over') {
    ctx.fillStyle = 'rgba(3,1,10,0.72)'; ctx.fillRect(0, 0, W, H);
    centreText(ctx, 'GAME OVER', 218, 'bold 84px monospace', PAL.danger);
    centreText(ctx, G.overCause, 262, 'bold 19px monospace', PAL.dim);
    centreText(ctx, `FINAL SCORE ${G.score}`, 348, 'bold 52px monospace', PAL.text);
    centreText(ctx, `ROUND ${G.round} REACHED`, 402, 'bold 30px monospace', PAL.teal);
    centreText(ctx, `HI-SCORE ${G.hiScore}`, 446, 'bold 26px monospace', PAL.amber);
    centreText(ctx, 'PRESS ENTER OR R TO PLAY AGAIN', 516, 'bold 26px monospace', PAL.text);
  }
  if (G.paused && G.screen === 'play') {
    ctx.fillStyle = 'rgba(3,1,10,0.6)'; ctx.fillRect(0, 0, W, H);
    centreText(ctx, 'PAUSED', 360, 'bold 54px monospace', PAL.text);
  }
}
