// paddle.js — the keel: follows the mouse at once, or glides on arrow keys /
// WASD, its width swelling while SPAN runs, always clamped inside the walls.
import { PADDLE_BASE_W, PADDLE_SPEED, PADDLE_WIDE_W, WALL_LEFT, WALL_RIGHT } from './config.js';

export function makePaddle(x) {
  return { x: x - PADDLE_BASE_W / 2, w: PADDLE_BASE_W, wide: false };
}

export function paddleTargetWidth(p) { return p.wide ? PADDLE_WIDE_W : PADDLE_BASE_W; }

// stepPaddle(p, dt, input) — mouse position wins when the mouse has moved;
// otherwise the held keys drive it. Width changes grow from the centre.
export function stepPaddle(p, dt, input) {
  const target = paddleTargetWidth(p);
  if (p.w !== target) {
    const cx = p.x + p.w / 2;
    p.w = target;
    p.x = cx - p.w / 2;
  }
  if (input.mouseActive) {
    p.x = input.mouseX - p.w / 2;
  } else {
    if (input.left) p.x -= PADDLE_SPEED * dt;
    if (input.right) p.x += PADDLE_SPEED * dt;
  }
  if (p.x < WALL_LEFT) p.x = WALL_LEFT;
  if (p.x + p.w > WALL_RIGHT) p.x = WALL_RIGHT - p.w;
}

export function paddleCentre(p) { return p.x + p.w / 2; }
