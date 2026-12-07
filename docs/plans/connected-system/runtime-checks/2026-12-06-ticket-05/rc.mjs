// Runtime check for ticket 05 (the camera track in the Scene). Headless
// Chromium on software GL. Run: node rc.mjs <scenario|all>
import { chromium } from 'playwright-core';
import fs from 'fs';
const EXE = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell';
const OUT = process.env.RC_OUT || process.env.HOME + '/rc-cs05/shots';
const BASE = process.env.RC_BASE || 'http://localhost:3055/';
fs.mkdirSync(OUT, { recursive: true });
const log = (...a) => console.log(...a);
const ARGS = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const VIEWS = {
  desktop: { viewport: { width: 1280, height: 800 } },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
};

const INIT = () => {
  // Watch Skip: when it first shows and when it is gone (the pull-back's length).
  const t = { appear: null, gone: null, samples: [] };
  window.__rc = t;
  // A frozen clock for the controller (it reads performance.now): the camera holds still
  // for a screenshot, and thaws with no jump.
  const real = performance.now.bind(performance);
  let skew = 0, frozenAt = null;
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
  const ctx = await browser.newContext({ ...VIEWS[viewName], ...extra });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 200)));
  await page.addInitScript(INIT);
  await page.goto(`${BASE}?fixture=${fixture}`, { waitUntil: 'networkidle', timeout: 240000 }).catch((e) => log('goto', e.message));
  return { ctx, page, errors };
}

const sliderValue = (page) => page.locator('[data-testid="track-slider"]').inputValue().then(Number);
const skipVisible = (page) => page.locator('[data-testid="skip-opening"]').count().then((n) => n > 0);
const caption = (page) => page.locator('[data-testid="track-caption"]').innerText();
const readoutText = (page) => page.locator('[data-testid="track-readout-distance"]').innerText();

async function cam(page) {
  return page.evaluate(() => {
    const st = window.__scene.get();
    const p = st.camera.position;
    const d = p.length();
    const fov = (st.camera.fov * Math.PI) / 180;
    const W = st.size.width, H = st.size.height;
    // Earth's silhouette: angular radius asin(1/d); pixels across at the screen center.
    const earthPx = 2 * Math.tan(Math.asin(Math.min(1, 1 / d))) * (H / 2) / Math.tan(fov / 2);
    return { pos: [p.x, p.y, p.z], dist: d, dir: [p.x / d, p.y / d, p.z / d], near: st.camera.near, far: st.camera.far, W, H, earthPx, earthShare: earthPx / Math.min(W, H) };
  });
}

async function waitSkip(page, ms = 120000) {
  await page.locator('[data-testid="skip-opening"]').waitFor({ state: 'attached', timeout: ms });
}

async function launch() { return chromium.launch({ executablePath: EXE, args: ARGS }); }

