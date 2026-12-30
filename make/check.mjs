// Checks the rows are true, and that the band behaves with good, late and absent ringers.
import assert from 'node:assert/strict';
import { STAGES, plainHunt, plainBob, ROUNDS } from '../docs/methods.js';
import { Band } from '../docs/band.js';

for (const [name, rows, n] of [['plain hunt', plainHunt(), 12], ['Plain Bob Minor', plainBob(), 60]]) {
  assert.equal(rows.length, n);
  assert.equal(new Set(rows.map(String)).size, n, name + ' repeats a row');
  assert.deepEqual(rows.at(-1), ROUNDS, name + ' does not come round');
  let before = ROUNDS;
  for (const row of rows) {
    for (const b of ROUNDS) assert(Math.abs(row.indexOf(b) - before.indexOf(b)) <= 1);
    before = row;
  }
  console.log(name, n, 'changes: true, comes round, nobody moves more than one place');
}

function play(stage, ringer) {
  const band = new Band({ ...stage, start: 1000 });
  let last = 0;
  for (let now = 0; now < 4e5; now += 8) {
    for (const b of band.update(now)) { assert(b.t >= last - 60, 'out of order'); last = b.t; }
    const own = band.nextOwn(now);
    if (own && ringer(now, band.due(own), band)) band.pull(now);
    if (band.finished(now)) return { ...band.tally(), seconds: Math.round(now / 1000), shift: Math.round(band.shift) };
  }
  assert.fail('never finished');
}
const ringers = {
  steady: (now, due) => now >= due,
  'late 200ms': (now, due) => now >= due + 200,
  'late 550ms': (now, due) => now >= due + 550,
  'early 150ms': (now, due) => now >= due - 150,
  absent: () => false,
  hammering: () => true,
};
for (const [key, stage] of Object.entries(STAGES)) {
  assert.equal(stage.rows.length % 2, 0);
  for (const [who, ringer] of Object.entries(ringers)) {
    const r = play(stage, ringer);
    if (who === 'steady') assert(r.good === r.of && r.rung === r.of);
    if (who === 'absent') assert.equal(r.rung, 0);
    console.log(key.padEnd(10), who.padEnd(12), JSON.stringify(r));
  }
}
