// Runtime check for ticket 16 (a compact readout, stops at the side, plain words).
// Headless Chromium on software GL. Run: node rc.mjs <scenario|all>
//   RC_BASE=http://localhost:3116/  RC_OUT=dir  (dev server; ?fixture=far|close)
import { chromium } from 'playwright-core';
import fs from 'fs';
const EXE = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell';
const OUT = process.env.RC_OUT || './shots';
const BASE = process.env.RC_BASE || 'http://localhost:3116/';
fs.mkdirSync(OUT, { recursive: true });
const log = (...a) => console.log(...a);
const ARGS = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const VIEWS = {
  desktop: { viewport: { width: 1280, height: 800 } },
  window: { viewport: { width: 1264, height: 779 } }, // the user's window, 2026-12-06 21:49
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
};

// Every HUD part this ticket places, by selector (the title card and the list button are outside the budget).
const PARTS = {
  title: '[data-title-card]', // overlaps only: its rows are outside the height budget
  readout: '[data-testid="track-readout"]',
  stops: '[data-testid="track-stops"]',
  legend: '[data-testid="scene-legend"]',
  distance: '[data-testid="distance-mode-control"]',
  ruler: '[data-testid="ruler-hud"]',
  picker: '[data-testid="neo-picker"]',
  neoCard: '[data-testid="neo-view-hud"]',
  panel: '[role="dialog"], [data-testid="neo-panel"]',
};

async function open(browser, viewName, query, extra = {}, waitUntil = 'networkidle') {
  const ctx = await browser.newContext({ ...VIEWS[viewName], ...extra });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 200)));
  await page.goto(`${BASE}${query}`, { waitUntil, timeout: 240000 }).catch((e) => log('goto', e.message));
  return { ctx, page, errors };
}
async function toToday(page) {
  try {
    await page.locator('[data-testid="skip-opening"]').waitFor({ state: 'attached', timeout: 20000 });
    await page.locator('[data-testid="skip-opening"]').click({ timeout: 3000 });
  } catch { /* already at Today */ }
  await page.waitForTimeout(1500);
}

