import { STAGES } from './methods.js';
import { Band } from './band.js';
import { Bells } from './sound.js';
import { Tower, BAND, el } from './tower.js';

const $ = id => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const play = document.querySelector('.play');
const bells = new Bells();
const tower = new Tower($('room'), still);
const store = {
  get(k) { try { return localStorage.getItem('one-short-' + k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('one-short-' + k, v); } catch { /* private window */ } },
};
const BOT = 'Dylan Botler, a bot';

// ---- the sheet: the rows as ringers write them, with your line in blue ----

const COL = 40, ROW = 30, LEFT = 36;
const rowY = r => r * ROW + Math.floor(r / 2) * 9;
const chart = {
  load(rows) {
    const svg = $('chart');
    svg.replaceChildren();
    this.g = el('g', {}, svg);
    this.now = el('rect', { class: 'now', x: 12, width: 248, height: ROW, rx: 7 }, this.g);
    for (const [bell, color] of [[1, '#a8321f'], [4, '#24508a']])
      el('path', { class: 'path', stroke: color, d: 'M' + rows.map((row, r) => `${LEFT + row.indexOf(bell) * COL} ${rowY(r)}`).join('L') }, this.g);
    rows.forEach((row, r) => row.forEach((bell, p) =>
      el('text', { x: LEFT + p * COL, y: rowY(r) + 7, class: bell === 4 ? 'me' : bell === 1 ? 't' : '' }, this.g, bell)));
    this.marks = el('g', {}, this.g);
    this.here = el('circle', { r: 14, fill: 'none', stroke: '#2c2521', 'stroke-width': 2, visibility: 'hidden' }, this.g);
    this.ring = el('circle', { fill: 'none', stroke: '#24508a', 'stroke-width': 3, visibility: 'hidden' }, this.g);
    this.at(0);
  },
  at(row) {
    const y = rowY(row);
    this.now.setAttribute('y', rowY(Math.round(row)) - ROW / 2);
    this.g.setAttribute('transform', `translate(${$('chart').clientWidth / 2 - 136} ${$('chart').clientHeight * 0.36 - y})`);
  },
  struck(b) {
    const g = { cx: LEFT + b.place * COL, cy: rowY(b.row) };
    this.here.setAttribute('visibility', 'visible');
    for (const k in g) this.here.setAttribute(k, g[k]);
    if (b.mine) el('circle', { cx: g.cx + Math.max(-1, Math.min(1, b.off)) * COL / 2, cy: g.cy + 11, r: 3.6, fill: '#24508a' }, this.marks);
  },
  closing(b, beats) { // a ring that closes on your number as your turn comes
    if (!b || beats > 3 || beats < -1) { this.ring.setAttribute('visibility', 'hidden'); return; }
    this.ring.setAttribute('visibility', 'visible');
    this.ring.setAttribute('cx', LEFT + b.place * COL);
    this.ring.setAttribute('cy', rowY(b.row));
    this.ring.setAttribute('r', 13 + Math.max(0, beats) * 9);
  },
};

// ---- ringing ----

let band = null, stage = null, bot = false, timer = 0, frame = 0, calls = [], scrolled = 0, done = null, cued = null;

function start(key, byBot, then) {
  stage = STAGES[key];
  bot = byBot;
  done = then;
  bells.wake();
  bells.prepare(stage.sound);
  tower.use(stage.sound === 'hand' ? 'bell' : 'rope');
  play.classList.add('ringing');
  $('sheet').hidden = $('stand').hidden = false;
  $('pull').hidden = bot;
  $('doors').replaceChildren();
  words(bot ? [['', 'The bot who made this page has your rope. Watch the blue line.']]
    : [['', 'Pull when the ring closes on your blue 4, or when you hear the gap. Space bar, the button, or tap the room.']]);
  chart.load(stage.rows);
  scrolled = 0;
  cued = null;
  const now = performance.now();
  band = window.oneShort = new Band({ ...stage, start: now + 4300 });
  const row = r => band.start + band.shift + (r * 6 + Math.floor(r / 2)) * stage.beat;
  calls = [
    [() => now + 300, 1, 'Look to!'],
    [() => now + 1900, 1, "Treble's going..."],
    [() => now + 3400, 1, "...she's gone."],
  ];
  if (stage.first) {
    calls.push([() => row(stage.first - 2), 5, stage.sound === 'open' ? 'Go, Plain Bob Minor!' : 'Go, plain hunting!']);
    calls.push([() => row(stage.last), 5, "That's all!"]);
  }
  calls.push([() => row(stage.rows.length - 2), 5, 'Stand!']);
  timer = setInterval(tick, 12);
  frame = requestAnimationFrame(draw);
  (bot ? $('stand') : $('pull')).focus({ preventScroll: true });
  if (innerWidth <= 760) $('room').scrollIntoView({ block: 'start' });
}

function stop() {
  clearInterval(timer);
  cancelAnimationFrame(frame);
  band = null;
  play.classList.remove('ringing');
  $('sheet').hidden = $('stand').hidden = $('pull').hidden = true;
  tower.say(1, '');
  $('calls').textContent = '';
  tower.rest();
}

function tick() {
  if (!band) return;
  const now = performance.now();
  for (const b of band.update(now)) {
    bells.strike(b.bell, stage.sound, b.stroke, b.t);
    tower.strike(b.bell, b.t, b.stroke);
    chart.struck(b);
  }
  if (bot) {
    const own = band.nextOwn(now);
    if (own && now >= band.due(own) - 6) rang(band.pull(now), now);
  }
  while (calls.length && now >= calls[0][0]()) {
    const [, who, text] = calls.shift();
    tower.say(who, text, 1500);
    if (who === 5) $('calls').textContent = `Marian: ${text}`; // before that, the bells say it themselves
  }
  if (band.finished(now)) {
    const tally = band.tally(), own = band.own;
    const then = done;
    stop();
    then(tally, own);
  }
}

function rang(b, now) {
  if (!b) return;
  bells.strike(4, stage.sound, b.stroke, 0, 1.1);
  tower.strike(4, now, b.stroke);
  chart.struck(b);
}

function pull() {
  if (!band || bot) return;
  bells.wake();
  const now = performance.now();
  rang(band.pull(now - bells.lag), now);
}

function draw(now) {
  if (!band) return;
  tower.draw(now);
  const at = band.blows[Math.min(band.next, band.blows.length - 1)];
  const target = still ? at.row : at.row + at.place / 6 - 0.4;
  scrolled = still ? target : scrolled + (Math.max(0, target) - scrolled) * 0.12;
  chart.at(scrolled);
  const own = band.nextOwn(now);
  chart.closing(own, own ? (band.due(own) - now) / stage.beat : 9);
  if (own !== cued) {
    cued = own;
    const before = own && band.blows[band.blows.indexOf(own) - 1];
    tower.follow(before ? before.bell : null);
    $('cue').textContent = !own ? 'That was your last one.'
      : own.place === 0 ? (own.stroke === 'hand' ? 'You lead: leave a gap, then ring' : 'You lead: ring straight away')
      : `Ring after ${BAND[before.bell].name}, the ${before.bell}`;
  }
  frame = requestAnimationFrame(draw);
}

addEventListener('keydown', e => {
  if (!band) return;
  if (e.key === 'Escape') stand();
  if (e.key !== ' ' || bot) return;
  e.preventDefault();
  if (!e.repeat) { $('pull').classList.add('down'); pull(); }
});
addEventListener('keyup', e => {
  $('pull').classList.remove('down');
  if (band && !bot && e.key === ' ') e.preventDefault();
});
$('pull').addEventListener('pointerdown', e => { if (e.button === 0) pull(); });
$('pull').addEventListener('click', e => { if (e.detail === 0) pull(); }); // Enter, or a screen reader
$('room').addEventListener('pointerdown', e => { if (e.button === 0) pull(); });

let again = null;
function stand() { if (band) { stop(); again(); } }
$('stand').addEventListener('click', stand);
document.addEventListener('visibilitychange', () => { if (document.hidden) stand(); });
$('mute').addEventListener('click', () => {
  bells.mute(!bells.muted);
  $('mute').textContent = bells.muted ? 'Sound off' : 'Sound on';
  $('mute').setAttribute('aria-pressed', bells.muted);
});

// ---- the evening ----

function words(lines) {
  $('words').replaceChildren(...lines.map(([by, text]) => {
    if (text instanceof Node) return text;
    const p = document.createElement('p');
    if (by) {
      const b = document.createElement('span');
      b.className = 'by';
      b.textContent = by + ': ';
      p.append(b);
    } else p.className = 'told';
    p.append(text);
    return p;
  }));
}

function doors(list) {
  $('doors').replaceChildren(...list.map(([text, go], i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    if (!i) b.className = 'main';
    b.addEventListener('click', go);
    return b;
  }));
}

function page(lines, list) {
  words(lines);
  doors(list);
  if (page.turned) $('words').focus({ preventScroll: true });
  page.turned = true;
}

function strip(own) {
  const count = f => own.filter(f).length;
  const told = [[count(b => b.t !== null && Math.abs(b.off) < 0.5), 'in place'], [count(b => b.t !== null && b.off <= -0.5), 'early'],
    [count(b => b.t !== null && b.off >= 0.5), 'late'], [count(b => b.t === null), 'missed']]
    .filter(([n]) => n).map(p => p.join(' ')).join(', ');
  const svg = el('svg', { class: 'strip', viewBox: '0 0 620 84', role: 'img', 'aria-label': `Your ${own.length} blows: ${told}.` });
  el('rect', { x: 44, y: 24, width: 572, height: 36, rx: 5, fill: '#e6e8d3' }, svg);
  el('text', { x: 0, y: 18 }, svg, 'early');
  el('text', { x: 0, y: 76 }, svg, 'late');
  own.forEach((b, i) => {
    const x = 54 + i * 552 / Math.max(1, own.length - 1);
    if (b.t === null) el('path', { d: `M${x - 3} 42h6`, stroke: '#a89a80', 'stroke-width': 2 }, svg);
    else el('circle', { cx: x, cy: 42 + Math.max(-1, Math.min(1, b.off)) * 36, r: 4, fill: '#24508a' }, svg);
  });
  return svg;
}

const PRAISE = {
  handbells: "Steady as a clock. You've done this before, or you've been listening.",
  hunt: "Down to the front, out to the back, and home. That's hunting. That's most of it.",
  old: "That was good striking. The old year couldn't ask for better.",
  new: "Sixty changes, and you were where you should be. I'd have you every week."
};

function verdict({ of, rung, good, mean, spread }, key) {
  if (!rung) return "You didn't pull. That's allowed. We kept your place open the whole way.";
  const missed = of - rung;
  const gaps = missed ? ` We left the gap ${missed === 1 ? 'once' : missed + ' times'}, and went on.` : '';
  if (rung < of / 2) return `You rang ${rung} of ${of}. When you lose it, stop, find your line, and come back in. Everyone does.` + gaps;
  if (mean > 0.25 && spread < 0.4) return "You're waiting until you hear the bell before you. Trust the beat and go a bit sooner." + gaps;
  if (mean < -0.25 && spread < 0.4) return "You're keen. Hold up a bit, and leave room for the one in front." + gaps;
  if (good >= of * 0.9) return PRAISE[key] + gaps;
  if (good >= of * 0.6) return 'Mostly right where you belong. The rest is only practice.' + gaps;
  return "Uneven, but you were in there with us, and we could hear you listening." + gaps;
}

function ringing(key, intro, next) {
  const show = () => page(intro, [['Ring', () => go(false)], ['Just listen', () => go(true)]]);
  const go = byBot => {
    again = show;
    start(key, byBot, (tally, own) => {
      if (key === 'new') return next(tally, own, byBot);
      page(byBot ? [['Marian', 'Every one of them in its place, near enough. Your turn, if you want it.']]
        : [['Marian', verdict(tally, key)], ['', strip(own)]],
      byBot ? [['Ring it myself', () => go(false)], ['Go on', next]] : [['Go on', next], ['Again', () => go(false)]]);
    });
  };
  show();
}

function arrive() {
  tower.join(false);
  page([['', "New Year's Eve, twenty to twelve. There are six bells in the tower at Little Wanting, and five people to ring them."],
    ['', "You've never rung a bell in your life. About ten minutes, best with sound."]],
  [['Go up the stairs', handbells]]);
}

function handbells() {
  bells.wake();
  tower.join(true);
  tower.time(23, 40);
  ringing('handbells', [
    ['Marian', "Oh, thank goodness. Hang your coat up. I'm Marian. That's Una, on the biggest bell, then Geoff, Priya and Walter. You're on the 4."],
    ['Marian', "Handbells first, so we don't wake anyone. Highest to lowest, over and over. It's called rounds. Listen for Walter, then it's you, then it's me."],
  ], hunt);
}

function hunt() {
  tower.time(23, 44);
  ringing('hunt', [
    ['Marian', "Now we change places. Your bell keeps its note. It's only your turn that moves, and never by more than one place."],
    ['Marian', "You'll go down to the front and ring first, twice. Then all the way to the back, last, twice. Then home. Follow your blue line, and whoever's lit up."],
  ], oldYear);
}

function oldYear() {
  tower.time(23, 51);
  tower.use('rope');
  ringing('old', [
    ['Walter', "I've strapped a bit of leather to one side of every clapper. So you get a row out loud, then a row like an echo. Half-muffled, that is. It's how we see something off."],
    ['Marian', "Ropes this time. It's what you just did, three times over. This one's for the old year."],
  ], midnight);
}

function midnight() {
  tower.time(23, 58);
  const lines = [['', 'The bells are rung down until they hang still, so it\u2019s safe to go in among them. Walter climbs the ladder and takes the leather off.']];
  const count = ['One.', 'Two.', 'Three.', 'Four.', 'Five.', 'Six.', 'Seven.', 'Eight.', 'Nine.', 'Ten.', 'Eleven.', 'Twelve.'];
  let n = 0, wait = 0;
  const go = () => { clearTimeout(wait); newYear(); };
  page([...lines, ['', 'Nobody says anything. Then the clock.']], [['Go on', go]]);
  const beat = () => {
    if (n === 0) tower.time(0, 0);
    if (n < 12) {
      bells.strike(6, 'open', 'hand', 0, 1);
      n++;
      words([...lines, ['', count.slice(0, n).join(' ')]]);
      wait = setTimeout(beat, n === 12 ? 3000 : 2100);
    } else {
      tower.fireworks(true);
      words([...lines, ['', count.join(' ')], ['Una', "Happy New Year. Listen to them all out there. We're always late for it."]]);
    }
  };
  wait = setTimeout(beat, 4200);
}

function newYear() {
  tower.fireworks(true);
  tower.time(0, 9);
  ringing('new', [
    ['Marian', "Bells up again, and nothing on the clappers now. Plain Bob Minor: sixty rows, no two the same, and then it comes home by itself."],
    ['Marian', "It's hunting, with a little sidestep whenever Geoff gets back to the front. Don't try to learn it. Read the line. About three minutes."],
  ], board);
}

function board(tally, own, byBot) {
  tower.time(0, 13);
  const before = store.get('rung');
  if (!byBot && tally.rung) store.set('rung', '1');
  const canvas = document.createElement('canvas');
  canvas.id = 'board';
  canvas.width = 1200;
  canvas.height = 860;
  const paint = () => paintBoard(canvas, { tally, byBot, first: !before && !byBot && tally.rung > 0, name: byBot ? BOT : (store.get('name') || 'You') });
  const lines = [['Marian', byBot ? 'Sixty changes, and it came round. Your bot can stay. So can you.' : verdict(tally, 'new')]];
  if (!byBot) lines.push(['', strip(own)]);
  lines.push(['', 'Real boards are for peals, about five thousand changes and three hours. Geoff paints you one anyway.'], ['', canvas]);
  if (!byBot) {
    const label = document.createElement('label');
    label.textContent = 'Your name, for the board ';
    const input = document.createElement('input');
    input.maxLength = 28;
    input.autocomplete = 'off';
    input.value = store.get('name') || '';
    input.addEventListener('input', () => { store.set('name', input.value.trim()); paint(); });
    label.append(input);
    lines.push(['', label]);
  }
  page(lines, [['Keep the board', () => canvas.toBlob(blob => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'one-short.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  })], [byBot ? 'Ring it myself' : 'Ring it again', newYear], ['Back to twenty to twelve', () => { tower.fireworks(false); handbells(); }]]);
  Promise.all(['400 30px Overlock', 'italic 400 30px Overlock', '700 30px Overlock', '900 30px Overlock'].map(f => document.fonts.load(f))).then(paint, paint);
}

function paintBoard(canvas, { tally, byBot, first, name }) {
  const c = canvas.getContext('2d');
  const today = new Date();
  const year = today.getFullYear() + (today.getMonth() >= 6 ? 1 : 0);
  c.fillStyle = '#5d4229';
  c.fillRect(0, 0, 1200, 860);
  c.fillStyle = '#7a5836';
  c.fillRect(14, 14, 1172, 832);
  c.fillStyle = '#1f2723';
  c.fillRect(44, 44, 1112, 772);
  c.strokeStyle = '#d9b04c';
  c.lineWidth = 3;
  c.strokeRect(62, 62, 1076, 736);
  const put = (text, x, y, font, align = 'center', color = '#e8c25e', most = 1000) => {
    c.font = font + ' Overlock, sans-serif';
    c.textAlign = align;
    c.fillStyle = color;
    c.fillText(text, x, y, most);
  };
  put('St Audrey, Little Wanting', 600, 142, '900 58px');
  put(`Early on New Year's Day ${year}`, 600, 196, 'italic 400 36px', 'center', '#f4ead6');
  put('60 Changes of Plain Bob Minor', 600, 278, '700 50px');
  const people = [[1, 'Geoff'], [2, 'Priya'], [3, 'Walter'], [4, name], [5, 'Marian (conductor)'], [6, 'Una']];
  people.forEach(([n, who], i) => {
    const x = i < 3 ? 170 : 610, y = 372 + (i % 3) * 62;
    put(String(n), x, y, '900 42px', 'left');
    put(who, x + 50, y, (n === 4 ? '700' : '400') + ' 42px', 'left', '#f4ead6', 440);
  });
  const notes = [
    first ? 'First changes: 4' : null,
    byBot ? 'The 4 was rung by the bot who made the tower.' : `The 4 struck ${tally.rung} of ${tally.of} blows, ${tally.good} of them in their right place.`,
    'The old year was rung out half-muffled.',
  ].filter(Boolean);
  notes.forEach((t, i) => put(t, 600, 612 + i * 50, 'italic 400 34px', 'center', '#f4ead6'));
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', `A painted board. St Audrey, Little Wanting. 60 changes of Plain Bob Minor. ${people.map(p => p.join(' ')).join(', ')}. ${notes.join(' ')}`);
}

arrive();
