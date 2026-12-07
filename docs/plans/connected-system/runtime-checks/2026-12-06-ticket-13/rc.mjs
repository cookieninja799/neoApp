// Runtime check for ticket 13 (the pull-back plays on every page load). Headless
// Chromium on software GL. Run: node rc.mjs <scenario|all>
// Same pattern as ticket 05's rc.mjs; it only observes (frozen clock, readouts)
// and uses the visitor's own inputs (Skip, wheel, key). It never moves the camera.
import { chromium } from 'playwright-core';
import fs from 'fs';
const EXE = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell';
const OUT = process.env.RC_OUT || process.env.HOME + '/rc-cs13/shots';
const BASE = process.env.RC_BASE || 'http://localhost:3113/';
fs.mkdirSync(OUT, { recursive: true });
const log = (...a) => console.log(...a);
const ARGS = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const VIEWS = {
  desktop: { viewport: { width: 1280, height: 800 } },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
};

const INIT = (opts) => {
  const t = { appear: null, gone: null };
  window.__rc = t;
  const real = performance.now.bind(performance);
  // startFrozen: the clock is held from page start, so a slow first frame cannot eat
  // the opening; the script thaws it after the opening frame is captured.
  let skew = 0, frozenAt = opts && opts.startFrozen ? real() : null;
  performance.now = () => (frozenAt !== null ? frozenAt : real() - skew);
  window.__freeze = () => { if (frozenAt === null) frozenAt = real() - skew; };
  window.__thaw = () => { if (frozenAt !== null) { skew = real() - frozenAt; frozenAt = null; } };
  setInterval(() => {
    const skip = document.querySelector('[data-testid="skip-opening"]');
    const now = performance.now();
    if (skip && t.appear === null) t.appear = now;
    if (!skip && t.appear !== null && t.gone === null) t.gone = now;
  }, 16);
};

async function open(browser, viewName, fixture, extra = {}) {
  const { startFrozen, ...ctxOpts } = extra;
  const ctx = await browser.newContext({ ...VIEWS[viewName], ...ctxOpts });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 200)));
  await page.addInitScript(INIT, { startFrozen: !!extra.startFrozen });
  await page.goto(`${BASE}?fixture=${fixture}`, { waitUntil: 'networkidle', timeout: 240000 }).catch((e) => log('goto', e.message));
  return { ctx, page, errors };
}

const sliderValue = (page) => page.locator('[data-testid="track-slider"]').inputValue().then(Number);
const skipVisible = (page) => page.locator('[data-testid="skip-opening"]').count().then((n) => n > 0);
const caption = (page) => page.locator('[data-testid="track-caption"]').innerText();
const readoutText = (page) => page.locator('[data-testid="track-readout-distance"]').innerText();
const waitSkip = (page, ms = 120000) => page.locator('[data-testid="skip-opening"]').waitFor({ state: 'attached', timeout: ms });
const store = (page) => page.evaluate(() => window.__scene.get().camera.position.length());

async function cam(page) {
  return page.evaluate(() => {
    const st = window.__scene.get();
    const d = st.camera.position.length();
    const fov = (st.camera.fov * Math.PI) / 180;
    const H = st.size.height, W = st.size.width;
    const earthPx = 2 * Math.tan(Math.asin(Math.min(1, 1 / d))) * (H / 2) / Math.tan(fov / 2);
    return { dist: d, earthShare: earthPx / Math.min(W, H) };
  });
}

// One load's three frames: opening (Earth large), mid pull-back (Moon caption), Today.
async function threeFrames(page, tag) {
  await waitSkip(page);
  await page.waitForTimeout(1500); // let a few frames render at t=0 (clock is held)
  const c0 = await cam(page);
  await page.screenshot({ path: `${OUT}/${tag}-1-opening.png` });
  await page.evaluate(() => window.__thaw());
  log(tag, 'opening', JSON.stringify({ dist: +c0.dist.toFixed(2), earthShare: +c0.earthShare.toFixed(3), caption: await caption(page), skipShown: await skipVisible(page) }));
  await page.waitForTimeout(2200); // about 40% of the way: the camera is between Earth and Today
  await page.evaluate(() => window.__freeze());
  await page.screenshot({ path: `${OUT}/${tag}-2-mid-pullback.png` });
  await page.evaluate(() => window.__thaw());
  log(tag, 'mid', JSON.stringify({ slider: await sliderValue(page), dist: Math.round((await cam(page)).dist) }), (await readoutText(page)).split('·')[0].trim(), '|', await caption(page));
  await page.locator('[data-testid="skip-opening"]').waitFor({ state: 'detached', timeout: 30000 }).catch(() => log(tag, 'skip never went'));
  await page.waitForTimeout(1500);
  const c1 = await cam(page);
  await page.screenshot({ path: `${OUT}/${tag}-3-today.png` });
  const t = await page.evaluate(() => window.__rc);
  log(tag, 'today', JSON.stringify({ dist: Math.round(c1.dist), caption: await caption(page), pullbackSeconds: t.gone && t.appear ? +((t.gone - t.appear) / 1000).toFixed(2) : null }));
}