// The boxes of the visible HUD parts, Earth's drawn disc, and the HUD's vertical extent.
const measure = (page, frac) => page.evaluate(({ PARTS, frac }) => {
  const W = innerWidth, H = innerHeight;
  const boxes = {};
  for (const [name, sel] of Object.entries(PARTS)) {
    for (const el of document.querySelectorAll(sel)) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) boxes[name] = [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)];
    }
  }
  // Overlaps between parts (a panel over anything counts too).
  const names = Object.keys(boxes);
  const overlaps = [];
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
    const a = boxes[names[i]], b = boxes[names[j]];
    // One part drawn inside another (the phone's stops row inside the readout) is one part.
    const inside = (p, q) => p[0] >= q[0] && p[1] >= q[1] && p[2] <= q[2] && p[3] <= q[3];
    const panelPair = names[i] === 'panel' || names[j] === 'panel';
    if (!panelPair && (inside(a, b) || inside(b, a))) continue;
    if (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) overlaps.push(`${names[i]}x${names[j]}`);
  }
  // The rule's disc: centered, a share of the shorter side (desktop) or of the width (phone).
  const ruleR = (frac * (W < H ? W : Math.min(W, H))) / 2;
  const hitsDisc = (cx, cy, r) => names.filter((n) => {
    const [l, t, rr, b] = boxes[n];
    const nx = Math.max(l, Math.min(cx, rr)), ny = Math.max(t, Math.min(cy, b));
    return Math.hypot(nx - cx, ny - cy) < r;
  });
  const out = { W, H, boxes, overlaps, ruleDisc: { r: Math.round(ruleR), hits: hitsDisc(W / 2, H / 2, ruleR) } };
  // Earth's actual disc, from the camera (silhouette radius of a sphere).
  const s = window.__scene?.get?.();
  const earth = s?.scene?.getObjectByName('earth');
  if (earth) {
    const cam = s.camera;
    cam.updateMatrixWorld(true); earth.updateMatrixWorld(true);
    const c = earth.getWorldPosition(new (cam.position.constructor)());
    const scale = earth.getWorldScale(new (cam.position.constructor)()).x;
    earth.geometry.computeBoundingSphere?.();
    const R = (earth.geometry.boundingSphere?.radius ?? 1) * scale;
    const d = c.distanceTo(cam.position);
    const p = c.clone().project(cam);
    const cx = ((p.x + 1) / 2) * W, cy = ((1 - p.y) / 2) * H;
    const half = Math.tan((cam.fov * Math.PI) / 360);
    const r = (Math.tan(Math.asin(Math.min(R / d, 0.9999))) / half) * (H / 2);
    out.earthDisc = { cx: Math.round(cx), cy: Math.round(cy), r: Math.round(r), shareOfHeight: +((2 * r) / H).toFixed(2), shareOfWidth: +((2 * r) / W).toFixed(2), hits: hitsDisc(cx, cy, r) };
  }
  // The HUD's height: the union of the parts' rows (title card and list button excluded; the
  // picker counts only below the title card's bottom, which is outside the budget).
  const titleBottom = Math.round(document.querySelector('[data-title-card]')?.getBoundingClientRect().bottom ?? 0);
  out.titleBottom = titleBottom;
  const rows = Object.entries(boxes).filter(([n]) => n !== 'panel').map(([, b]) => [Math.max(b[1], titleBottom), b[3]]).filter(([t, b]) => b > t).sort((a, b) => a[0] - b[0]);
  let total = 0, cur = null;
  for (const [t, b] of rows) {
    if (!cur || t > cur[1]) { if (cur) total += cur[1] - cur[0]; cur = [t, b]; } else cur[1] = Math.max(cur[1], b);
  }
  if (cur) total += cur[1] - cur[0];
  out.hudHeight = total;
  out.readoutText = document.querySelector('[data-testid="track-readout"]')?.innerText.replace(/\n+/g, ' | ');
  return out;
}, { PARTS, frac });

async function launch() { return chromium.launch({ executablePath: EXE, args: ARGS }); }
const FRAC = { desktop: 0.85, window: 0.85, phone: 0.81 };

