// The band. Five of them ring by themselves, and they listen to you: if you're
// late they hold up for a moment, and if you're steadily late they ease back.
// Times are in milliseconds, on whatever clock the caller uses.
const LOOK = 60;       // how far ahead a blow is settled, so the sound can be on time
const EARLY = 1.2;     // in beats: any earlier and the rope won't come
const LATE = 1.6;      // in beats: any later and that blow has gone
const DEAD = 60;       // errors smaller than this don't bother anybody

// Everybody strikes a little in their own way. In beats.
const HABIT = { 1: [0, 0], 2: [0.02, 0], 3: [-0.06, 0], 5: [0, 0], 6: [0.05, 0.06] };

// After every two rows there's a gap of one beat: the handstroke gap.
export const units = (row, place) => row * 6 + place + Math.floor(row / 2);

export class Band {
  constructor({ rows, beat, start, mine = 4, random = Math.random }) {
    Object.assign(this, { rows, beat, start, mine });
    this.shift = 0;
    this.next = 0;
    this.blows = rows.flatMap((row, r) => row.map((bell, p) => ({
      bell, row: r, place: p, stroke: r % 2 ? 'back' : 'hand', mine: bell === mine, t: null, due: null,
      habit: bell === mine ? 0 : (HABIT[bell][r % 2] + (random() - 0.5) * 0.05) * beat,
    })));
    this.own = this.blows.filter(b => b.mine);
  }

  due(b) { return b.due ?? this.start + this.shift + units(b.row, b.place) * this.beat; }

  // The band's blows that are now settled, each with its time.
  update(now) {
    const out = [];
    while (this.next < this.blows.length) {
      const b = this.blows[this.next];
      const t = this.due(b);
      if (t + b.habit > now + LOOK) break;
      if (b.mine) { b.due = t; this.next++; continue; }
      const before = this.blows[this.next - 1];
      if (before?.mine && before.t === null && now < before.due + LATE * this.beat) {
        this.shift += Math.max(0, now + LOOK - t - b.habit);
        before.held = true;
        break;
      }
      b.due = t;
      b.t = t + b.habit;
      out.push(b);
      this.next++;
    }
    return out;
  }

  // You pull. Gives back the blow you rang, or null if there wasn't one to ring.
  pull(now) {
    let best = null;
    for (const b of this.own) {
      if (b.t !== null) continue;
      const off = now - this.due(b);
      if (off < -EARLY * this.beat || off > LATE * this.beat) continue;
      if (!best || Math.abs(off) < Math.abs(now - this.due(best))) best = b;
    }
    if (!best) return null;
    best.due = this.due(best);
    best.t = now;
    best.off = (now - best.due) / this.beat;
    const off = now - best.due;
    if (!best.held && Math.abs(off) > DEAD) {
      const most = this.beat / 4;
      this.shift += Math.max(-most, Math.min(most, 0.3 * (off - Math.sign(off) * DEAD)));
    }
    return best;
  }

  nextOwn(now) {
    return this.own.find(b => b.t === null && now < this.due(b) + LATE * this.beat) ?? null;
  }

  finished(now) {
    return this.next >= this.blows.length && now > this.blows.at(-1).t + this.beat * 2;
  }

  tally() {
    const rung = this.own.filter(b => b.t !== null);
    const n = rung.length;
    const mean = n ? rung.reduce((s, b) => s + b.off, 0) / n : 0;
    const spread = n ? Math.sqrt(rung.reduce((s, b) => s + (b.off - mean) ** 2, 0) / n) : 0;
    const good = rung.filter(b => Math.abs(b.off) < 0.5).length;
    return { of: this.own.length, rung: n, good, mean, spread };
  }
}
