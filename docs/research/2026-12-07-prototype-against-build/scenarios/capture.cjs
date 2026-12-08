// Generic capture runner: node cap.cjs <scenario.json>
// scenario: { url, outDir, width, height, steps: [...] }
// step kinds: wait{ms} | shot{name} | text{name} | drag{x1,y1,x2,y2,n} | wheel{x,y,dy} |
//             click{x,y} | clickText{text} | key{key} | eval{name,js}
const fs = require('fs');
const path = require('path');
const { chromium } = require('/home/cookieninja/.nvm/versions/node/v22.22.0/lib/node_modules/clawdbot/node_modules/playwright-core');

(async () => {
  const sc = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  fs.mkdirSync(sc.outDir, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.HOME + '/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const context = await browser.newContext({
    viewport: { width: sc.width, height: sc.height },
    hasTouch: !!sc.touch,
    isMobile: !!sc.touch,
    deviceScaleFactor: 1,
    reducedMotion: sc.reducedMotion || 'no-preference',
  });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('console', m => { if (m.type() === 'error') errs.push('console.error: ' + m.text().slice(0, 300)); });
  const log = [];
  const t0 = Date.now();
  const stamp = () => ((Date.now() - t0) / 1000).toFixed(1) + 's';
  await page.goto(sc.url, { waitUntil: 'load', timeout: 240000 });
  log.push(`${stamp()} loaded ${sc.url}`);
  for (const s of sc.steps) {
    switch (s.do) {
      case 'wait': await page.waitForTimeout(s.ms); break;
      case 'shot': await page.screenshot({ path: path.join(sc.outDir, s.name + '.png') }); log.push(`${stamp()} shot ${s.name}`); break;
      case 'text': {
        const txt = await page.evaluate(() => document.body.innerText);
        fs.writeFileSync(path.join(sc.outDir, s.name + '.txt'), txt);
        log.push(`${stamp()} text ${s.name}: ${txt.replace(/\s+/g, ' ').slice(0, 400)}`);
        break;
      }
      case 'drag': {
        await page.mouse.move(s.x1, s.y1);
        await page.mouse.down();
        const n = s.n || 20;
        for (let i = 1; i <= n; i++) {
          await page.mouse.move(s.x1 + ((s.x2 - s.x1) * i) / n, s.y1 + ((s.y2 - s.y1) * i) / n);
          await page.waitForTimeout(16);
        }
        await page.mouse.up();
        log.push(`${stamp()} drag ${s.x1},${s.y1} -> ${s.x2},${s.y2}`);
        break;
      }
      case 'wheel': await page.mouse.move(s.x, s.y); await page.mouse.wheel(0, s.dy); log.push(`${stamp()} wheel ${s.dy} at ${s.x},${s.y}`); break;
      case 'click': await page.mouse.click(s.x, s.y); log.push(`${stamp()} click ${s.x},${s.y}`); break;
      case 'tap': await page.touchscreen.tap(s.x, s.y); log.push(`${stamp()} tap ${s.x},${s.y}`); break;
      case 'clickText': {
        const loc = page.getByText(s.text, { exact: s.exact || false }).first();
        await loc.click({ timeout: 10000 }).catch(e => log.push(`${stamp()} clickText FAILED ${s.text}: ${e.message.slice(0, 120)}`));
        log.push(`${stamp()} clickText ${s.text}`);
        break;
      }
      case 'key': await page.keyboard.press(s.key); log.push(`${stamp()} key ${s.key}`); break;
      case 'select': {
        const opts = await page.evaluate(() => [...document.querySelectorAll('select')].map(sel => [...sel.options].map(o => o.text + '=' + o.value)));
        log.push(`${stamp()} selects: ${JSON.stringify(opts).slice(0, 600)}`);
        const arg = s.index !== undefined ? { index: s.index } : s.value;
        await page.locator('select').nth(s.nth || 0).selectOption(arg);
        log.push(`${stamp()} select ${JSON.stringify(arg)}`);
        break;
      }
      case 'eval': {
        const r = await page.evaluate(s.js);
        log.push(`${stamp()} eval ${s.name}: ${JSON.stringify(r).slice(0, 400)}`);
        break;
      }
    }
  }
  fs.writeFileSync(path.join(sc.outDir, 'log.txt'), log.join('\n') + '\n\nERRORS:\n' + errs.slice(0, 30).join('\n') + '\n');
  console.log(log.join('\n'));
  console.log('ERRORS (' + errs.length + '):\n' + errs.slice(0, 8).join('\n'));
  await browser.close();
})().catch(e => { console.error('FAIL', e.stack || e.message); process.exit(1); });
