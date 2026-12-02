// field.js — the obsidian octagon wall: builds the formation for a round,
// tracks each cell's hit points and glowing cores, drops the whole wall one
// row on a descent, and reports when a cell touches the danger line.
import { CELL_GAP, CELL_H, CELL_W, DANGER_Y, FORM_TOP, OCTAGON_ROWS, ROW_DROP, W } from './config.js';

const PITCH_X = CELL_W + CELL_GAP;
const PITCH_Y = CELL_H + CELL_GAP;

// buildFormation(rng, round) -> array of cells {x,y,w,h,hp,maxHp,core,alive,row,col}
export function buildFormation(rng, round) {
  const cells = [];
  const hp3Chance = Math.min(0.08 + round * 0.05, 0.45);
  const hp2Chance = Math.min(0.25 + round * 0.04, 0.55);
  OCTAGON_ROWS.forEach((count, row) => {
    const rowWidth = count * PITCH_X - CELL_GAP;
    const x0 = (W - rowWidth) / 2;
    for (let col = 0; col < count; col++) {
      const roll = rng();
      let hp = 1;
      if (roll < hp3Chance) hp = 3; else if (roll < hp3Chance + hp2Chance) hp = 2;
      const core = rng() < 0.07;
      if (core) hp = Math.max(hp, 2);
      cells.push({
        x: x0 + col * PITCH_X, y: FORM_TOP + row * PITCH_Y,
        w: CELL_W, h: CELL_H, hp, maxHp: hp, core, alive: true, row, col,
      });
    }
  });
  return cells;
}

export function aliveCount(cells) { return cells.reduce((n, c) => n + (c.alive ? 1 : 0), 0); }

// One descent step: every living cell sinks one row. Returns the lowest
// living cell's bottom edge after the drop.
export function descend(cells) {
  let lowest = 0;
  for (const c of cells) {
    if (!c.alive) continue;
    c.y += ROW_DROP;
    if (c.y + c.h > lowest) lowest = c.y + c.h;
  }
  return lowest;
}

export function lowestBottom(cells) {
  let lowest = 0;
  for (const c of cells) if (c.alive && c.y + c.h > lowest) lowest = c.y + c.h;
  return lowest;
}

export function touchesDanger(cells) { return lowestBottom(cells) >= DANGER_Y; }

// The bottom-most living row (largest y): cleared when the wall lands.
export function clearBottomRow(cells) {
  let maxY = -Infinity;
  for (const c of cells) if (c.alive && c.y > maxY) maxY = c.y;
  if (maxY === -Infinity) return 0;
  let cleared = 0;
  for (const c of cells) if (c.alive && c.y === maxY) { c.alive = false; cleared++; }
  return cleared;
}
