// Plays the whole evening through, ringing the 4 a little unevenly, and pictures every page.
// PLAYWRIGHT=.../index.mjs node make/evening.mjs URL OUTDIR [width] [height] [jitter ms] [reduce]
const [, , url, out, w = 1280, h = 720, jitter = 80, reduce] = process.argv;
const { chromium } = await import(process.env.PLAYWRIGHT);
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: +w, height: +h }, reducedMotion: reduce ? 'reduce' : 'no-preference', acceptDownloads: true });
let errors = 0, n = 0, last = '', ringing = 0;
page.on('pageerror', e => { errors++; console.log('ERROR', e.message); });
page.on('console', m => { if (m.type() === 'error') { errors++; console.log('CONSOLE', m.text()); } });
const shot = async () => page.screenshot({ path: `${out}/ev-${w}-${String(++n).padStart(2, '0')}.png`, fullPage: true });
await page.goto(url);
const told = [];
await page.exposeFunction('told', t => { told.push(t); console.log('   TOLD', t); });
await page.evaluate(() => {
  new MutationObserver(() => { const t = document.querySelector('#calls').textContent; if (t) window.told(t); })
    .observe(document.querySelector('#calls'), { childList: true });
  new MutationObserver(() => { const s = document.querySelector('#words .strip'); if (s) window.told(s.getAttribute('aria-label')); })
    .observe(document.querySelector('#words'), { childList: true });
});
await page.evaluate(jitter => {
  let aim = null, off = 0;
  const loop = () => {
    const b = window.oneShort, now = performance.now();
    const own = b && b.nextOwn(now);
    if (own) {
      if (own !== aim) { aim = own; off = (Math.random() + Math.random() + Math.random() - 1.5) * jitter * 2; }
      if (own.t === null && now >= b.due(own) + off && now - (loop.at || 0) > 200) {
        loop.at = now;
        dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
        dispatchEvent(new KeyboardEvent('keyup', { key: ' ' }));
      }
    }
    setTimeout(loop, 8);
  };
  loop();
}, +jitter);
const t0 = Date.now();
while (Date.now() - t0 < 720000) {
  const state = await page.evaluate(() => ({
    words: document.querySelector('#panel')?.innerText || '',
    buttons: [...document.querySelectorAll('main button')].filter(b => b.offsetParent && !b.closest('header')).map(b => b.textContent.trim()),
  }));
  const seen = JSON.stringify(state);
  if (seen !== last) {
    last = seen;
    console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', state.words.replace(/\s+/g, ' ').slice(0, 330));
    await page.waitForTimeout(500);
    await shot();
  }
  if (state.buttons.some(b => /keep the board/i.test(b))) {
    const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /keep the board/i }).click()]);
    await file.saveAs(`${out}/ev-board.png`);
    console.log('board saved as', file.suggestedFilename());
    break;
  }
  if (state.buttons.includes('Pull')) { if (++ringing % 80 === 0) await shot(); }
  else {
    const go = state.buttons.find(b => !/again|listen|skip|sound|stand|myself/i.test(b));
    if (go) await page.getByRole('button', { name: go, exact: true }).click();
  }
  await page.waitForTimeout(400);
}
for (const [what, n] of [['Go, plain hunting!', 2], ['Go, Plain Bob Minor!', 1], ["That's all!", 3], ['Stand!', 4], ['blows: ', 4]]) {
  const got = told.filter(t => t.includes(what)).length;
  if (got !== n) { errors++; console.log('ERROR', what, 'told', got, 'times, not', n); }
}
console.log('EVENING OVER,', errors, 'errors');
await browser.close();
