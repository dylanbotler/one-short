// The ringing chamber, seen from the fourth rope: 5 and 6 to your left, then
// the treble, 2 and 3 round to your right, as they'd stand if you were there.
const NS = 'http://www.w3.org/2000/svg';
export const el = (name, attrs = {}, parent, text) => {
  const e = document.createElementNS(NS, name);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text !== undefined) e.textContent = text;
  parent?.append(e);
  return e;
};

export const BAND = {
  1: { name: 'Geoff', x: 400, y: 372, size: 1.12, jumper: '#b8402f', legs: '#3b3f4c', skin: '#e2b08d', hair: '#a7774a' },
  2: { name: 'Priya', x: 562, y: 382, size: 0.98, jumper: '#d79a2b', legs: '#54405a', skin: '#a8704a', hair: '#241c1f' },
  3: { name: 'Walter', x: 712, y: 412, size: 1.04, jumper: '#6d7f5a', legs: '#5b4a3a', skin: '#e9bfa0', hair: '#f1ece2' },
  5: { name: 'Marian', x: 96, y: 412, size: 1.0, jumper: '#7c4467', legs: '#38404d', skin: '#ecc3a6', hair: '#8f8b8a' },
  6: { name: 'Una', x: 246, y: 366, size: 0.84, jumper: '#2f8083', legs: '#69412f', skin: '#d99f78', hair: '#c1522b' },
};

const mix = (keys, t) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t < keys[i][0]) {
      const u = (t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]);
      return keys[i - 1][1] + (keys[i][1] - keys[i - 1][1]) * (u * u * (3 - 2 * u));
    }
  }
  return keys.at(-1)[1];
};
// Hand and sally heights through the two strokes, in ms since the pull.
const ROPE = {
  hand: { hand: [[0, 0], [200, 24], [720, -84]], sally: [[0, 0], [200, 24], [720, -150]] },
  back: { hand: [[0, -84], [330, 18], [720, 0]], sally: [[0, -150], [380, -34], [720, 0]] },
};
const BELL = {
  hand: { hand: [[0, 0], [80, 7], [260, -26]] },
  back: { hand: [[0, -26], [90, -33], [270, 0]] },
};

function sally(parent, scale = 1) {
  const g = el('g', {}, parent);
  const w = 7 * scale, h = 62 * scale, n = 8;
  const shape = `M${-w * 0.45} ${-h / 2}Q${-w * 1.1} ${-h / 2 + 5 * scale} ${-w} ${-h / 4}V${h / 4}Q${-w * 1.1} ${h / 2 - 5 * scale} ${-w * 0.45} ${h / 2}H${w * 0.45}Q${w * 1.1} ${h / 2 - 5 * scale} ${w} ${h / 4}V${-h / 4}Q${w * 1.1} ${-h / 2 + 5 * scale} ${w * 0.45} ${-h / 2}Z`;
  const id = 'sally' + scale;
  const clip = el('clipPath', { id }, g);
  el('path', { d: shape }, clip);
  const bands = el('g', { 'clip-path': `url(#${id})` }, g);
  for (let i = -1; i <= n; i++) {
    const y = -h / 2 + i * h / n, d = h / n;
    el('path', { d: `M${-w * 1.2} ${y + d * 0.8}L${w * 1.2} ${y}v${d}L${-w * 1.2} ${y + d * 1.8}Z`, fill: ['#b8402f', '#f4ead6', '#31598c'][(i + 3) % 3] }, bands);
  }
  return g;
}

const handbell = (parent, s) => {
  const g = el('g', { transform: `scale(${s})` }, parent);
  el('path', { d: 'M-3 2Q0 -16 3 2', fill: 'none', stroke: '#5b3a22', 'stroke-width': 4 }, g);
  el('path', { d: 'M-4 -12C-7 -20 -8 -30 -13 -35H13C8 -30 7 -20 4 -12Z', fill: '#c99a3c', stroke: '#8a6420', 'stroke-width': 1.2 }, g);
  el('path', { d: 'M-5 -17C-6 -24 -7 -30 -9 -33', fill: 'none', stroke: '#f3d88c', 'stroke-width': 1.6 }, g);
  return g;
};

