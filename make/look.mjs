// Looks at the page at several moments. node make/look.mjs URL OUTDIR
const { chromium } = await import(process.env.PLAYWRIGHT);
const [url, out] = process.argv.slice(2);
const browser = await chromium.launch();
for (const [name, width, height] of [['desk', 1280, 720], ['phone', 390, 780]]) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', e => console.log(name, 'ERROR', e.message));
  page.on('console', m => m.type() === 'error' && console.log(name, m.text()));
  const shot = n => page.screenshot({ path: `${out}/os-${name}-${n}.png` });
  const click = text => page.getByRole('button', { name: text, exact: true }).click();
  await page.goto(url);
  await page.waitForTimeout(500);
  await shot(1);
  await click('Go up the stairs');
  await click('Ring');
  await page.waitForTimeout(8200);
  await page.keyboard.press(' ');
  await shot(2);
  await page.keyboard.press('Escape');
  await click('Just listen');
  await page.waitForTimeout(37000);
  await shot(3);
  await click('Go on');
  await click('Just listen');
  await page.waitForTimeout(22000);
  await shot(4);
  await page.waitForTimeout(41000);
  await click('Go on');
  await click('Just listen');
  await page.waitForTimeout(17300);
  await shot(5);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth);
  console.log(name, 'page width', wide, 'of', width);
  await page.close();
}
await browser.close();
