// ball.js — orb physics: straight flight, wall bounces, keel bounces whose
// angle comes from the strike point, the MAGNET curve bending the orb toward
// the keel, an anti-stall floor on vertical speed, and a short fading trail.
import { BALL_MIN_VY, BALL_R, PADDLE_Y, WALL_LEFT, WALL_RIGHT, WALL_TOP } from './config.js';

export function makeBall(x, y, vx, vy) {
  return { x, y, vx, vy, r: BALL_R, trail: [], stuck: false };
}

export function ballSpeed(b) { return Math.hypot(b.vx, b.vy); }

export function setSpeed(b, speed) {
  const s = ballSpeed(b) || 1;
  b.vx = (b.vx / s) * speed; b.vy = (b.vy / s) * speed;
}

// Keep the orb honest: renormalise to `speed` and never let it skim flat.
export function enforceFlight(b, speed) {
  setSpeed(b, speed);
  const minVy = speed * BALL_MIN_VY;
  if (Math.abs(b.vy) < minVy) {
    b.vy = (b.vy < 0 ? -1 : 1) * minVy;
    b.vx = Math.sign(b.vx || 1) * Math.sqrt(Math.max(0, speed * speed - b.vy * b.vy));
  }
}

// stepBall moves one orb one fixed step. Returns 'lost' when it falls past
// the keel line, 'keel' when it bounced off the paddle, otherwise null.
// onWall(name) is called for sound on each wall bounce.
export function stepBall(b, dt, paddle, speed, magnetOn, onWall) {
  // MAGNET: bend velocity gently toward the keel's centre.
  if (magnetOn && b.vy > 0) {
    const dx = paddle.x + paddle.w / 2 - b.x;
    b.vx += dx * 2.6 * dt;
    enforceFlight(b, speed);
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.trail.push({ x: b.x, y: b.y });
  if (b.trail.length > 9) b.trail.shift();

  if (b.x - b.r < WALL_LEFT) { b.x = WALL_LEFT + b.r; b.vx = Math.abs(b.vx); onWall('side'); }
  if (b.x + b.r > WALL_RIGHT) { b.x = WALL_RIGHT - b.r; b.vx = -Math.abs(b.vx); onWall('side'); }
  if (b.y - b.r < WALL_TOP) { b.y = WALL_TOP + b.r; b.vy = Math.abs(b.vy); onWall('top'); }

  // Keel bounce: angle from where the orb struck, -62°..+62° off vertical.
  if (b.vy > 0 && b.y + b.r >= PADDLE_Y && b.y - b.r <= PADDLE_Y + 22 &&
      b.x >= paddle.x - b.r && b.x <= paddle.x + paddle.w + b.r) {
    const rel = Math.max(-1, Math.min(1, (b.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2)));
    const ang = rel * (Math.PI * 0.345);
    b.vx = Math.sin(ang) * speed;
    b.vy = -Math.cos(ang) * speed;
    b.y = PADDLE_Y - b.r - 1;
    return 'keel';
  }
  if (b.y - b.r > PADDLE_Y + 40) return 'lost';
  return null;
}