function person(parent, n) {
  const p = BAND[n];
  const place = el('g', { transform: `translate(${p.x} ${p.y}) scale(${p.size})` }, parent);
  el('ellipse', { cx: 0, cy: 2, rx: 40, ry: 8, fill: '#000', opacity: 0.22 }, place);
  if (n === 6) { // the smallest of them stands on a box, and rings the biggest bell
    el('path', { d: 'M-34 -2H34V22H-34Z', fill: '#8b6239' }, place);
    el('path', { d: 'M-34 -2H34V5H-34Z', fill: '#a97c4c' }, place);
  }
  const lamp = el('ellipse', { cx: 0, cy: -100, rx: 74, ry: 128, fill: 'url(#lamp)', class: 'lamp' }, place);
  const rope = el('path', { fill: 'none', stroke: '#d9c49a', 'stroke-width': 3.4 }, place);
  el('path', { d: 'M-17 -84L-19 -4H-4L0 -70L4 -4H19L17 -84Z', fill: p.legs }, place);
  el('path', { d: 'M-22 -4Q-22 -9 -12 -8L-3 -4V1H-22ZM22 -4Q22 -9 12 -8L3 -4V1H22Z', fill: '#2c2521' }, place);
  el('path', { d: 'M-24 -140Q-22 -152 0 -153Q22 -152 24 -140L20 -78Q0 -72 -20 -78Z', fill: p.jumper }, place);
  if (n === 1) for (const y of [-128, -112, -96]) el('path', { d: `M-22 ${y}Q0 ${y + 5} 22 ${y}`, stroke: '#e5b9a6', 'stroke-width': 3, fill: 'none' }, place);
  if (n === 3) el('path', { d: 'M0 -152V-76', stroke: '#4d5b3d', 'stroke-width': 2 }, place);
  el('path', { d: 'M-6 -160H6V-149Q0 -144 -6 -149Z', fill: p.skin }, place);
  const head = el('g', {}, place);
  if (n === 2) el('circle', { cx: 0, cy: -200, r: 9, fill: p.hair }, head);
  if (n === 6) el('path', { d: 'M-17 -180L-31 -150L-15 -158ZM17 -180L31 -150L15 -158Z', fill: p.hair }, head);
  if (n === 5) el('path', { d: 'M-20 -176Q-20 -198 0 -198Q20 -198 20 -176L19 -158H-19Z', fill: p.hair }, head);
  el('ellipse', { cx: 0, cy: -174, rx: 15.5, ry: 18, fill: p.skin }, head);
  const hair = {
    1: 'M-17 -174Q-20 -198 0 -197Q20 -198 17 -174Q14 -186 4 -187Q-10 -184 -17 -174Z',
    2: 'M-17 -170Q-20 -196 0 -196Q20 -196 17 -170Q15 -184 0 -190Q-15 -184 -17 -170Z',
    3: 'M-17 -172Q-19 -184 -13 -188Q-14 -178 -17 -172ZM17 -172Q19 -184 13 -188Q14 -178 17 -172ZM-15 -170Q-13 -150 0 -150Q13 -150 15 -170Q9 -164 0 -164Q-9 -164 -15 -170Z',
    5: 'M-17 -170Q-20 -197 0 -197Q20 -197 17 -170Q17 -184 8 -187Q-10 -186 -17 -170Z',
    6: 'M-17 -172Q-20 -197 0 -197Q20 -197 17 -172Q10 -188 0 -188Q-10 -188 -17 -172Z',
  }[n];
  el('path', { d: hair, fill: p.hair }, head);
  el('path', { d: 'M-6.5 -174v2M6.5 -174v2', stroke: '#2c2521', 'stroke-width': 2.6, 'stroke-linecap': 'round' }, head);
  el('path', { d: 'M-4 -164Q0 -161 4 -164', stroke: '#7d3f33', 'stroke-width': 1.7, fill: 'none', 'stroke-linecap': 'round' }, head);
  if (n === 5) for (const x of [-6.5, 6.5]) el('circle', { cx: x, cy: -173, r: 5.2, fill: 'none', stroke: '#3a3338', 'stroke-width': 1.3 }, head);
  const wool = sally(place);
  const bell = handbell(place, 0.9);
  const arms = el('path', { fill: 'none', stroke: p.jumper, 'stroke-width': 11, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, place);
  const hands = el('g', { fill: p.skin }, place);
  el('circle', { cx: -4, cy: 4, r: 6 }, hands);
  el('circle', { cx: 4, cy: -4, r: 6 }, hands);
  const label = el('g', { transform: `translate(0 ${n === 6 ? 42 : 24}) scale(${1 / p.size})`, class: 'who' }, place);
  el('text', { 'text-anchor': 'middle' }, label, `${n} ${p.name}`);
  return { n, lamp, head, base: -122, set(hand, wools, mode) {
    const y = -122 + hand;
    const ropes = mode === 'rope';
    rope.style.display = wool.style.display = ropes ? '' : 'none';
    bell.style.display = ropes ? 'none' : '';
    if (ropes) {
      rope.setAttribute('d', `M0 -460V${y}Q2 ${y + 60} 12 ${Math.min(-40, y + 84)}Q20 ${y + 60} 9 ${y + 6}`);
      wool.setAttribute('transform', `translate(0 ${-134 + wools})`);
    } else bell.setAttribute('transform', `translate(0 ${y}) scale(0.9)`);
    const elbow = (-140 + y) / 2 + 20 + Math.max(0, hand) * 0.2;
    arms.setAttribute('d', `M-19 -139L-29 ${elbow}L-5 ${y + 4}M19 -139L29 ${elbow}L5 ${y - 3}`);
    hands.setAttribute('transform', `translate(0 ${y})`);
    head.setAttribute('transform', `translate(0 ${Math.max(0, hand) * 0.1})`);
  } };
}

function you(parent) {
  const g = el('g', { transform: 'translate(481 372)', class: 'you' }, parent);
  const lamp = el('ellipse', { cx: 0, cy: -20, rx: 80, ry: 130, fill: 'url(#lamp)', class: 'lamp' }, g);
  const rope = el('path', { fill: 'none', stroke: '#e3cfa6', 'stroke-width': 6 }, g);
  const wool = sally(g, 2);
  const bell = handbell(g, 1.9);
  const arms = el('path', { fill: 'none', stroke: '#31598c', 'stroke-width': 25, 'stroke-linecap': 'round' }, g);
  const cuffs = el('path', { fill: 'none', stroke: '#24446d', 'stroke-width': 26 }, g);
  const hands = el('g', { fill: '#cf9a76', stroke: '#8d5d42', 'stroke-width': 1.5 }, g);
  for (const [x, y, s] of [[-6, 14, 1], [6, -10, -1]]) {
    const h = el('g', { transform: `translate(${x} ${y}) scale(${s} 1)` }, hands);
    el('path', { d: 'M-15 -8Q-14 -14 -4 -13L14 -11Q20 -9 17 -5Q21 -3 17 1Q20 4 16 7Q17 12 11 12L-6 13Q-16 12 -15 -8Z' }, h);
    el('path', { d: 'M4 -5H15M4 1H15M4 7H14', fill: 'none' }, h);
  }
  return { n: 4, lamp, set(hand, wools, mode) {
    const y = hand * 1.9;
    const ropes = mode === 'rope';
    rope.style.display = wool.style.display = ropes ? '' : 'none';
    bell.style.display = ropes ? 'none' : '';
    if (ropes) {
      rope.setAttribute('d', `M0 -460V${y}Q4 130 6 170`);
      wool.setAttribute('transform', `translate(0 ${-24 + wools * 2})`);
    } else bell.setAttribute('transform', `translate(0 ${y - 4}) scale(1.9)`);
    const L = [-88, 140], R = [88, 140];
    arms.setAttribute('d', `M${L}Q${-60} ${y + 70} -20 ${y + 24}M${R}Q60 ${y + 46} 20 ${y}`);
    cuffs.setAttribute('d', `M-28 ${y + 33}L-21 ${y + 25}M28 ${y + 9}L21 ${y + 1}`);
    hands.setAttribute('transform', `translate(0 ${y})`);
  } };
}

function room(svg) {
  const defs = el('defs', {}, svg);
  const grad = (name, id, stops, attrs = {}) => {
    const g = el(name, { id, ...attrs }, defs);
    for (const [offset, color, opacity = 1] of stops) el('stop', { offset, 'stop-color': color, 'stop-opacity': opacity }, g);
  };
  grad('radialGradient', 'lamp', [[0, '#ffe9a8', 0.95], [0.55, '#ffe08a', 0.45], [1, '#ffe08a', 0]]);
  grad('radialGradient', 'dusk', [[0.35, '#2a1a10', 0], [1, '#2a1a10', 0.5]], { cx: 0.5, cy: 0.42, r: 0.72 });
  grad('linearGradient', 'night', [[0, '#101a38'], [1, '#2c3b66']], { x2: 0, y2: 1 });
  el('path', { d: 'M282 188V104Q284 62 323 38Q362 62 364 104V188Z' }, el('clipPath', { id: 'pane' }, defs));

  el('rect', { width: 800, height: 470, fill: '#ead9b8' }, svg);
  el('path', { d: 'M0 0H800V22H0Z', fill: '#5d4229' }, svg);
  for (let x = 40; x < 800; x += 120) el('path', { d: `M${x} 0h26v30h-26Z`, fill: '#4a3420' }, svg);
  // stones showing through the limewash
  for (const [x, y, w] of [[22, 60, 50], [200, 70, 44], [214, 96, 36], [430, 150, 46], [500, 60, 40], [742, 170, 44], [30, 160, 34]])
    el('rect', { x, y, width: w, height: 18, rx: 4, fill: '#d9c39b' }, svg);
  // window
  el('path', { d: 'M272 196V104Q274 56 323 26Q372 56 374 104V196Z', fill: '#cbb288' }, svg);
  const pane = el('g', { 'clip-path': 'url(#pane)' }, svg);
  el('rect', { x: 280, y: 30, width: 90, height: 160, fill: 'url(#night)' }, pane);
  for (const [x, y] of [[296, 92], [310, 70], [338, 62], [350, 98], [330, 112], [300, 128], [344, 132], [318, 96]])
    el('circle', { cx: x, cy: y, r: 1.2, fill: '#fff6d8' }, pane);
  const sparks = el('g', {}, pane);
  el('path', { d: 'M280 190V168L292 158L304 168V160H316V152L324 146L332 152V172H344L354 164L366 172V190Z', fill: '#0b1124' }, pane);
  for (const [x, y] of [[290, 172], [309, 168], [323, 160], [353, 175]]) el('rect', { x, y, width: 4, height: 5, fill: '#ffd772' }, pane);
  el('path', { d: 'M323 38V188M282 112H364M282 150H364', stroke: '#cbb288', 'stroke-width': 4 }, svg);
  // clock
  el('circle', { cx: 632, cy: 92, r: 34, fill: '#4a3420' }, svg);
  el('circle', { cx: 632, cy: 92, r: 29, fill: '#fbf4e2' }, svg);
  for (let i = 0; i < 12; i++) el('path', { d: 'M632 66v5', stroke: '#2c2521', 'stroke-width': i % 3 ? 1.5 : 3, transform: `rotate(${i * 30} 632 92)` }, svg);
  const hour = el('path', { d: 'M632 95V76', stroke: '#2c2521', 'stroke-width': 4, 'stroke-linecap': 'round' }, svg);
  const minute = el('path', { d: 'M632 96V69', stroke: '#2c2521', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, svg);
  // a peal board, too far away to read
  el('path', { d: 'M700 46H782V140H700Z', fill: '#5d4229' }, svg);
  el('path', { d: 'M706 52H776V134H706Z', fill: '#1f2723' }, svg);
  el('path', { d: 'M722 62H760M714 72H768', stroke: '#d9b04c', 'stroke-width': 3 }, svg);
  for (let y = 84; y < 126; y += 7) el('path', { d: `M716 ${y}h${22 + y % 9}M746 ${y}h${16 + y % 5}`, stroke: '#d9b04c', 'stroke-width': 1.6 }, svg);
  // panelling, floor
  el('path', { d: 'M0 226H800V340H0Z', fill: '#365646' }, svg);
  el('path', { d: 'M0 226H800V236H0Z', fill: '#28412f' }, svg);
  for (let x = 14; x < 800; x += 66) el('rect', { x, y: 248, width: 50, height: 74, fill: 'none', stroke: '#28412f', 'stroke-width': 3 }, svg);
  el('path', { d: 'M0 336H800V470H0Z', fill: '#9a7148' }, svg);
  for (const y of [352, 374, 402, 436]) el('path', { d: `M0 ${y}H800`, stroke: '#7f5a36', 'stroke-width': 2 }, svg);
  el('ellipse', { cx: 404, cy: 436, rx: 372, ry: 78, fill: '#8d2f2b' }, svg);
  el('ellipse', { cx: 404, cy: 436, rx: 350, ry: 68, fill: 'none', stroke: '#d9b04c', 'stroke-width': 3 }, svg);
  // six hooks, five coats
  el('rect', { x: 34, y: 100, width: 168, height: 9, fill: '#5d4229' }, svg);
  const coats = ['#b8402f', '#3d4f63', '#5b4a3a', '#7c4467', '#2f8083', '#31598c'].map((fill, i) => {
    const x = 48 + i * 28;
    const g = el('g', { class: 'coat' }, svg);
    el('path', { d: `M${x - 4} 112Q${x} 108 ${x + 4} 112L${x + 12} 122L${x + 11} ${176 + i % 3 * 9}Q${x} ${182 + i % 3 * 9} ${x - 11} ${176 + i % 3 * 9}L${x - 12} 122Z`, fill }, g);
    el('path', { d: `M${x} 114V${174 + i % 3 * 9}`, stroke: '#0003', 'stroke-width': 1.5 }, g);
    el('path', { d: `M${x} 104v7q4 4 5 -1`, fill: 'none', stroke: '#d9b04c', 'stroke-width': 2.4 }, svg);
    return g;
  });
  return { sparks, hour, minute, coat: coats[5] };
}

export class Tower {
  constructor(svg, still) {
    this.svg = svg;
    this.still = still;
    this.room = room(svg);
    const people = el('g', {}, svg);
    this.ringers = {};
    for (const n of [1, 2, 6, 3, 5]) this.ringers[n] = person(people, n);
    this.ringers[4] = you(svg);
    el('rect', { width: 800, height: 470, fill: 'url(#dusk)', 'pointer-events': 'none' }, svg);
    this.words = el('g', {}, svg);
    this.motion = {};
    this.mode = 'bell';
    this.rest();
    this.join(false);
    this.time(23, 38);
  }

  join(yes) { this.room.coat.style.visibility = yes ? '' : 'hidden'; }
  time(h, m) {
    this.room.hour.setAttribute('transform', `rotate(${(h % 12) * 30 + m / 2} 632 92)`);
    this.room.minute.setAttribute('transform', `rotate(${m * 6} 632 92)`);
  }
  use(mode) { this.mode = mode; this.rest(); }
  rest() { this.motion = {}; for (const n in this.ringers) this.ringers[n].set(0, 0, this.mode); this.follow(null); }
  strike(n, at, stroke) { this.motion[n] = { at, stroke }; }
  follow(n) { for (const k in this.ringers) this.ringers[k].lamp.classList.toggle('on', +k === n); }

  draw(now) {
    const table = this.mode === 'rope' ? ROPE : BELL;
    for (const n in this.motion) {
      const { at, stroke } = this.motion[n];
      const t = now - at;
      if (t < -40 || t > 900) continue;
      const keys = table[stroke];
      this.ringers[n].set(mix(keys.hand, t), keys.sally ? mix(keys.sally, t) : 0, this.mode);
    }
  }

  say(n, text, ms = 1600) {
    this.words.replaceChildren();
    clearTimeout(this.hush);
    if (!text) return;
    const p = BAND[n];
    const w = text.length * 9.6 + 30;
    const x = Math.max(w / 2 + 8, Math.min(792 - w / 2, p.x));
    const y = p.y - 214 * p.size - 34;
    const g = el('g', { class: 'say' }, this.words);
    el('path', { d: `M${p.x - 7} ${y + 16}L${p.x} ${y + 30}L${p.x + 7} ${y + 16}Z`, fill: '#fffaf0' }, g);
    el('rect', { x: x - w / 2, y: y - 17, width: w, height: 35, rx: 14, fill: '#fffaf0' }, g);
    el('text', { x, y: y + 7, 'text-anchor': 'middle' }, g, text);
    this.hush = setTimeout(() => g.remove(), ms);
  }

  firework() {
    const x = 292 + Math.random() * 62, y = 62 + Math.random() * 60, color = ['#ffd772', '#ff9d7a', '#9fd6ff', '#c8f0a8', '#f3b3e6'][Math.random() * 5 | 0];
    const g = el('g', { transform: `translate(${x} ${y})` }, this.room.sparks);
    const burst = el('g', { class: this.still ? 'burst still' : 'burst' }, g);
    for (let i = 0; i < 12; i++) el('path', { d: 'M0 -5V-17', stroke: color, 'stroke-width': 2, 'stroke-linecap': 'round', transform: `rotate(${i * 30})` }, burst);
    setTimeout(() => g.remove(), this.still ? 4000 : 1500);
  }
  fireworks(on) {
    clearInterval(this.show);
    if (on) { this.firework(); this.show = setInterval(() => document.hidden || this.firework(), this.still ? 4200 : 1300); }
  }
}
