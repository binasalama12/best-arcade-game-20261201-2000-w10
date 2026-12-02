// powers.js — the falling boons. Destroyed cells sometimes shed a lettered
// capsule; catch it on the keel and its gift runs on a timer, at most three
// gifts at once. Five gifts: SPAN widens the keel, MAGNET bends the orb home,
// LANCE fires straight bolts upward, TWIN ORB splits the orb in two, and the
// fifth — LANTERN — floods the dark field with light for ten seconds.
import { BOON_KINDS, BOON_TIME, MAX_ACTIVE_BOONS, PADDLE_Y } from './config.js';
import { pick } from './random.js';

export function makePowers() {
  return { capsules: [], timers: { SPAN: 0, MAGNET: 0, LANCE: 0, TWIN: 0, LANTERN: 0 }, lanceCd: 0 };
}

export function activeBoonCount(pw) {
  return Object.values(pw.timers).filter((t) => t > 0).length;
}
export function boonOn(pw, kind) { return pw.timers[kind] > 0; }

export function maybeDropCapsule(pw, rng, x, y) {
  if (rng() > 0.16) return;
  pw.capsules.push({ x, y, vy: 148, kind: pick(rng, BOON_KINDS), r: 15 });
}

// Grant a boon if a slot is free; TWIN and LANTERN count like any other, so
// no more than MAX_ACTIVE_BOONS gifts ever run together. Returns the kind
// actually granted, or null when the bench is full (TWIN is applied by the
// caller in gamecore, which owns the orb list).
export function grantBoon(pw, kind) {
  if (!boonOn(pw, kind) && activeBoonCount(pw) >= MAX_ACTIVE_BOONS) return null;
  pw.timers[kind] = BOON_TIME[kind];
  return kind;
}

// stepPowers advances timers and falling capsules. Caught capsules are
// reported through onCatch(kind, x, y); missed ones vanish below the keel.
export function stepPowers(pw, dt, paddle, onCatch) {
  for (const k of Object.keys(pw.timers)) if (pw.timers[k] > 0) pw.timers[k] = Math.max(0, pw.timers[k] - dt);
  if (pw.lanceCd > 0) pw.lanceCd -= dt;
  const kept = [];
  for (const c of pw.capsules) {
    c.y += c.vy * dt;
    const caught = c.y + c.r >= PADDLE_Y && c.y - c.r <= PADDLE_Y + 20 &&
      c.x >= paddle.x - c.r && c.x <= paddle.x + paddle.w + c.r;
    if (caught) { onCatch(c.kind, c.x, c.y); continue; }
    if (c.y - c.r > PADDLE_Y + 46) continue;
    kept.push(c);
  }
  pw.capsules = kept;
}
