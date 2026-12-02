// config.js — every constant of Obsidian Deepbreak: the logical field, the
// paddle ("keel") and orb sizes, the obsidian palette, the descent tempo and
// the score table. One place to tune the whole game.
export const W = 1280;
export const H = 720;
export const WALL_LEFT = 24;
export const WALL_RIGHT = W - 24;
export const WALL_TOP = 64;

export const PADDLE_Y = 652;
export const PADDLE_H = 16;
export const PADDLE_BASE_W = 132;
export const PADDLE_WIDE_W = 208;
export const PADDLE_SPEED = 880;

export const BALL_R = 9;
export const BALL_BASE_SPEED = 430;
export const BALL_ROUND_GAIN = 0.06; // +6% orb speed per round
export const BALL_MIN_VY = 0.34;    // anti-stall: never fly too flat

export const DANGER_Y = 618;        // the dashed blood line above the keel
export const DESCENT_SECONDS = 20;  // the wall sinks one row on this clock
export const ROW_DROP = 38;

export const CELL_W = 72;
export const CELL_H = 30;
export const CELL_GAP = 8;
export const FORM_TOP = 96;
// Octagon row widths: narrow shoulders, wide belly, narrow base.
export const OCTAGON_ROWS = [6, 9, 11, 12, 11, 9, 6];

export const SCORE_CELL = 20;
export const SCORE_CORE_MULT = 10;  // a glowing core pays x10 a plain cell
export const START_LIVES = 3;
export const MAX_ACTIVE_BOONS = 3;

export const BOON_TIME = { SPAN: 12, MAGNET: 10, LANCE: 6, TWIN: 999, LANTERN: 10 };
export const BOON_LETTER = { SPAN: 'S', MAGNET: 'M', LANCE: 'L', TWIN: 'T', LANTERN: 'N' };
export const BOON_KINDS = ['SPAN', 'MAGNET', 'LANCE', 'TWIN', 'LANTERN'];

// Obsidian palette: black glass, deep purple, blood red, one amber for combo.
export const PAL = {
  bg: '#07040d',
  bgDeep: '#0d0618',
  glass: '#171029',
  hp1: '#8e1f3f',   // blood red — one hit left
  hp2: '#6d28b8',   // deep violet — two hits
  hp3: '#c026d3',   // bright magenta-purple — three hits, reads as armoured
  core: '#ffcf4d',  // glowing gold core
  keel: '#e8e3ff',
  keelEdge: '#8b5cf6',
  orb: '#fff7ed',
  orbGlow: '#ff4d6d',
  text: '#f3efff',
  dim: '#9d94c7',
  teal: '#2dd4bf',
  amber: '#ffb020',
  danger: '#ff3355',
  capsule: '#221540',
};
