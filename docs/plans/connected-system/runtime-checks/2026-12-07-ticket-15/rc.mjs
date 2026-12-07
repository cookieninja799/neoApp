// Runtime check for ticket 15 (the opening and the camera path). Headless
// Chromium on software GL. Run: node rc.mjs <scenario|all>
// Ticket 13's pattern: it observes through a frozen clock and the dev handle
// (window.__scene), and moves the camera only with the visitor's own inputs
// (a mouse drag, a wheel turn).
import { chromium } from 'playwright-core';
import fs from 'fs';
const EXE = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell';
const OUT = process.env.RC_OUT || process.env.HOME + '/rc-cs15/shots';
const BASE = process.env.RC_BASE || 'http://localhost:3115/';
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
  let skew = 0, frozenAt = opts && opts.startFrozen ? real() : null;
  performance.now = () => (frozenAt !== null ? frozenAt : real() - skew);
  window.__freeze = () => { if (frozenAt === null) frozenAt = real() - skew; };
  window.__thaw = () => { if (frozenAt !== null) { skew = real() - frozenAt; frozenAt = null; } };
  // Move the held clock forward by `ms`: software GL is too slow to stop a running clock on time.
  window.__advance = (ms) => { if (frozenAt !== null) frozenAt += ms; };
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
  await page.addInitScript(INIT, { startFrozen: !!startFrozen });
  await page.goto(`${BASE}?fixture=${fixture}`, { waitUntil: 'networkidle', timeout: 240000 }).catch((e) => log('goto', e.message));
  return { ctx, page, errors };
}

const sliderValue = (page) => page.locator('[data-testid="track-slider"]').inputValue().then(Number);
const waitSkip = (page, ms = 120000) => page.locator('[data-testid="skip-opening"]').waitFor({ state: 'attached', timeout: ms });

// What the camera sees: distance from Earth, elevation above the Moon's orbital plane (degrees),
// Earth's silhouette over the shorter side, the ring's opacity, and whether every NEO is in frame.
async function look(page) {
  return page.evaluate(() => {
    const st = window.__scene.get();
    const cam = st.camera;
    cam.updateMatrixWorld();
    const p = cam.position;
    const d = p.length();
    const fov = (cam.fov * Math.PI) / 180;
    const H = st.size.height, W = st.size.width;
    const tanShort = Math.min(Math.tan(fov / 2), Math.tan(fov / 2) * (W / H));
    const silhouette = Math.tan(Math.asin(Math.min(1, 1 / d))) / tanShort;
    const ring = st.scene.getObjectByName('moon-orbit-ring');
    const group = st.scene.getObjectByName('neos-group');
    let inFrame = 0, total = 0, worst = 0;
    if (group) {
      for (const child of group.children) {
        const v = child.getWorldPosition(p.clone()).project(cam);
        total += 1;
        worst = Math.max(worst, Math.abs(v.x), Math.abs(v.y));
        if (Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1 && v.z < 1) inFrame += 1;
      }
    }
    return {
      dist: +d.toFixed(2),
      elevationDeg: +((Math.asin(p.y / d) * 180) / Math.PI).toFixed(1),
      azimuthDeg: +((Math.atan2(p.x, p.z) * 180) / Math.PI).toFixed(1),
      silhouette: +silhouette.toFixed(3),
      ringOpacity: ring ? +ring.material.opacity.toFixed(3) : null,
      ringVisible: ring ? ring.visible : null,
      neosInFrame: `${inFrame}/${total}`,
      worstNdc: +worst.toFixed(3),
    };
  });
}

// Step the held clock 40 ms at a time until the camera is at least `target` Earth radii out.
async function runTo(page, target) {
  for (let n = 0; n < 400; n++) {
    const d = await page.evaluate(() => window.__scene.get().camera.position.length());
    if (d >= target) break;
    await page.evaluate(() => window.__advance(40));
    await page.waitForTimeout(150); // a few frames at the new time
  }
  await page.waitForTimeout(600); // damping and the ring settle at the held clock
}

