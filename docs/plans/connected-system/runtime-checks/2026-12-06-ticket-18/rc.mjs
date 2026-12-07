// Runtime check for ticket 18 (the rock clear of the card; the control shows what is drawn).
// Headless Chromium on software GL. Run: node rc.mjs <scenario|all>
//   RC_BASE=http://localhost:3118/  RC_OUT=dir  (dev server with ?fixture=far|close)
import { chromium } from 'playwright-core';
import fs from 'fs';
const EXE = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell';
const OUT = process.env.RC_OUT || './shots';
const BASE = process.env.RC_BASE || 'http://localhost:3118/';
fs.mkdirSync(OUT, { recursive: true });
const log = (...a) => console.log(...a);
const ARGS = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const VIEWS = {
  desktop: { viewport: { width: 1280, height: 800 } },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
};
const FIRST = { far: 'fx-far-1', close: 'fx-close-1' };
const SECOND = { far: 'fx-far-2', close: 'fx-close-2' };

async function open(browser, viewName, fixture, extra = {}) {
  const ctx = await browser.newContext({ ...VIEWS[viewName], ...extra });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 200)));
  await page.goto(`${BASE}?fixture=${fixture}`, { waitUntil: 'networkidle', timeout: 240000 }).catch((e) => log('goto', e.message));
  return { ctx, page, errors };
}
async function toToday(page) {
  // The opening pull-back may already be over (then there is no Skip button).
  try {
    await page.locator('[data-testid="skip-opening"]').waitFor({ state: 'attached', timeout: 20000 });
    await page.locator('[data-testid="skip-opening"]').click({ timeout: 3000 });
  } catch { /* already at Today */ }
  await page.waitForTimeout(800);
}
const pickNeo = (page, id) => page.selectOption('[data-testid="neo-picker"]', id);

// The rock's lowest projected row (CSS px, from the top of the page) and the card's top edge.
async function measure(page, neoId) {
  return page.evaluate((id) => {
    const s = window.__scene.get();
    const cam = s.camera;
    const body = s.scene.getObjectByName('neo-body-' + id);
    const out = { W: s.size.width, H: s.size.height };
    if (body) {
      const pos = body.geometry.attributes.position;
      const v = new (cam.position.constructor)();
      let minY = 1e9, maxY = -1e9, minX = 1e9, maxX = -1e9;
      body.updateMatrixWorld(true);
      cam.updateMatrixWorld(true);
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(body.matrixWorld);
        v.project(cam);
        minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y);
        minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x);
      }
      out.rockTopRow = Math.round(((1 - maxY) / 2) * s.size.height);
      out.rockLowestRow = Math.round(((1 - minY) / 2) * s.size.height);
      out.rockDiameterShare = +((s.size.width >= s.size.height ? maxY - minY : maxX - minX) / 2).toFixed(3);
    }
    const hud = document.querySelector('[data-testid="neo-view-hud"]');
    if (hud) {
      const r = hud.getBoundingClientRect();
      out.cardTopRow = Math.round(r.top);
      out.cardHeight = Math.round(r.height);
      out.cardContentHeight = hud.scrollHeight;
      out.cardScrolls =hud.scrollHeight > hud.clientHeight + 1;
      const wrapped = [...hud.querySelectorAll('[data-testid="neo-view-pill"] > span')].map((s) => Math.round(s.getBoundingClientRect().height));
      out.pillSpanHeights = wrapped;
      out.drawnTagsVisible = [...hud.querySelectorAll('span')].filter((s) => s.textContent === 'drawn' && s.getBoundingClientRect().height > 0).length;
      out.toggleExpanded = hud.querySelector('[data-testid="neo-view-toggle"]')?.getAttribute('aria-expanded');
    }
    return out;
  }, neoId);
}

const markerState = (page) => page.evaluate(() => {
  const el = document.querySelector('[data-testid="earth-edge-marker"]');
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { shown: !el.classList.contains('hidden'), rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] };
});

// What the control, the legend and the readout say right now.
const controlState = (page) => page.evaluate(() => {
  const radio = (k) => document.querySelector(`[data-testid="distance-mode-${k}"]`);
  const t = radio('true'), c = radio('compressed');
  const legend = document.querySelector('[data-testid="scene-legend"] p')?.innerText ?? null;
  const readout = document.querySelector('[data-testid="track-readout-distance"]')?.innerText ?? null;
  const note = document.querySelector('[data-testid="distance-mode-note"]')?.innerText ?? null;
  return {
    trueChecked: t?.checked, compressedChecked: c?.checked, compressedDisabled: c?.disabled, note,
    legend, readout,
  };
});

async function launch() { return chromium.launch({ executablePath: EXE, args: ARGS }); }

