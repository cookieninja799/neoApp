// Runtime check for ticket 06 (the light ruler). Headless Chromium on software GL.
// Run: PW_CORE=<path to playwright-core> RC_BASE=http://localhost:PORT/ node rc.mjs <scenario|all>
import fs from 'fs';
const pw = await import(process.env.PW_CORE || 'playwright-core');
const chromium = pw.chromium ?? pw.default.chromium;
const EXE = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell';
const OUT = process.env.RC_OUT || process.env.HOME + '/rc-cs06/shots';
const BASE = process.env.RC_BASE || 'http://localhost:3066/';
fs.mkdirSync(OUT, { recursive: true });
const log = (...a) => console.log(...a);
const ARGS = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const VIEWS = {
  desktop: { viewport: { width: 1280, height: 800 } },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
};

async function open(browser, viewName, fixture, extra = {}) {
  const ctx = await browser.newContext({ ...VIEWS[viewName], ...extra });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 200)));
  await page.goto(`${BASE}?fixture=${fixture}`, { waitUntil: 'networkidle', timeout: 240000 }).catch((e) => log('goto', e.message));
  return { ctx, page, errors };
}

const sliderValue = (page) => page.locator('[data-testid="track-slider"]').inputValue().then(Number);
const clock = (page) => page.locator('[data-testid="ruler-clock"]').innerText().catch(() => null);
const readout = (page) => page.locator('[data-testid="track-readout-distance"]').innerText();
const status = (page) => page.locator('[data-testid="ruler-play"]').innerText().catch(() => null);
const lit = (page) => page.evaluate(() => [...document.querySelectorAll('[data-testid^="ruler-arrival-"]')].map((e) => e.dataset.lit));
const pulse = (page) => page.evaluate(() => { const s = window.__scene.get(); const p = s.scene.getObjectByName('ruler-pulse'); return p ? { visible: p.visible, scale: p.scale.x } : null; });

async function toToday(page) {
  await page.locator('[data-testid="skip-opening"]').waitFor({ state: 'attached', timeout: 120000 }).catch(() => {});
  await page.locator('[data-testid="skip-opening"]').click().catch(() => {});
  await page.waitForTimeout(500);
}
async function fromEarth(page) {
  await toToday(page);
  await page.locator('[data-testid="stop-earth"]').click();
  await page.waitForTimeout(7000);
}

