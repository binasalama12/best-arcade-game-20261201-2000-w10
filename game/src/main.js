// main.js — boot and the fixed-step loop: 60 Hz simulation, a canvas kept
// sharp on resize, title → play → game over → instant restart, pause on P,
// and the deterministic ?shot= staging mode the screenshots are taken in.
import { H, W } from './config.js';
import { makeAudio } from './audio.js';
import { makeInput } from './input.js';
import { makeGame, stepGame } from './gamecore.js';
import { drawGame } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 111) >>> 0;
const shotName = params.get('shot');

const audio = makeAudio();
const input = makeInput(canvas);
const G = makeGame(seed, audio);
const inShot = typeof shotName === 'string' && ['play', 'risk', 'late', 'over'].includes(shotName);
if (inShot) applyShot(G, shotName);

function handleKeys() {
  if (input.anyGesture) audio.unlock();
  if (G.screen === 'title' && input.enterPressed) { audio.unlock(); G.startRun(); }
  else if (G.screen === 'over' && (input.enterPressed || input.restartPressed)) { audio.unlock(); G.startRun(); }
  else if (G.screen === 'play') {
    if (input.pausePressed) G.paused = !G.paused;
    if (input.restartPressed) G.startRun();
  }
  input.consume();
}

let last = performance.now();
let acc = 0;
const STEP = 1 / 60;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25;
  acc += dt;
  while (acc >= STEP) {
    acc -= STEP;
    if (!inShot) handleKeys();
    stepGame(G, STEP, input, inShot); // staged scenes play themselves
  }
  drawGame(ctx, G);
}
requestAnimationFrame(frame);
