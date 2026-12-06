import { chromium } from 'playwright-core';
import fs from 'fs';
const EXE = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell';
const OUT = process.env.HOME + '/rc-cs11/shots';
fs.mkdirSync(OUT, { recursive: true });
const URL = 'http://localhost:3012/';
const log = (...a) => console.log(...a);

async function run(name, viewport, webgl) {
  const args = ['--no-sandbox'];
  if (webgl) args.push('--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader');
  else args.push('--disable-gpu', '--disable-3d-apis', '--disable-webgl');
  const browser = await chromium.launch({ executablePath: EXE, args });
  const page = await browser.newPage({ viewport });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 200)));
  await page.goto(URL, { waitUntil: 'networkidle', timeout: 120000 }).catch((e) => log('goto', e.message));
  await page.waitForTimeout(4000);
  await page.screenshot({ path: `${OUT}/${name}-1-page.png` });
  const hasWebgl = await page.evaluate(() => { try { return !!document.createElement('canvas').getContext('webgl2') || !!document.createElement('canvas').getContext('webgl'); } catch { return false; } });
  log(name, 'webgl context available:', hasWebgl);
  // open the list drawer if there is a button
  const listBtn = page.getByRole('button', { name: /list/i }).first();
  if (await listBtn.count()) { await listBtn.click(); await page.waitForTimeout(800); }
  await page.screenshot({ path: `${OUT}/${name}-2-list.png` });
  const bodyText = await page.evaluate(() => document.body.innerText);
  fs.writeFileSync(`${OUT}/${name}-list-text.txt`, bodyText);
  log(name, 'text has "light takes":', /light takes/i.test(bodyText), '| apparent size:', /Moon/.test(bodyText), '| unavailable sentence:', /picture is unavailable/i.test(bodyText));
  const open = page.getByRole('button', { name: /open panel/i }).first();
  if (await open.count()) {
    await open.scrollIntoViewIfNeeded();
    await open.click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${OUT}/${name}-3-panel.png` });
    const term = page.getByRole('button', { name: /light travel time/i }).first();
    if (await term.count()) {
      await term.scrollIntoViewIfNeeded();
      await term.click();
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${OUT}/${name}-4-panel-term.png` });
      const links = await page.evaluate(() => [...document.querySelectorAll('a')].map((a) => a.href).filter((h) => /science\.nasa|horizons/.test(h)));
      log(name, 'term links:', JSON.stringify(links));
    } else log(name, 'no light travel time term button');
  } else log(name, 'no Open panel button');
  log(name, 'console errors:', JSON.stringify(errors));
  await browser.close();
}
await run('desktop', { width: 1280, height: 800 }, true);
await run('phone', { width: 390, height: 844 }, true);
await run('nowebgl', { width: 1280, height: 800 }, false);
