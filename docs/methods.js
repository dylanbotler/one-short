// Rows of changes, from place notation. "x" swaps every pair; "16" means the
// bells in 1st and 6th place stay where they are and the others swap.
export const ROUNDS = [1, 2, 3, 4, 5, 6];

export function change(row, notation) {
  const stay = notation === 'x' ? [] : [...notation].map(Number);
  const next = row.slice();
  for (let i = 0; i < row.length; i++) {
    if (stay.includes(i + 1)) continue;
    [next[i], next[i + 1]] = [row[i + 1], row[i]];
    i++;
  }
  return next;
}

export function ring(notations) {
  const rows = [];
  let row = ROUNDS;
  for (const n of notations) rows.push(row = change(row, n));
  return rows;
}

const times = (n, list) => Array.from({ length: n }, () => list).flat();
const rounds = n => Array.from({ length: n }, () => ROUNDS.slice());

export const plainHunt = () => ring(times(6, ['x', '16']));
export const plainBob = () =>
  ring(times(5, ['x', '16', 'x', '16', 'x', '16', 'x', '16', 'x', '16', 'x', '12']));

export const STAGES = {
  handbells: { rows: rounds(10), beat: 460, sound: 'hand' },
  hunt: { rows: [...rounds(4), ...plainHunt(), ...rounds(2)], beat: 460, sound: 'hand', first: 4, last: 15 },
  old: { rows: [...rounds(4), ...plainHunt(), ...plainHunt(), ...plainHunt(), ...rounds(4)], beat: 430, sound: 'half', first: 4, last: 39 },
  new: { rows: [...rounds(4), ...plainBob(), ...rounds(4)], beat: 410, sound: 'open', first: 4, last: 63 },
};