const scenarios = {
  // The nearest NEO's view of each fixture day, at both sizes; a Next NEO step; numbers and shots.
  async views(browser) {
    for (const fixture of ['far', 'close']) {
      for (const vw of ['desktop', 'phone']) {
        const { ctx, page, errors } = await open(browser, vw, fixture);
        await toToday(page);
        await pickNeo(page, FIRST[fixture]);
        await page.waitForTimeout(4500);
        await page.screenshot({ path: `${OUT}/${vw}-${fixture}-neo-view.png` });
        log(vw, fixture, FIRST[fixture], JSON.stringify(await measure(page, FIRST[fixture])), 'marker', JSON.stringify(await markerState(page)));
        log(vw, fixture, 'control', JSON.stringify(await controlState(page)));
        await page.locator('[data-testid="neo-view-toggle"]').click();
        await page.waitForTimeout(500);
        await page.screenshot({ path: `${OUT}/${vw}-${fixture}-neo-view-open.png` });
        log(vw, fixture, 'OPEN', JSON.stringify(await measure(page, FIRST[fixture])));
        await page.locator('[data-testid="neo-view-toggle"]').click();
        await page.waitForTimeout(300);
        await page.locator('[data-testid="neo-view-next"]').click();
        await page.waitForTimeout(4500);
        await page.screenshot({ path: `${OUT}/${vw}-${fixture}-neo-view-next.png` });
        log(vw, fixture, SECOND[fixture], JSON.stringify(await measure(page, SECOND[fixture])));
        log(vw, fixture, 'errors', JSON.stringify(errors));
        await ctx.close();
      }
    }
  },

  // Reduced motion, once per size on the close-pass day.
  async reduced(browser) {
    for (const vw of ['desktop', 'phone']) {
      const { ctx, page, errors } = await open(browser, vw, 'close', { reducedMotion: 'reduce' });
      await page.waitForTimeout(4000);
      await pickNeo(page, FIRST.close);
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${OUT}/${vw}-close-reduced-neo-view.png` });
      log('reduced', vw, JSON.stringify(await measure(page, FIRST.close)), 'errors', JSON.stringify(errors));
      await ctx.close();
    }
  },

  // The control at the Earth stop, Today, a NEO view and back; phone (compressed default) and desktop.
  async control(browser) {
    for (const vw of ['phone', 'desktop']) {
      const { ctx, page, errors } = await open(browser, vw, 'far');
      await page.waitForTimeout(300);
      log(vw, 'opening', JSON.stringify(await controlState(page)));
      await page.screenshot({ path: `${OUT}/${vw}-control-1-opening.png` });
      await toToday(page);
      await page.waitForTimeout(1500);
      log(vw, 'today', JSON.stringify(await controlState(page)));
      await page.screenshot({ path: `${OUT}/${vw}-control-2-today.png` });
      if (vw === 'desktop') {
        // The option lights when the picture is drawn that way (about half the 0.9 s switch), so no
        // `.check()` (it expects the state to change at once).
        await page.getByText('Compressed', { exact: true }).click();
        await page.waitForTimeout(1500);
        log(vw, 'compressed chosen at Today', JSON.stringify(await controlState(page)));
        await page.screenshot({ path: `${OUT}/${vw}-control-3-today-compressed.png` });
      }
      await pickNeo(page, FIRST.far);
      await page.waitForTimeout(1000);
      log(vw, 'neo view, 1 s in', JSON.stringify(await controlState(page)));
      await page.screenshot({ path: `${OUT}/${vw}-control-4-neo-midway.png` });
      await page.waitForTimeout(4000);
      log(vw, 'neo view', JSON.stringify(await controlState(page)));
      await page.screenshot({ path: `${OUT}/${vw}-control-5-neo-view.png` });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(5000);
      log(vw, 'back at Today', JSON.stringify(await controlState(page)));
      await page.screenshot({ path: `${OUT}/${vw}-control-6-back-today.png` });
      log(vw, 'errors', JSON.stringify(errors));
      await ctx.close();
    }
  },

  // Tab reaches each card control.
  async tab(browser) {
    const { ctx, page } = await open(browser, 'desktop', 'close');
    await toToday(page);
    await pickNeo(page, FIRST.close);
    await page.waitForTimeout(4500);
    await page.locator('body').click({ position: { x: 5, y: 5 } }).catch(() => {});
    const seen = [];
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press('Tab');
      const t = await page.evaluate(() => {
        const a = document.activeElement;
        return a ? (a.getAttribute('data-testid') || a.tagName + ':' + (a.textContent || '').slice(0, 30)) : null;
      });
      seen.push(t);
    }
    log('tab order', JSON.stringify(seen));
    // Enter and Space on the toggle, and what closed text is reachable.
    const toggle = page.locator('[data-testid="neo-view-toggle"]');
    const expanded = () => toggle.getAttribute('aria-expanded');
    await toggle.focus();
    log('toggle closed:', await expanded(), '| earth sentence in DOM:', await page.locator('[data-testid="neo-view-earth-direction"]').count());
    await page.keyboard.press('Enter');
    log('after Enter:', await expanded(), '| earth sentence in DOM:', await page.locator('[data-testid="neo-view-earth-direction"]').count());
    await page.keyboard.press('Enter');
    log('after Enter again:', await expanded());
    await page.keyboard.press('Space');
    log('after Space:', await expanded());
    await page.keyboard.press('Space');
    log('after Space again:', await expanded());
    await ctx.close();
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
