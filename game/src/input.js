// input.js — keyboard and mouse state in one plain object the rest of the
// game reads: arrows / WASD held, the mouse's logical x, and edge-triggered
// flags for Enter, R and P that the state machine consumes once.
import { W } from './config.js';

export function makeInput(canvas) {
  const input = {
    left: false, right: false, mouseX: W / 2, mouseActive: false,
    enterPressed: false, restartPressed: false, pausePressed: false, anyGesture: false,
  };
  const down = (e) => {
    input.anyGesture = true;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = true;
    if (e.code === 'Enter') input.enterPressed = true;
    if (e.code === 'KeyR') input.restartPressed = true;
    if (e.code === 'KeyP') input.pausePressed = true;
    if (['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  };
  const up = (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false;
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - rect.left) / rect.width) * W;
    input.mouseActive = true;
    input.anyGesture = true;
  });
  canvas.addEventListener('mousedown', () => { input.enterPressed = true; input.anyGesture = true; });
  canvas.addEventListener('touchmove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const t = e.touches[0];
    if (t) { input.mouseX = ((t.clientX - rect.left) / rect.width) * W; input.mouseActive = true; }
    input.anyGesture = true;
    e.preventDefault();
  }, { passive: false });
  input.consume = () => { input.enterPressed = false; input.restartPressed = false; input.pausePressed = false; };
  return input;
}
