// audio.js — procedural WebAudio blips: no files, no network. A tiny synth
// that stays silent until the first user gesture, then beeps for bounces,
// breaks, boons, the descent warning and the game-over fall.
export function makeAudio() {
  let ctx = null;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch { ctx = null; }
    return ctx;
  }
  function beep(freq, dur, type = 'square', vol = 0.05, slide = 0) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t); osc.stop(t + dur);
  }
  return {
    unlock() { ensure(); },
    bounce() { beep(220, 0.05, 'square', 0.03); },
    keel() { beep(160, 0.06, 'square', 0.04); },
    crack() { beep(520, 0.05, 'sawtooth', 0.035); },
    breakCell(core) { beep(core ? 980 : 660, 0.09, 'square', 0.05, core ? 320 : 120); },
    boon() { beep(440, 0.08, 'triangle', 0.06, 440); },
    lantern() { beep(330, 0.22, 'sine', 0.07, 660); },
    warn() { beep(880, 0.07, 'square', 0.05); },
    lose() { beep(300, 0.25, 'sawtooth', 0.06, -220); },
    over() { beep(392, 0.5, 'triangle', 0.07, -300); },
    round() { beep(523, 0.12, 'triangle', 0.06, 262); },
  };
}