const scenarios = {
  // Screenshots: opening frame, mid pull-back, Today stop, per fixture and view.
  async shots(browser) {
    for (const fixture of ['far', 'close']) {
      for (const view of ['desktop', 'phone']) {
        const { ctx, page, errors } = await open(browser, view, fixture);
        await waitSkip(page);
        await page.evaluate(() => window.__freeze());
        const c0 = await cam(page);
        await page.screenshot({ path: `${OUT}/${view}-${fixture}-1-opening.png` });
        await page.evaluate(() => window.__thaw());
        log(view, fixture, 'opening', JSON.stringify({ dist: c0.dist, earthPx: Math.round(c0.earthPx), earthShare: +c0.earthShare.toFixed(3), caption: await caption(page) }));
        // mid: wait until the Moon caption shows
        await page.waitForFunction(() => /^The Moon/.test(document.querySelector('[data-testid="track-caption"]')?.innerText || ''), null, { timeout: 30000, polling: 16 }).catch(() => log('no Moon caption seen'));
        await page.evaluate(() => window.__freeze());
        await page.screenshot({ path: `${OUT}/${view}-${fixture}-2-moon-caption.png` });
        await page.evaluate(() => window.__thaw());
        log(view, fixture, 'moon', await caption(page), '|', await readoutText(page));
        // today: wait for Skip to go
        await page.locator('[data-testid="skip-opening"]').waitFor({ state: 'detached', timeout: 30000 }).catch(() => log('skip never went'));
        await page.waitForTimeout(1500);
        const c1 = await cam(page);
        await page.screenshot({ path: `${OUT}/${view}-${fixture}-3-today.png` });
        const marks = await page.evaluate(() => {
          const s = window.__scene.get(); const out = [];
          s.scene.traverse((o) => { if (o.name && o.name.startsWith('neo-marker-')) { const v = o.getWorldPosition(o.position.clone()).project(s.camera); out.push({ n: o.name, x: Math.round(((v.x + 1) / 2) * s.size.width), y: Math.round(((1 - v.y) / 2) * s.size.height) }); } });
          return out;
        });
        const pip = await page.locator('[data-testid="earth-pip-label"]').evaluate((el) => !el.classList.contains('hidden')).catch(() => null);
        log(view, fixture, 'today', JSON.stringify({ dist: Math.round(c1.dist), near: c1.near, far: c1.far, caption: await caption(page), readout: await readoutText(page), marks, pipLabelShown: pip }));
        log(view, fixture, 'errors', JSON.stringify(errors));
        await ctx.close();
      }
    }
  },

  // The pull-back's length, measured from Skip appearing to it going. No screenshots (they cost time).
  async duration(browser) {
    for (const fixture of ['far', 'close']) {
      for (const view of ['desktop', 'phone']) {
        const { ctx, page } = await open(browser, view, fixture);
        await page.waitForFunction(() => window.__rc && window.__rc.gone !== null, null, { timeout: 60000 });
        const t = await page.evaluate(() => window.__rc);
        log(view, fixture, 'pull-back seconds (Skip shown to gone):', ((t.gone - t.appear) / 1000).toFixed(2));
        await ctx.close();
      }
    }
  },

  // Each input stops the pull-back and then acts on its own meaning.
  async interrupt(browser) {
    for (const fixture of ['far']) {
      const cases = [
        ['skip button', 'desktop', async (page) => { await page.locator('[data-testid="skip-opening"]').click(); }],
        ['wheel', 'desktop', async (page) => { await page.mouse.move(400, 300); await page.mouse.wheel(0, 120); }],
        ['key (x)', 'desktop', async (page) => { await page.keyboard.press('x'); }],
        ['tap on the Scene', 'phone', async (page) => { await page.touchscreen.tap(195, 120); }],
        ['mouse press on the Scene', 'desktop', async (page) => { await page.mouse.click(200, 200); }],
      ];
      for (const [name, view, act] of cases) {
        const { ctx, page } = await open(browser, view, fixture);
        await waitSkip(page);
        await page.waitForTimeout(800);
        const before = await sliderValue(page);
        await act(page);
        await page.waitForTimeout(300);
        const after = await sliderValue(page);
        await page.waitForTimeout(1500);
        const later = await sliderValue(page);
        log('interrupt', name, view, JSON.stringify({ before, after, later, skipStillShown: await skipVisible(page), stoppedStill: after === later || name === 'skip button' }));
        await ctx.close();
      }
    }
  },

  // [ ] Space Esc.
  async keys(browser) {
    const { ctx, page } = await open(browser, 'desktop', 'far');
    await waitSkip(page);
    await page.locator('[data-testid="skip-opening"]').click(); // to Today
    await page.waitForTimeout(500);
    const v = async (label) => log('keys', label.padEnd(34), 'slider', await sliderValue(page), '|', (await readoutText(page)).split('·')[0].trim());
    await v('at Today (after Skip)');
    await page.keyboard.press(']'); await page.waitForTimeout(1500); await v('] at Today (nothing beyond)');
    await page.keyboard.press('['); await page.waitForTimeout(3000); await v('[ (previous stop)');
    await page.keyboard.press('['); await page.waitForTimeout(3000); await v('[ again');
    await page.keyboard.press('['); await page.waitForTimeout(3000); await v('[ again');
    await page.keyboard.press('['); await page.waitForTimeout(1500); await v('[ at Earth (nothing before)');
    await page.keyboard.press(']'); await page.waitForTimeout(3000); await v('] (next stop)');
    await page.keyboard.press('Escape'); await page.waitForTimeout(3500); await v('Esc from Moon (to Earth)');
    await page.keyboard.press('Escape'); await page.waitForTimeout(1500); await v('Esc at Earth (nothing)');
    await page.keyboard.press('Space'); await page.waitForTimeout(1200); const a = await sliderValue(page);
    await page.keyboard.press('Space'); await page.waitForTimeout(150); const b = await sliderValue(page);
    await page.waitForTimeout(1500); const c = await sliderValue(page);
    log('keys', 'Space plays then pauses', JSON.stringify({ playing: a > 0, pausedAt: b, stillAfter1500ms: c, held: b === c }));
    await page.keyboard.press('Space'); await page.waitForTimeout(7000); await v('Space again (resumes to Today)');
    // wheel, then a stop button
    await page.mouse.move(400, 300); await page.mouse.wheel(0, -300); await page.waitForTimeout(300); await v('wheel up 300 (in)');
    await page.locator('[data-testid="stop-moon"]').click(); await page.waitForTimeout(3500); await v('Moon stop button');
    await ctx.close();
  },

  // A resize mid-drag keeps the camera.
  async resize(browser) {
    const { ctx, page } = await open(browser, 'desktop', 'far');
    await waitSkip(page); await page.locator('[data-testid="skip-opening"]').click(); await page.waitForTimeout(800);
    const c0 = await cam(page);
    await page.mouse.move(640, 300); await page.mouse.down(); await page.mouse.move(760, 260, { steps: 8 });
    const c1 = await cam(page);
    await page.setViewportSize({ width: 900, height: 800 }); await page.waitForTimeout(800);
    await page.mouse.move(800, 250, { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(800);
    const c2 = await cam(page);
    await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(800);
    const c3 = await cam(page);
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    log('resize', JSON.stringify({ dist: [c0.dist, c1.dist, c2.dist, c3.dist].map(Math.round), orbitedAwayFromStart: +dot(c0.dir, c1.dir).toFixed(4), dirKeptAcrossResize: +dot(c2.dir, c3.dir).toFixed(4), sizes: [c2.W, c3.W] }));
    await ctx.close();
  },

  // Reduced motion.
  async reduced(browser) {
    for (const view of ['desktop', 'phone']) {
      const { ctx, page, errors } = await open(browser, view, 'far', { reducedMotion: 'reduce' });
      await page.waitForTimeout(3000);
      const t0 = await sliderValue(page); const c0 = await cam(page);
      await page.waitForTimeout(6000);
      const t1 = await sliderValue(page);
      log('reduced', view, 'opens', JSON.stringify({ slider: t0, laterSlider: t1, skipShown: await skipVisible(page), caption: await caption(page), dist: Math.round(c0.dist) }));
      await page.screenshot({ path: `${OUT}/${view}-far-reduced-today.png` });
      await page.locator('[data-testid="stop-earth"]').click(); await page.waitForTimeout(150);
      const cutA = await sliderValue(page);
      log('reduced', view, 'Earth stop button, 150 ms later (a cut):', cutA, '|', (await readoutText(page)).split('·')[0].trim());
      await page.keyboard.press('Space'); await page.waitForTimeout(2000);
      log('reduced', view, 'Space does not start travel:', await sliderValue(page));
      await page.keyboard.press(']'); await page.waitForTimeout(150);
      log('reduced', view, '] cuts to the next stop (150 ms):', await sliderValue(page));
      await page.mouse.move(200, 300); await page.mouse.wheel(0, 200); await page.waitForTimeout(200);
      log('reduced', view, 'wheel still moves the track:', await sliderValue(page));
      log('reduced', view, 'errors', JSON.stringify(errors));
      await ctx.close();
    }
  },

  // Reload in the same session opens on Today.
  async reload(browser) {
    const { ctx, page } = await open(browser, 'desktop', 'close');
    await waitSkip(page);
    await page.locator('[data-testid="skip-opening"]').click(); await page.waitForTimeout(500);
    await page.reload({ waitUntil: 'networkidle' }); await page.waitForTimeout(4000);
    log('reload', JSON.stringify({ skipShown: await skipVisible(page), slider: await sliderValue(page), readout: (await readoutText(page)).split('·')[0].trim() }));
    await page.screenshot({ path: `${OUT}/desktop-close-reload-today.png` });
    await ctx.close();
  },

  // The slider: accessible name, value text, keyboard.
  async slider(browser) {
    const { ctx, page } = await open(browser, 'desktop', 'far');
    await waitSkip(page); await page.locator('[data-testid="skip-opening"]').click(); await page.waitForTimeout(500);
    const slider = page.locator('[data-testid="track-slider"]');
    log('slider aria snapshot:\n' + await page.locator('[data-testid="track-readout"]').ariaSnapshot());
    const att = async () => ({ role: await slider.evaluate((e) => e.type), label: await slider.getAttribute('aria-label'), valuetext: await slider.getAttribute('aria-valuetext'), value: await slider.inputValue(), describedby: await slider.getAttribute('aria-describedby') });
    log('slider at Today', JSON.stringify(await att()));
    await slider.focus();
    await page.keyboard.press('ArrowLeft'); log('slider ArrowLeft', JSON.stringify(await att()));
    await page.keyboard.press('PageDown'); log('slider PageDown', JSON.stringify(await att()));
    await page.keyboard.press('Home'); log('slider Home', JSON.stringify(await att()));
    await page.keyboard.press('End'); log('slider End', JSON.stringify(await att()));
    await page.keyboard.press('Tab');
    log('focus after Tab:', await page.evaluate(() => document.activeElement?.getAttribute('data-testid') || document.activeElement?.tagName));
    await ctx.close();
  },

  // Frame rate at phone width, 5 s of rAF, at the Today stop and during the pull-back.
  async fps(browser) {
    for (const fixture of ['far', 'close']) {
      const { ctx, page } = await open(browser, 'phone', fixture);
      await waitSkip(page);
      const measure = () => page.evaluate(() => new Promise((res) => {
        const times = []; let last = performance.now(); const t0 = last;
        const tick = (now) => { times.push(now - last); last = now; if (now - t0 < 4000) requestAnimationFrame(tick); else { times.sort((a, b) => a - b); res({ frames: times.length, fps: +(times.length / ((now - t0) / 1000)).toFixed(1), p95: +times[Math.floor(times.length * 0.95)].toFixed(0) }); } };
        requestAnimationFrame(tick);
      }));
      const during = await measure();
      await page.locator('[data-testid="skip-opening"]').click().catch(() => {});
      await page.waitForTimeout(1500);
      const atToday = await measure();
      log('fps phone', fixture, 'during pull-back', JSON.stringify(during), '| at Today', JSON.stringify(atToday));
      await ctx.close();
    }
  },
};

const which = process.argv[2] || 'all';
const browser = await launch();
try {
  for (const [name, fn] of Object.entries(scenarios)) {
    if (which !== 'all' && which !== name) continue;
    log(`\n=== ${name} ===`);
    await fn(browser);
  }
} finally {
  await browser.close();
}
