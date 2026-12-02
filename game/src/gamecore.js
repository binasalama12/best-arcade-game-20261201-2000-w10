// gamecore.js — the state machine of Obsidian Deepbreak: title, play and
// game over; score and the chained combo multiplier; lives and rounds; the
// descent clock and the danger line; orb-cell collisions; LANCE bolts; score
// floaters; and the two ways a run ends — the wall lands, or the lives run out.
import {
  BALL_BASE_SPEED, BALL_ROUND_GAIN, DESCENT_SECONDS, SCORE_CELL, SCORE_CORE_MULT,
  START_LIVES, W, H, PADDLE_Y,
} from './config.js';
import { mulberry32 } from './random.js';
import { aliveCount, buildFormation, clearBottomRow, descend, touchesDanger } from './field.js';
import { enforceFlight, makeBall, stepBall } from './ball.js';
import { makePaddle, paddleCentre, stepPaddle } from './paddle.js';
import { boonOn, grantBoon, makePowers, maybeDropCapsule, stepPowers } from './powers.js';

export function orbSpeedForRound(round) {
  return BALL_BASE_SPEED * Math.pow(1 + BALL_ROUND_GAIN, round - 1);
}
export function multiplierForChain(chain) { return Math.min(9, 1 + Math.floor(chain / 2)); }

export function makeGame(seed, audio) {
  const G = {
    seed, rng: mulberry32(seed), audio,
    screen: 'title', paused: false, time: 0,
    score: 0, hiScore: 0, lives: START_LIVES, round: 1,
    chain: 0, cells: [], balls: [], paddle: makePaddle(W / 2),
    powers: makePowers(), bolts: [], floaters: [],
    descentIn: DESCENT_SECONDS, overCause: '', warnTick: 0, serveWait: 0,
  };
  G.setRound = (n) => {
    G.round = n;
    G.cells = buildFormation(G.rng, n);
    G.descentIn = DESCENT_SECONDS;
  };
  G.serveOrb = () => {
    const speed = orbSpeedForRound(G.round);
    const ang = (G.rng() * 0.7 + 0.4) * (G.rng() < 0.5 ? -1 : 1); // up-left or up-right
    const b = makeBall(paddleCentre(G.paddle), PADDLE_Y - 26, Math.sin(ang) * speed, -Math.cos(ang) * speed);
    G.balls = [b];
    return b;
  };
  G.addFloater = (x, y, text, big, color) => {
    G.floaters.push({ x, y, text, big: !!big, color: color || '#ffb020', life: big ? 1.5 : 1.0 });
  };
  // damageCell applies one hit through the real scoring rules: chain grows,
  // the multiplier follows, cores pay x10, a destroyed cell may shed a boon.
  G.damageCell = (cell) => {
    if (!cell.alive) return 0;
    cell.hp -= 1;
    if (cell.hp > 0) { G.audio?.crack(); return 0; }
    cell.alive = false;
    G.chain += 1;
    const mult = multiplierForChain(G.chain);
    const gained = SCORE_CELL * mult * (cell.core ? SCORE_CORE_MULT : 1);
    G.score += gained;
    if (G.score > G.hiScore) G.hiScore = G.score;
    G.addFloater(cell.x + cell.w / 2, cell.y + cell.h / 2, `+${gained}`, cell.core, cell.core ? '#ffcf4d' : '#ffb020');
    G.audio?.breakCell(cell.core);
    maybeDropCapsule(G.powers, G.rng, cell.x + cell.w / 2, cell.y + cell.h / 2);
    return gained;
  };
  G.descendNow = () => {
    descend(G.cells);
    G.descentIn = DESCENT_SECONDS;
    if (touchesDanger(G.cells)) {
      clearBottomRow(G.cells);
      G.loseLife('THE WALL LANDED ON THE KEEL LINE');
    }
  };
  G.loseLife = (cause) => {
    if (G.screen !== 'play') return;
    G.lives -= 1;
    G.audio?.lose();
    if (G.lives <= 0) { G.gameOver(cause || 'THE ORBS WERE LOST TO THE DEEP'); return; }
    G.chain = 0;
    G.serveWait = 0.9;
    G.serveOrb();
  };
  G.gameOver = (cause) => {
    G.screen = 'over';
    G.overCause = cause;
    if (G.score > G.hiScore) G.hiScore = G.score;
    G.audio?.over();
  };
  G.startRun = () => {
    G.score = 0; G.lives = START_LIVES; G.chain = 0;
    G.powers = makePowers(); G.bolts = []; G.floaters = [];
    G.paddle = makePaddle(W / 2);
    G.rng = mulberry32(G.seed);
    G.setRound(1);
    G.serveOrb();
    G.serveWait = 0;
    G.screen = 'play'; G.paused = false;
  };
  return G;
}

function collideBallsWithCells(G) {
  for (const b of G.balls) {
    for (const c of G.cells) {
      if (!c.alive) continue;
      const nx = Math.max(c.x, Math.min(b.x, c.x + c.w));
      const ny = Math.max(c.y, Math.min(b.y, c.y + c.h));
      const dx = b.x - nx, dy = b.y - ny;
      if (dx * dx + dy * dy > b.r * b.r) continue;
      // Bounce off the shallower penetration axis, then apply the hit.
      if (Math.abs(dx) > Math.abs(dy)) b.vx = dx > 0 ? Math.abs(b.vx) : -Math.abs(b.vx);
      else b.vy = dy > 0 ? Math.abs(b.vy) : -Math.abs(b.vy);
      enforceFlight(b, orbSpeedForRound(G.round));
      G.damageCell(c);
      break;
    }
  }
}