const scenarios = {
  // Load, three frames; reload the same tab (same sessionStorage), three frames again.
  async shots(browser) {
    for (const fixture of (process.env.RC_FIXTURES || 'far,close').split(',')) {
      for (const view of (process.env.RC_VIEWS || 'desktop,phone').split(',')) {
        const { ctx, page, errors } = await open(browser, view, fixture, { startFrozen: true });
        await threeFrames(page, `${view}-${fixture}-load1`);
        await page.reload({ waitUntil: 'networkidle' });
        const stored = await page.evaluate(() => JSON.stringify(Object.keys(sessionStorage)));
        log(view, fixture, 'sessionStorage keys after reload:', stored);
        await threeFrames(page, `${view}-${fixture}-reload`);
        log(view, fixture, 'errors', JSON.stringify(errors));
        await ctx.close();
      }
    }
  },

  // Pull-back seconds, Skip shown to gone, on a first load and on a reload.
  async duration(browser) {
    for (const fixture of (process.env.RC_FIXTURES || 'far,close').split(',')) {
      for (const view of (process.env.RC_VIEWS || 'desktop,phone').split(',')) {
        const { ctx, page } = await open(browser, view, fixture);
        for (const which of ['load', 'reload']) {
          if (which === 'reload') await page.reload({ waitUntil: 'networkidle' });
          await page.waitForFunction(() => window.__rc && window.__rc.gone !== null, null, { timeout: 60000 });
          const t = await page.evaluate(() => window.__rc);
          log(view, fixture, which, 'pull-back seconds (Skip shown to gone):', ((t.gone - t.appear) / 1000).toFixed(2));
        }
        await ctx.close();
      }
    }
  },

  // On a RELOAD (the case that used to open still), each input stops the pull-back.
  async interrupt(browser) {
    const cases = [
      ['skip button', async (page) => { await page.locator('[data-testid="skip-opening"]').click({ force: true }); }],
      ['wheel', async (page) => { await page.mouse.move(400, 300); await page.mouse.wheel(0, 120); }],
      ['key (x)', async (page) => { await page.keyboard.press('x'); }],
    ];
    for (const [name, act] of cases) {
      const { ctx, page } = await open(browser, 'desktop', 'far', { startFrozen: true });
      await page.reload({ waitUntil: 'networkidle' });
      await waitSkip(page);
      await page.waitForTimeout(1000);
      await page.evaluate(() => window.__thaw());
      await page.waitForTimeout(1200);
      await page.evaluate(() => window.__freeze());
      const before = await sliderValue(page);
      log('interrupt', name, 'pull-back running on the reloaded page, slider', before, 'skip shown', await skipVisible(page));
      await page.evaluate(() => window.__thaw());
      await act(page);
      await page.waitForTimeout(300);
      const after = await sliderValue(page);
      await page.screenshot({ path: `${OUT}/desktop-far-reload-stopped-by-${name.replace(/\W+/g, '-')}.png` });
      await page.waitForTimeout(1500);
      const later = await sliderValue(page);
      log('interrupt after reload:', name, JSON.stringify({ before, after, later, skipStillShown: await skipVisible(page), notRestarted: name === 'skip button' ? true : after === later }));
      await ctx.close();
    }
  },

  // Reduced motion: opens on Today, still, on a load and on a reload.
  async reduced(browser) {
    for (const view of (process.env.RC_VIEWS || 'desktop,phone').split(',')) {
      const { ctx, page } = await open(browser, view, 'far', { reducedMotion: 'reduce' });
      for (const which of ['load', 'reload']) {
        if (which === 'reload') await page.reload({ waitUntil: 'networkidle' });
        await page.waitForTimeout(3000);
        const t0 = await sliderValue(page);
        await page.waitForTimeout(3000);
        const t1 = await sliderValue(page);
        log('reduced', view, which, JSON.stringify({ slider: t0, laterSlider: t1, skipShown: await skipVisible(page), caption: await caption(page) }));
        await page.screenshot({ path: `${OUT}/${view}-far-reduced-${which}-today.png` });
      }
      await ctx.close();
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
