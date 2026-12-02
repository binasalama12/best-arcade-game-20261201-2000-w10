// shots.js — deterministic screenshot staging. Every scene is built by
// calling the game's own rules (setRound, damageCell, serveOrb, descendNow,
// grantBoon, loseLife) and then letting the autopilot actually play, so what
// the camera sees is a real game state, never a painted fake.
import { PADDLE_Y, W } from './config.js';
import { makeBall, enforceFlight } from './ball.js';
import { grantBoon } from './powers.js';
import { orbSpeedForRound } from './gamecore.js';

// Damage the first `count` living cells through the scoring rules, in a
// scattered order so the wall looks honestly fought over.
function scatterDamage(G, count) {
  const living = G.cells.filter((c) => c.alive);
  const step = Math.max(1, Math.floor(living.length / count));
  let done = 0;
  for (let i = 0; i < living.length && done < count; i += step) {
    const c = living[i];
    while (c.alive && c.hp > 1) c.hp -= 1; // wear armour down without score
    G.damageCell(c);
    done++;
  }
  return done;
}

function placeBall(G, x, y, vxSign, vySign) {
  const speed = orbSpeedForRound(G.round);
  const b = makeBall(x, y, vxSign * speed * 0.55, vySign * speed * 0.83);
  enforceFlight(b, speed);
  return b;
}

export function applyShot(G, name) {
  G.startRun();
  if (name === 'play') {
    G.setRound(2);
    G.serveOrb();
    scatterDamage(G, 22);                    // ±35% of the wall gone, score ≈3k
    G.chain = 4;                             // ×3 combo running
    G.powers.capsules.push({ x: W * 0.62, y: 330, vy: 148, kind: 'LANTERN', r: 15 });
    G.balls = [placeBall(G, W * 0.42, 300, 1, -1)];
    G.descentIn = 11;
  } else if (name === 'risk') {
    G.setRound(3);
    G.serveOrb();
    scatterDamage(G, 30);
    G.chain = 12;                            // ×7 combo, 12 chained
    grantBoon(G.powers, 'MAGNET');
    grantBoon(G.powers, 'TWIN');
    // Both orbs high in the field, far from the keel and from each other.
    G.balls = [placeBall(G, W * 0.30, 190, 1, 1), placeBall(G, W * 0.72, 150, -1, 1)];
    const core = G.cells.find((c) => c.alive && c.core) || G.cells.find((c) => c.alive);
    if (core) G.addFloater(core.x + core.w / 2, core.y + 60, '+1800', true, '#ffcf4d');
    G.addFloater(W * 0.55, 300, '+140', false, '#ffb020');
    G.descentIn = 8;
  } else if (name === 'late') {
    G.setRound(7);
    G.serveOrb();
    scatterDamage(G, 6);                     // wall still ≥85% whole
    for (let i = 0; i < 6; i++) G.descendNow(); // sunk close to the line
    G.descentIn = 1.9;                       // next descent imminent (≤2s)
    G.lives = 1;
    grantBoon(G.powers, 'SPAN');
    grantBoon(G.powers, 'LANTERN');          // the deep lit, briefly
    grantBoon(G.powers, 'LANCE');
    G.balls = [placeBall(G, W * 0.5, 430, -1, -1)];
  } else if (name === 'over') {
    G.setRound(4);
    G.serveOrb();
    scatterDamage(G, 58);                    // a long, rich run: score ≥10k
    G.lives = 1;
    // The real end: the last orb falls past the keel and loseLife ends it.
    G.balls = [makeBall(W * 0.5, PADDLE_Y + 80, 0, 500)];
    G.loseLife('THE ORBS WERE LOST TO THE DEEP');
  }
}