const scenarios = {
  // Screenshots: the ruler at 20x on each fixture day and view.
  async shots(browser) {
    for (const fixture of ['far', 'close']) {
      for (const view of ['desktop', 'phone']) {
        const { ctx, page, errors } = await open(browser, view, fixture);
        await fromEarth(page);
        await page.screenshot({ path: `${OUT}/${view}-${fixture}-1-idle-earth.png` });
        // The close-pass day is short (its Today stop is about 25 lunar distances out): 1x lets it be seen.
        await page.locator(`[data-testid="ruler-rate-${fixture === 'far' ? 20 : 1}"]`).click();
        await page.locator('[data-testid="ruler-play"]').click();
        for (let i = 1; i <= 4; i++) {
          await page.waitForTimeout(fixture === 'far' ? 2500 : 6000);
          await page.screenshot({ path: `${OUT}/${view}-${fixture}-2-run-${i}.png` });
          log(view, fixture, 'run', i, JSON.stringify({ clock: await clock(page), readout: (await readout(page)).split('·').slice(0, 2).join('·'), lit: await lit(page), pulse: await pulse(page), slider: await sliderValue(page) }));
        }
        log(view, fixture, 'errors', JSON.stringify(errors));
        await ctx.close();
      }
    }
  },

  // After the rebase onto master (tickets 07 and 10 landed): the ruler running on the far day,
  // the pip wording, then the Distances control and a NEO view with the ruler.
  async after(browser) {
    for (const view of ['desktop', 'phone']) {
      const { ctx, page, errors } = await open(browser, view, 'far');
      await fromEarth(page);
      if (view === 'phone') {
        // Ticket 10: the phone opens in the compressed layout. The ruler's controls and clock still run;
        // its drawn parts (pulse, rings, labels) wait for the true layout.
        await page.locator('[data-testid="ruler-rate-20"]').click();
        await page.locator('[data-testid="ruler-play"]').click();
        await page.waitForTimeout(3000);
        await page.screenshot({ path: `${OUT}/phone-far-0-default-compressed-run.png` });
        log(view, 'default layout run', JSON.stringify({ clock: await clock(page), pulse: await pulse(page), ringLabelsShown: await page.locator('[data-testid^="ruler-ring-label-"]:not(.hidden)').count(), arrivalsShown: await page.locator('[data-testid^="ruler-arrival-"]:not(.hidden)').count() }));
        await page.keyboard.press('Escape');
        await page.locator('label[for="' + await page.locator('[data-testid="distance-mode-true"]').getAttribute('id') + '"]').click();
        await page.locator('[data-testid="stop-earth"]').click(); await page.waitForTimeout(7000);
      }
      await page.locator('[data-testid="ruler-rate-20"]').click();
      await page.locator('[data-testid="ruler-play"]').click();
      await page.waitForTimeout(2500);
      await page.screenshot({ path: `${OUT}/${view}-far-1-run-early.png` });
      await page.waitForTimeout(view === 'desktop' ? 11000 : 5000);
      await page.screenshot({ path: `${OUT}/${view}-far-2-run-lit.png` });
      const pip = await page.locator('[data-testid="earth-pip-label"]').evaluate((el) => ({ text: el.textContent, hidden: el.classList.contains('hidden') })).catch(() => null);
      log(view, 'run', JSON.stringify({ clock: await clock(page), lit: await lit(page), pulse: await pulse(page), rings: await page.locator('[data-testid^="ruler-ring-label-"]:not(.hidden)').allInnerTexts(), pip }));
      // Compressed: the ruler's drawn parts stand down; the controls stay.
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
      await page.locator('[data-testid="stop-today"]').evaluate((el) => el.click()); await page.waitForTimeout(7000);
      await page.locator('label[for="' + await page.locator('[data-testid="distance-mode-compressed"]').getAttribute('id') + '"]').click(); await page.waitForTimeout(1500);
      await page.locator('[data-testid="ruler-play"]').click(); await page.waitForTimeout(1500);
      await page.screenshot({ path: `${OUT}/${view}-far-3-compressed-run.png` });
      log(view, 'compressed', JSON.stringify({ clock: await clock(page), pulse: await pulse(page), rings: await page.locator('[data-testid^="ruler-ring-label-"]:not(.hidden)').count(), arrivals: await page.locator('[data-testid^="ruler-arrival-"]:not(.hidden)').count() }));
      await page.locator('label[for="' + await page.locator('[data-testid="distance-mode-true"]').getAttribute('id') + '"]').click(); await page.waitForTimeout(500);
      // A NEO view: no ruler panel, no labels.
      await page.locator('[data-testid="stop-today"]').evaluate((el) => el.click()); await page.waitForTimeout(7000);
      const picker = page.locator('[data-testid="neo-picker"]');
      const inView = (await picker.count()) > 0;
      await picker.selectOption({ index: 1 });
      await page.waitForTimeout(6000);
      await page.screenshot({ path: `${OUT}/${view}-far-4-neo-view.png` });
      log(view, 'neo view', JSON.stringify({ pickerSeen: inView, neoViewHud: await page.locator('[data-testid="neo-view-hud"]').count(), rulerHud: await page.locator('[data-testid="ruler-hud"]').count(), arrivals: await page.locator('[data-testid^="ruler-arrival-"]:not(.hidden)').count() }));
      log(view, 'errors', JSON.stringify(errors));
      await ctx.close();
    }
  },

  // The clock names the multiple at every preset.
  async clock(browser) {
    const { ctx, page } = await open(browser, 'desktop', 'far');
    await fromEarth(page);
    log('idle clock:', await clock(page));
    for (const group of await page.locator('[data-testid^="ruler-rate-"]').all()) {
      await group.click();
      log('rate', await group.innerText(), '->', await clock(page), '| aria:', await group.getAttribute('aria-label'));
    }
    await ctx.close();
  },

  // Esc and a tap on a stop at any moment of a run; each input stops the ruler.
  async stops(browser) {
    const cases = [
      ['Esc', 'desktop', async (page) => { await page.keyboard.press('Escape'); }],
      ['tap on the Today stop', 'phone', async (page) => { await page.locator('[data-testid="stop-today"]').tap(); }],
      ['click on the Today stop', 'desktop', async (page) => { await page.locator('[data-testid="stop-today"]').evaluate((el) => el.click()); }],
      ['wheel', 'desktop', async (page) => { await page.mouse.move(400, 300); await page.mouse.wheel(0, 120); }],
      ['key x', 'desktop', async (page) => { await page.keyboard.press('x'); }],
      ['mouse press on the Scene', 'desktop', async (page) => { await page.mouse.click(300, 200); }],
      ['tap on the Scene', 'phone', async (page) => { await page.touchscreen.tap(195, 120); }],
      ['slider press', 'desktop', async (page) => { await page.locator('[data-testid="track-slider"]').click({ position: { x: 20, y: 10 } }); }],
    ];
    for (const delay of [400, 2500]) {
      for (const [name, view, act] of cases) {
        const { ctx, page } = await open(browser, view, 'far');
        await fromEarth(page);
        await page.locator('[data-testid="ruler-rate-20"]').click();
        await page.locator('[data-testid="ruler-play"]').click();
        await page.waitForTimeout(delay);
        const before = await sliderValue(page);
        await act(page);
        await page.waitForTimeout(250);
        const clk = await clock(page);
        const a = await sliderValue(page);
        await page.waitForTimeout(8000);
        const b = await sliderValue(page);
        log('stop', name, view, `after ${delay} ms`, JSON.stringify({ before, a, settled: b, button: await status(page), clock: clk, readout: (await readout(page)).split('·')[0].trim() }));
        await ctx.close();
      }
    }
  },

  // Space pauses and resumes; Play and Pause by button.
  async space(browser) {
    const { ctx, page } = await open(browser, 'desktop', 'far');
    await fromEarth(page);
    await page.locator('[data-testid="ruler-rate-20"]').click();
    await page.locator('[data-testid="ruler-play"]').click();
    await page.waitForTimeout(1500);
    const a = await sliderValue(page);
    await page.mouse.move(640, 300);
    await page.keyboard.press('Space'); await page.waitForTimeout(200);
    const b = await sliderValue(page); await page.waitForTimeout(1500); const c = await sliderValue(page);
    log('space pause', JSON.stringify({ running: a, atPause: b, later: c, held: b === c, button: await status(page) }));
    await page.keyboard.press('Space'); await page.waitForTimeout(1500);
    const d = await sliderValue(page);
    log('space resume', JSON.stringify({ d, moved: d > c, button: await status(page) }));
    await page.locator('[data-testid="ruler-play"]').click(); await page.waitForTimeout(200);
    const e = await sliderValue(page); await page.waitForTimeout(1000);
    log('button pause', JSON.stringify({ e, held: e === (await sliderValue(page)), button: await status(page) }));
    await ctx.close();
  },

  // Reduced motion: no pulse, no auto-run, ring labels and light times shown.
  async reduced(browser) {
    for (const view of ['desktop', 'phone']) {
      for (const fixture of ['far', 'close']) {
        const { ctx, page, errors } = await open(browser, view, fixture, { reducedMotion: 'reduce' });
        await page.waitForTimeout(4000);
        const t0 = await sliderValue(page);
        await page.keyboard.press('Space'); await page.waitForTimeout(2000);
        await page.waitForTimeout(3000);
        log('reduced', view, fixture, JSON.stringify({
          slider: [t0, await sliderValue(page)],
          rulerHud: await page.locator('[data-testid="ruler-hud"]').count(),
          pulse: await pulse(page),
          ringLabels: await page.locator('[data-testid^="ruler-ring-label-"]').allInnerTexts(),
          arrivals: (await page.locator('[data-testid^="ruler-arrival-"]').allInnerTexts()).slice(0, 4),
          arrivalCount: await page.locator('[data-testid^="ruler-arrival-"]').count(),
          errors,
        }));
        await page.screenshot({ path: `${OUT}/${view}-${fixture}-reduced.png` });
        await ctx.close();
      }
    }
  },
};

const which = process.argv[2] || 'all';
const browser = await chromium.launch({ executablePath: EXE, args: ARGS });
try {
  for (const [name, fn] of Object.entries(scenarios)) {
    if (which !== 'all' && which !== name) continue;
    log(`\n=== ${name} ===`);
    await fn(browser);
  }
} finally {
  await browser.close();
}