const scenarios = {
  // The opening, the pull-back at about 10, 24 and 40 Earth radii, and Today, on each day and size.
  async shots(browser) {
    for (const fixture of (process.env.RC_FIXTURES || 'far,close').split(',')) {
      for (const view of (process.env.RC_VIEWS || 'desktop,phone').split(',')) {
        const tag = `${view}-${fixture}`;
        const { ctx, page, errors } = await open(browser, view, fixture, { startFrozen: true });
        await waitSkip(page);
        await page.waitForTimeout(1500);
        log(tag, 'opening', JSON.stringify(await look(page)));
        await page.screenshot({ path: `${OUT}/${tag}-1-opening.png` });
        let i = 2;
        for (const target of [10, 24, 40]) {
          await runTo(page, target);
          log(tag, `pull-back ~${target}`, JSON.stringify(await look(page)));
          await page.screenshot({ path: `${OUT}/${tag}-${i}-at-${target}.png` });
          i += 1;
        }
        await page.evaluate(() => window.__thaw());
        await page.locator('[data-testid="skip-opening"]').waitFor({ state: 'detached', timeout: 60000 }).catch(() => log(tag, 'skip never went'));
        await page.waitForTimeout(2000);
        log(tag, 'today', JSON.stringify({ slider: await sliderValue(page), ...(await look(page)) }));
        await page.screenshot({ path: `${OUT}/${tag}-5-today.png` });
        log(tag, 'errors', JSON.stringify(errors));
        await ctx.close();
      }
    }
  },

  // A drag, then a scroll: the drag's elevation is kept on top of the track's.
  async drag(browser) {
    const runs = {};
    for (const withDrag of [false, true]) {
      const { ctx, page } = await open(browser, 'desktop', 'far');
      await waitSkip(page);
      await page.locator('[data-testid="skip-opening"]').waitFor({ state: 'detached', timeout: 120000 });
      await page.waitForTimeout(1500);
      const atToday = await look(page);
      let afterDrag = null;
      if (withDrag) {
        // Drag down the screen a little: the camera orbits up over Earth, short of the clamp.
        await page.mouse.move(640, 300);
        await page.mouse.down();
        for (let y = 300; y <= 340; y += 5) await page.mouse.move(640, y);
        await page.mouse.up();
        await page.waitForTimeout(6000); // damping settles on software GL
        const early = await look(page);
        await page.waitForTimeout(8000);
        afterDrag = await look(page);
        log('after the drag, 6 s then 14 s (deg):', early.elevationDeg, afterDrag.elevationDeg);
        await page.screenshot({ path: `${OUT}/desktop-far-drag-1-dragged.png` });
      }
      await page.mouse.move(640, 300);
      for (let k = 0; k < 4; k++) { await page.mouse.wheel(0, -240); await page.waitForTimeout(100); }
      await page.waitForTimeout(6000);
      const afterScroll = { slider: await sliderValue(page), ...(await look(page)) };
      if (withDrag) await page.screenshot({ path: `${OUT}/desktop-far-drag-2-scrolled-in.png` });
      runs[withDrag ? 'drag' : 'noDrag'] = { atToday, afterDrag, afterScroll };
      log(withDrag ? 'with drag' : 'without drag', JSON.stringify(runs[withDrag ? 'drag' : 'noDrag']));
      await ctx.close();
    }
    const d = runs.drag, n = runs.noDrag;
    log('drag offset at Today (deg):', (d.afterDrag.elevationDeg - d.atToday.elevationDeg).toFixed(1),
      '| after the scroll, dragged minus undragged (deg):', (d.afterScroll.elevationDeg - n.afterScroll.elevationDeg).toFixed(1),
      '| sliders', d.afterScroll.slider, n.afterScroll.slider);
  },

  // No drag: enter a NEO view from Today and from the Earth stop, press Back to Earth, and read the
  // camera's elevation against the track's (the Earth stop's is 0.16 rad, 9.2 degrees).
  async neoview(browser) {
    for (const from of ['today', 'earth']) {
      const { ctx, page } = await open(browser, 'desktop', 'far');
      await waitSkip(page);
      await page.locator('[data-testid="skip-opening"]').waitFor({ state: 'detached', timeout: 120000 });
      await page.waitForTimeout(1500);
      if (from === 'earth') {
        await page.getByRole('button', { name: 'Earth', exact: true }).click();
        await page.waitForTimeout(6000);
      }
      const before = { slider: await sliderValue(page), ...(await look(page)) };
      const picker = page.locator('[data-testid="neo-picker"]');
      const value = await picker.locator('option').nth(1).getAttribute('value');
      await picker.selectOption(value);
      await page.waitForTimeout(5000);
      const inView = await look(page);
      await page.locator('[data-testid="neo-view-back"]').click();
      await page.waitForTimeout(8000);
      const after = { slider: await sliderValue(page), ...(await look(page)) };
      await page.screenshot({ path: `${OUT}/desktop-far-neoview-from-${from}-back-to-earth.png` });
      log('neo view from', from, JSON.stringify({ before: [before.slider, before.elevationDeg], inView: inView.elevationDeg, after: [after.slider, after.dist, after.elevationDeg], trackElevationAtEarthStopDeg: 9.2 }));
      await ctx.close();
    }
  },

  // Pull-back seconds, Skip shown to gone (ticket 05's measure).
  async duration(browser) {
    for (const fixture of (process.env.RC_FIXTURES || 'far,close').split(',')) {
      for (const view of (process.env.RC_VIEWS || 'desktop,phone').split(',')) {
        const { ctx, page } = await open(browser, view, fixture);
        await page.waitForFunction(() => window.__rc && window.__rc.gone !== null, null, { timeout: 120000 });
        const t = await page.evaluate(() => window.__rc);
        log(view, fixture, 'pull-back seconds (Skip shown to gone):', ((t.gone - t.appear) / 1000).toFixed(2));
        await ctx.close();
      }
    }
  },

  // Reduced motion: opens on Today, still, at Today's elevation.
  async reduced(browser) {
    for (const view of (process.env.RC_VIEWS || 'desktop,phone').split(',')) {
      const { ctx, page } = await open(browser, view, 'far', { reducedMotion: 'reduce' });
      await page.waitForTimeout(3000);
      const a = { slider: await sliderValue(page), ...(await look(page)) };
      await page.waitForTimeout(3000);
      const b = { slider: await sliderValue(page), ...(await look(page)) };
      log('reduced', view, JSON.stringify({ first: a, threeSecondsLater: b, skipShown: (await page.locator('[data-testid="skip-opening"]').count()) > 0 }));
      await page.screenshot({ path: `${OUT}/${view}-far-reduced-today.png` });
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
