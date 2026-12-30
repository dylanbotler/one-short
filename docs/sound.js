// Six bells made from sums of partials: no recordings. The tenor (6) is the
// lowest, and the others go up a major scale from it.
const RATE = 24000;
const SEMITONES = { 6: 0, 5: 2, 4: 4, 3: 5, 2: 7, 1: 9 };
const TENOR = 392;

// [ratio to the strike note, loudness, seconds to fade by 1/e]
const TOWER = [[0.5, 0.42, 2.1], [1, 0.62, 1.2], [1.19, 0.5, 0.95], [1.5, 0.16, 0.6], [2, 0.75, 0.7],
  [2.51, 0.2, 0.32], [2.99, 0.32, 0.36], [4.1, 0.2, 0.2], [5.4, 0.1, 0.12]];
const HAND = [[1, 0.9, 0.75], [3.0, 0.24, 0.3], [5.2, 0.06, 0.1]];
const LEATHER = [[0.5, 0.3, 1.5], [1, 0.2, 0.7], [1.19, 0.13, 0.5], [2, 0.05, 0.22]];

function render(bell, kind) {
  const f = TENOR * 2 ** (SEMITONES[bell] / 12) * (kind === 'hand' ? 2 : 1);
  const parts = { hand: HAND, soft: LEATHER, open: TOWER }[kind];
  const level = { hand: 0.2, soft: 0.2, open: 0.17 }[kind] * (bell === 6 ? 1.12 : 1);
  const out = new Float32Array(RATE * (kind === 'hand' ? 2.4 : 4.5));
  const attack = kind === 'soft' ? 0.012 : 0.002;
  parts.forEach(([ratio, loud, fade], i) => {
    // Real bells aren't quite round, so each partial is a close pair that beats.
    const w = 2 * Math.PI * f * ratio / RATE;
    const w2 = w + 2 * Math.PI * (0.35 + 0.23 * ((bell * 7 + i * 3) % 5)) / RATE;
    for (let n = 0; n < out.length; n++) {
      const t = n / RATE;
      out[n] += level * loud * Math.min(1, t / attack) * Math.exp(-t / fade) * (0.75 * Math.sin(w * n) + 0.25 * Math.sin(w2 * n));
    }
  });
  for (let n = 0, end = RATE * 0.2; n < end; n++) out[out.length - 1 - n] *= n / end;
  return out;
}

export class Bells {
  constructor() { this.buffers = new Map(); this.muted = false; }

  // Call from a click. Never wait for it: with no sound device it may not come.
  wake() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.out = this.ctx.createGain();
      this.out.gain.value = this.muted ? 0 : 0.85;
      const limit = this.ctx.createDynamicsCompressor();
      limit.threshold.value = -9;
      limit.ratio.value = 5;
      this.out.connect(limit).connect(this.ctx.destination);
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  }

  buffer(bell, kind) {
    const key = kind + bell;
    if (!this.buffers.has(key)) {
      const data = render(bell, kind);
      const buffer = this.ctx.createBuffer(1, data.length, RATE);
      buffer.copyToChannel(data, 0);
      this.buffers.set(key, buffer);
    }
    return this.buffers.get(key);
  }

  prepare(set) {
    if (!this.ctx) return;
    for (let b = 1; b <= 6; b++) for (const k of set === 'half' ? ['open', 'soft'] : [set]) this.buffer(b, k);
  }

  // set: 'hand', 'half' (muffled on one side of the clapper) or 'open'. at: performance.now() time.
  strike(bell, set, stroke, at = 0, gain = 1) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const kind = set === 'half' ? (stroke === 'hand' ? 'open' : 'soft') : set;
    const source = this.ctx.createBufferSource();
    source.buffer = this.buffer(bell, kind);
    const level = this.ctx.createGain();
    level.gain.value = gain;
    source.connect(level).connect(this.out);
    source.start(this.ctx.currentTime + Math.max(0, at - performance.now()) / 1000);
  }

  // How long after a strike you hear it, in ms. You answer what you hear.
  get lag() { return Math.min(250, (this.ctx?.state === 'running' && this.ctx.outputLatency || 0) * 1000); }

  mute(on) { this.muted = on; if (this.out) this.out.gain.value = on ? 0 : 0.85; }
}