const scenarios = {
  // The opening frame (pull-back just started) and the Today stop, both fixture days, three sizes.
  async layout(browser) {
    for (const fixture of ['far', 'close']) {
      for (const vw of ['desktop', 'window', 'phone']) {
        const { ctx, page, errors } = await open(browser, vw, `?fixture=${fixture}`);
        await toToday(page);
        await page.screenshot({ path: `${OUT}/${vw}-${fixture}-today.png` });
        log(vw, fixture, 'TODAY', JSON.stringify(await measure(page, FRAC[vw])));
        // The opening frame: the pull-back starts at the Earth stop (ticket 13). Headless loads
        // too slowly to catch the first frame every time, so the Earth stop is gone back to.
        await page.locator('[data-testid="stop-earth"]').click();
        await page.waitForTimeout(4500);
        await page.screenshot({ path: `${OUT}/${vw}-${fixture}-opening.png` });
        log(vw, fixture, 'OPENING (Earth stop)', JSON.stringify(await measure(page, FRAC[vw])));
        log(vw, fixture, 'errors', JSON.stringify(errors));
        await ctx.close();
      }
    }
  },

  // Fix round 1, item 5: the longest stretch label, on the track between the Moon's orbit and
  // Today on the far day, wraps instead of being cut off. Reached from the Moon's orbit stop with
  // the wheel (the phone has no slider).
  async longStretch(browser) {
    for (const vw of ['desktop', 'phone']) {
      const { ctx, page } = await open(browser, vw, '?fixture=far');
      await toToday(page);
      await page.locator('[data-testid="stop-moon"]').click();
      await page.waitForTimeout(3500);
      const label = () =>
        page.evaluate(() => document.querySelector('[data-testid="readout-stretch"]')?.innerText);
      await page.mouse.move(VIEWS[vw].viewport.width / 2, VIEWS[vw].viewport.height / 2);
      for (let i = 0; i < 12 && !(await label())?.startsWith('Between'); i++) {
        await page.mouse.wheel(0, 120);
        await page.waitForTimeout(400);
      }
      await page.waitForTimeout(800);
      const cut = await page.evaluate(() => {
        const p = document.querySelector('[data-testid="readout-stretch"]');
        return { text: p?.innerText, scrollWidth: p?.scrollWidth, clientWidth: p?.clientWidth, height: p?.getBoundingClientRect().height };
      });
      await page.screenshot({ path: `${OUT}/${vw}-far-moon-today-stretch.png` });
      log(vw, 'LONG STRETCH', JSON.stringify(cut), JSON.stringify(await measure(page, FRAC[vw])));
      await ctx.close();
    }
  },

  // The user's stop at the user's window: the empty stretch between Earth and the Moon's orbit.
  async stretch(browser) {
    // Desktop sizes only: the phone has no slider (dropped), and its stops cover this already.
    for (const vw of ['window', 'desktop']) {
      const { ctx, page } = await open(browser, vw, '?fixture=far');
      await toToday(page);
      await page.locator('[data-testid="stop-earth"]').click();
      await page.waitForTimeout(3500);
      // Halfway (in track position) between the Earth and Moon's orbit stops.
      await page.evaluate(() => {
        const s = document.querySelector('[data-testid="track-slider"]');
        const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        set.call(s, String(Math.round((Number(s.value) + 330) / 2)));
        s.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await page.waitForTimeout(1200);
      await page.screenshot({ path: `${OUT}/${vw}-far-earth-moon-stretch.png` });
      log(vw, 'STRETCH', JSON.stringify(await measure(page, FRAC[vw])));
      await ctx.close();
    }
  },

  // A NEO's panel open at Today (a label click; the fixture NEOs are not the day's NEOs, so
  // "Closest today" is pressed on the live day instead, below).
  async panel(browser) {
    for (const vw of ['desktop', 'phone']) {
      const { ctx, page } = await open(browser, vw, '?fixture=close');
      await toToday(page);
      const label = page.locator('[data-testid^="neo-label-"]').first();
      await label.click({ timeout: 5000, force: true }).catch((e) => log('label click', e.message));
      await page.waitForTimeout(1200);
      await page.screenshot({ path: `${OUT}/${vw}-close-today-panel.png` });
      log(vw, 'PANEL', JSON.stringify(await measure(page, FRAC[vw])));
      await ctx.close();
    }
  },

  // The live day: "Closest today" opens that NEO's panel.
  async closest(browser) {
    for (const vw of ['desktop', 'phone']) {
      const { ctx, page, errors } = await open(browser, vw, '');
      await page.waitForTimeout(1500);
      const text = await page.locator('[data-testid="closest-today"]').innerText().catch(() => null);
      log(vw, 'closest-today text at the opening:', JSON.stringify(text));
      await page.screenshot({ path: `${OUT}/${vw}-live-opening.png` });
      await toToday(page);
      await page.locator('[data-testid="closest-today"]').click();
      await page.waitForTimeout(1200);
      const heading = await page.evaluate(() => [...document.querySelectorAll('h2, h3')].map((h) => h.innerText).filter(Boolean).slice(0, 6));
      log(vw, 'after Closest today, headings:', JSON.stringify(heading));
      await page.screenshot({ path: `${OUT}/${vw}-live-closest-panel.png` });
      log(vw, 'LIVE PANEL', JSON.stringify(await measure(page, FRAC[vw])));
      log(vw, 'errors', JSON.stringify(errors));
      await ctx.close();
    }
  },

  // The phone's two folds: More (the light line) and Key (the legend), on a true-proportion stop.
  async folds(browser) {
    const { ctx, page } = await open(browser, 'phone', '?fixture=far');
    await toToday(page);
    const state = () => page.evaluate(() => ({
      more: document.querySelector('[data-testid="readout-more"]')?.getAttribute('aria-expanded'),
      light: document.querySelector('[data-testid="readout-light"]')?.innerText ?? null,
      rulerVisible: (document.querySelector('[data-testid="ruler-hud"]')?.getBoundingClientRect().height ?? 0) > 0,
      distanceVisible: (document.querySelector('[data-testid="distance-mode-control"]')?.getBoundingClientRect().height ?? 0) > 0,
      key: document.querySelector('[data-testid="legend-key"]')?.getAttribute('aria-expanded'),
      legendRest: !!document.querySelector('[data-testid="legend-rest"]'),
    }));
    log('phone folded (compressed default)', JSON.stringify(await state()));
    await page.screenshot({ path: `${OUT}/phone-far-today-folded.png` });
    // More opens the fold: the ruler and the distance control; True brings the light line back.
    await page.locator('[data-testid="readout-more"]').click();
    await page.waitForTimeout(400);
    log('phone More open', JSON.stringify(await state()));
    await page.getByText('True', { exact: true }).click();
    await page.waitForTimeout(1500);
    log('phone More open, True', JSON.stringify(await state()), 'HUD', JSON.stringify(await measure(page, 0.81)));
    await page.screenshot({ path: `${OUT}/phone-far-today-more-open.png` });
    await page.locator('[data-testid="readout-more"]').click();
    await page.waitForTimeout(400);
    log('phone More closed, True', JSON.stringify(await state()), 'HUD', JSON.stringify(await measure(page, 0.81)));
    await page.screenshot({ path: `${OUT}/phone-far-today-true-folded.png` });
    await page.locator('[data-testid="legend-key"]').click();
    await page.waitForTimeout(400);
    log('phone Key open', JSON.stringify(await state()), 'HUD', JSON.stringify(await measure(page, 0.81)));
    await page.screenshot({ path: `${OUT}/phone-far-today-key-open.png` });
    await page.locator('[data-testid="legend-key"]').click();
    await page.waitForTimeout(300);
    log('phone Key closed again', JSON.stringify(await state()));
    await ctx.close();
  },

  // Tab order at Today (desktop and phone), and Skip by keyboard during the pull-back.
  async keys(browser) {
    for (const vw of ['desktop', 'phone']) {
      // Start as early as the page allows, so the pull-back is still running.
      const { ctx, page } = await open(browser, vw, '?fixture=close', {}, 'commit');
      const seenSkip = await page.locator('[data-testid="skip-opening"]').waitFor({ state: 'attached', timeout: 120000 }).then(() => true, () => false);
      // Skip by keyboard: focus it straight away (Tab order is checked below), then Enter.
      const label = () => page.evaluate(() => document.querySelector('[data-testid="readout-stretch"]')?.innerText);
      let pressed = false, before = null;
      if (seenSkip) {
        before = await label();
        pressed = await page.locator('[data-testid="skip-opening"]').focus({ timeout: 2000 }).then(() => true, () => false);
        if (pressed) await page.keyboard.press('Enter');
      }
      await page.waitForTimeout(800);
      const after = { stretch: await label(), skip: await page.locator('[data-testid="skip-opening"]').count() };
      log(vw, 'Skip seen during the pull-back:', seenSkip, '| focused and Enter:', pressed, '| stretch before', JSON.stringify(before), 'after', JSON.stringify(after));
      await page.locator('body').click({ position: { x: 5, y: 400 } }).catch(() => {});
      const seen = [];
      for (let i = 0; i < 30; i++) {
        await page.keyboard.press('Tab');
        seen.push(await page.evaluate(() => {
          const a = document.activeElement;
          if (!a) return null;
          const id = a.getAttribute('data-testid');
          const extra = a.getAttribute('aria-valuetext') || a.getAttribute('aria-label');
          return (id || a.tagName + ':' + (a.textContent || '').slice(0, 24)) + (extra ? ` [${extra.slice(0, 60)}]` : '');
        }));
      }
      log(vw, 'tab order', JSON.stringify(seen));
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
