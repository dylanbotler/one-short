// How loud each set of bells is: node make/loud.mjs URL (needs PLAYWRIGHT, as evening.mjs does)
const { chromium } = await import(process.env.PLAYWRIGHT);
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(process.argv[2]);
for (const set of ['hand', 'half', 'open']) {
  const r = await page.evaluate(async set => {
    const ctx = new OfflineAudioContext(1, 44100 * 14, 44100);
    Object.defineProperty(ctx, 'state', { value: 'running' });
    window.AudioContext = function () { return ctx; };
    const { Bells } = await import('./sound.js');
    const bells = new Bells();
    bells.wake();
    bells.prepare(set);
    const from = performance.now() + 50, beat = 420;
    for (let row = 0; row < 4; row++) for (let i = 0; i < 6; i++)
      bells.strike(i + 1, set, row % 2 ? 'back' : 'hand', from + (row * 6 + (row >> 1) + i) * beat);
    const d = (await ctx.startRendering()).getChannelData(0);
    const rows = [0, 1, 2, 3].map(row => {
      const a = Math.round((50 + (row * 6 + (row >> 1)) * beat) * 44.1), b = a + Math.round(6 * beat * 44.1);
      let peak = 0, sum = 0;
      for (let i = a; i < b; i++) { peak = Math.max(peak, Math.abs(d[i])); sum += d[i] * d[i]; }
      return `peak ${peak.toFixed(2)} rms ${Math.sqrt(sum / (b - a)).toFixed(3)}`;
    });
    return rows.join(' | ');
  }, set);
  console.log(set.padEnd(5), r);
}
await browser.close();