function stepBolts(G, dt) {
  const kept = [];
  for (const bolt of G.bolts) {
    bolt.y -= 720 * dt;
    let hit = null;
    for (const c of G.cells) {
      if (c.alive && bolt.x >= c.x && bolt.x <= c.x + c.w && bolt.y >= c.y && bolt.y <= c.y + c.h) { hit = c; break; }
    }
    if (hit) { G.damageCell(hit); continue; }
    if (bolt.y > 70) kept.push(bolt);
  }
  G.bolts = kept;
}

// stepGame advances the whole game one fixed step. `auto` (attract mode and
// screenshot staging) steers the keel after the lowest orb by itself.
export function stepGame(G, dt, input, auto) {
  G.time += dt;
  for (const f of G.floaters) { f.y -= 34 * dt; f.life -= dt; }
  G.floaters = G.floaters.filter((f) => f.life > 0);

  if (G.screen === 'title') {
    // Attract mode: a ghost keel bats a lone orb against a half wall.
    if (G.cells.length === 0) { G.setRound(1); G.serveOrb(); }
    autoPlay(G, dt);
    return;
  }
  if (G.screen !== 'play' || G.paused) return;

  if (auto) steerAuto(G, dt); else stepPaddle(G.paddle, dt, input);
  G.paddle.wide = boonOn(G.powers, 'SPAN');

  if (G.serveWait > 0) { G.serveWait -= dt; return; }

  const speed = orbSpeedForRound(G.round);
  const survivors = [];
  for (const b of G.balls) {
    const ev = stepBall(b, dt, G.paddle, speed, boonOn(G.powers, 'MAGNET'), () => G.audio?.bounce());
    if (ev === 'keel') { G.chain = 0; G.audio?.keel(); survivors.push(b); }
    else if (ev === 'lost') {
      if (G.balls.length - (G.balls.length - survivors.length) <= 1 && survivors.length === 0 && G.balls.indexOf(b) === G.balls.length - 1) {
        // last orb gone — handled after the loop
      }
    } else survivors.push(b);
  }
  const lostAll = G.balls.length > 0 && survivors.length === 0;
  G.balls = survivors;
  if (lostAll) { G.loseLife('THE ORBS WERE LOST TO THE DEEP'); return; }

  collideBallsWithCells(G);

  stepPowers(G.powers, dt, G.paddle, (kind, x, y) => {
    const granted = grantBoon(G.powers, kind);
    if (!granted) { G.addFloater(x, y - 18, 'BOONS FULL', false, '#9d94c7'); return; }
    G.addFloater(x, y - 18, kind === 'LANTERN' ? 'LANTERN!' : `${kind}!`, kind === 'LANTERN', '#2dd4bf');
    if (kind === 'LANTERN') G.audio?.lantern(); else G.audio?.boon();
    if (kind === 'TWIN' && G.balls.length === 1) {
      const src = G.balls[0];
      const twin = makeBall(src.x, src.y, -src.vx, src.vy);
      enforceFlight(twin, speed);
      G.balls.push(twin);
    }
  });
  if (!boonOn(G.powers, 'TWIN') && G.balls.length > 1) G.balls.length = 1;

  if (boonOn(G.powers, 'LANCE')) {
    if (G.powers.lanceCd <= 0) {
      G.powers.lanceCd = 0.22;
      G.bolts.push({ x: paddleCentre(G.paddle) - 26, y: PADDLE_Y - 10 });
      G.bolts.push({ x: paddleCentre(G.paddle) + 26, y: PADDLE_Y - 10 });
    }
  }
  stepBolts(G, dt);

  // The descent clock: blink and beep inside the last three seconds.
  G.descentIn -= dt;
  if (G.descentIn <= 3 && G.descentIn + dt > 0) {
    G.warnTick -= dt;
    if (G.warnTick <= 0) { G.warnTick = 0.5; G.audio?.warn(); }
  }
  if (G.descentIn <= 0) G.descendNow();
  if (G.screen !== 'play') return;

  if (aliveCount(G.cells) === 0) {
    const next = G.round + 1;
    G.audio?.round();
    G.setRound(next);
    G.chain = 0;
    G.serveOrb();
  }
}

// steerAuto only moves the keel (toward the lowest orb); the caller still
// steps the orbs once, through the normal rules — no double-stepping.
function steerAuto(G, dt) {
  let target = null;
  for (const b of G.balls) if (!target || b.y > target.y) target = b;
  const fake = { left: false, right: false, mouseActive: true, mouseX: target ? target.x : W / 2 };
  stepPaddle(G.paddle, dt, fake);
}

function autoPlay(G, dt) {
  // Steer toward the lowest orb with a human-ish lag, using the real paddle.
  let target = null;
  for (const b of G.balls) if (!target || b.y > target.y) target = b;
  const fake = { left: false, right: false, mouseActive: true, mouseX: target ? target.x : W / 2 };
  stepPaddle(G.paddle, dt, fake);
  const speed = orbSpeedForRound(G.round);
  const kept = [];
  for (const b of G.balls) {
    const ev = stepBall(b, dt, G.paddle, speed, false, () => {});
    if (ev !== 'lost') kept.push(b);
  }
  G.balls = kept;
  if (G.screen === 'play' && G.balls.length === 0) { G.loseLife('THE ORBS WERE LOST TO THE DEEP'); return; }
  if (G.screen === 'title' && G.balls.length === 0) G.serveOrb();
  collideBallsWithCells(G);
}
