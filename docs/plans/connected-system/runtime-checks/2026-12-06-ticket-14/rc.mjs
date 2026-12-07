// Runtime check for ticket 14 (names in the Scene). Headless Chromium on
// software GL. Run: node rc.mjs <scenario|all>
// Same pattern as ticket 13's rc.mjs: a frozen clock for the opening frame, the
// visitor's own inputs (Skip, keys, taps, the NEO picker) to move.
import { chromium } from 'playwright-core';
import fs from 'fs';
const EXE = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell';
const OUT = process.env.RC_OUT || process.env.HOME + '/rc-cs14/shots';
const BASE = process.env.RC_BASE || 'http://localhost:3114/';
fs.mkdirSync(OUT, { recursive: true });
const log = (...a) => console.log(...a);
const ARGS = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const VIEWS = {
  desktop: { viewport: { width: 1280, height: 800 } },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
};

const INIT = (opts) => {
  const real = performance.now.bind(performance);
  let skew = 0, frozenAt = opts && opts.startFrozen ? real() : null;
  performance.now = () => (frozenAt !== null ? frozenAt : real() - skew);
  window.__freeze = () => { if (frozenAt === null) frozenAt = real() - skew; };
  window.__thaw = () => { if (frozenAt !== null) { skew = real() - frozenAt; frozenAt = null; } };
};

async function open(browser, viewName, fixture, extra = {}) {
  const { startFrozen, ...ctxOpts } = extra;
  const ctx = await browser.newContext({ ...VIEWS[viewName], ...ctxOpts });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 200)));
  await page.addInitScript(INIT, { startFrozen: !!startFrozen });
  const url = fixture === 'real' ? BASE : `${BASE}?fixture=${fixture}`;
  await page.goto(url, { waitUntil: 'networkidle', timeout: 240000 }).catch((e) => log('goto', e.message));
  return { ctx, page, errors };
}

const caption = (page) => page.locator('[data-testid="track-caption"]').innerText().catch(() => '?');
const waitSkip = (page, ms = 120000) => page.locator('[data-testid="skip-opening"]').waitFor({ state: 'attached', timeout: ms });

// Every name label on screen, Earth's and the Moon's, the ruler's light-time
// lines, and whether any two overlap or leave the viewport.
async function labels(page) {
  return page.evaluate(() => {
    const W = window.innerWidth, H = window.innerHeight;
    const shown = (el) => el && !el.classList.contains('hidden') && el.offsetParent !== null && getComputedStyle(el).opacity !== '0';
    const box = (el) => { const r = el.getBoundingClientRect(); return { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }; };
    const neo = [...document.querySelectorAll('[data-testid^="neo-label-"]')];
    const items = [];
    for (const el of neo) if (shown(el)) items.push({ kind: 'neo', id: el.dataset.testid.slice(10), text: el.innerText.replace(/\s+/g, ' '), name: el.getAttribute('aria-label'), border: el.style.borderColor, ...box(el) });
    for (const el of document.querySelectorAll('[data-testid^="ruler-arrival-"]')) if (shown(el)) items.push({ kind: 'arrival', id: el.dataset.testid.slice(14), text: el.innerText.replace(/\s+/g, ' '), ...box(el) });
    // The ruler's ring captions (ticket 06): they must give way to every label here.
    for (const el of document.querySelectorAll('[data-testid^="ruler-ring-label-"]')) if (shown(el)) items.push({ kind: 'ring', text: el.innerText.replace(/\s+/g, ' '), ...box(el) });
    const earth = document.querySelector('[data-testid="earth-pip-label"]');
    if (shown(earth)) items.push({ kind: 'earth', text: earth.innerText, ...box(earth) });
    const moon = document.querySelector('[data-testid="moon-label"]');
    if (shown(moon)) items.push({ kind: 'moon', text: moon.innerText.replace(/\s+/g, ' '), ...box(moon) });
    const overlaps = [];
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
      const a = items[i], b = items[j];
      // A NEO's name and its own light-time line are one stack.
      if (a.id && a.id === b.id) continue;
      if (a.x0 < b.x1 - 0.5 && a.x1 > b.x0 + 0.5 && a.y0 < b.y1 - 0.5 && a.y1 > b.y0 + 0.5) overlaps.push(`${a.kind}:${a.text.slice(0, 24)} x ${b.kind}:${b.text.slice(0, 24)}`);
    }
    const outside = items.filter((r) => r.x0 < 0 || r.y0 < 0 || r.x1 > W || r.y1 > H).map((r) => r.kind + ':' + r.text.slice(0, 24));
    const nearby = items.filter((r) => r.kind === 'neo').reduce((s, r) => s + (Number((r.text.match(/\+(\d+) nearby/) || [])[1]) || 0), 0);
    return { total: neo.length, named: items.filter((r) => r.kind === 'neo').length, nearby, items, overlaps, outside };
  });
}

function summary(l) {
  return JSON.stringify({
    named: `${l.named}/${l.total}`,
    plusNearby: l.nearby,
    earth: l.items.find((r) => r.kind === 'earth')?.text ?? null,
    moon: l.items.find((r) => r.kind === 'moon')?.text ?? null,
    arrivals: l.items.filter((r) => r.kind === 'arrival').length,
    rings: l.items.filter((r) => r.kind === 'ring').map((r) => r.text),
    overlaps: l.overlaps,
    outside: l.outside,
  });
}

async function dist(page) {
  return page.evaluate(() => Math.round(window.__scene.get().camera.position.length()));
}

async function stepTo(page, wanted, key, max = 5) {
  for (let i = 0; i < max; i++) {
    if ((await caption(page)).includes(wanted)) return true;
    await page.keyboard.press(key);
    await page.waitForTimeout(2200);
  }
  return (await caption(page)).includes(wanted);
}

const scenarios = {
  async shots(browser) {
    for (const fixture of (process.env.RC_FIXTURES || 'far,close,real').split(',')) {
      for (const view of (process.env.RC_VIEWS || 'desktop,phone').split(',')) {
        const tag = `${view}-${fixture}`;
        const { ctx, page, errors } = await open(browser, view, fixture, { startFrozen: true });
        await waitSkip(page);
        await page.waitForTimeout(1500);
        await page.screenshot({ path: `${OUT}/${tag}-1-opening.png` });
        log(tag, 'opening', await dist(page), summary(await labels(page)));
        await page.evaluate(() => window.__thaw());
        await page.waitForTimeout(2600);
        await page.evaluate(() => window.__freeze());
        await page.waitForTimeout(300);
        await page.screenshot({ path: `${OUT}/${tag}-2-mid-pullback.png` });
        log(tag, 'mid', await dist(page), summary(await labels(page)));
        await page.evaluate(() => window.__thaw());
        await page.locator('[data-testid="skip-opening"]').waitFor({ state: 'detached', timeout: 30000 }).catch(() => log(tag, 'skip never went'));
        await page.waitForTimeout(1500);
        await page.screenshot({ path: `${OUT}/${tag}-3-today.png` });
        const today = await labels(page);
        log(tag, 'today', await dist(page), await caption(page), summary(today));
        log(tag, 'today labels', JSON.stringify(today.items.filter((r) => r.kind === 'neo').map((r) => ({ text: r.text, border: r.border }))));

        // A tap on a label (at Today) opens its panel; the panel then closes.
        const first = page.locator('[data-testid^="neo-label-"]:visible').first();
        if (await first.count()) {
          const id = (await first.getAttribute('data-testid')).slice(10);
          if (view === 'phone') await first.tap({ timeout: 5000 }).catch((e) => log(tag, 'tap failed', e.message.split('\n')[0]));
          else await first.click({ timeout: 5000 }).catch((e) => log(tag, 'click failed', e.message.split('\n')[0]));
          await page.waitForTimeout(800);
          const panel = await page.locator('[data-testid="neo-panel"]').isVisible().catch(() => false);
          const heading = panel ? await page.locator('[data-testid="neo-panel"] h2').first().innerText().catch(() => '?') : null;
          await page.screenshot({ path: `${OUT}/${tag}-4-label-tap.png` });
          log(tag, 'tap label', id, JSON.stringify({ panelOpen: panel, heading }));
          if (panel) {
            await page.locator('[data-testid="neo-panel-close"]').click();
            await page.waitForTimeout(500);
          }
        } else {
          log(tag, 'tap label: no visible label at Today');
        }

        // The Moon stop: step back toward Earth with "[".
        const atMoon = await stepTo(page, 'Moon', '[');
        await page.waitForTimeout(800);
        await page.screenshot({ path: `${OUT}/${tag}-5-moon-stop.png` });
        log(tag, 'moon stop', atMoon, await dist(page), await caption(page), summary(await labels(page)));

        // A NEO view (the picker): no Scene label there.
        const option = await page.locator('[data-testid="neo-picker"] option').nth(1).getAttribute('value').catch(() => null);
        if (option) {
          await page.selectOption('[data-testid="neo-picker"]', option);
          await page.waitForTimeout(3500);
          await page.screenshot({ path: `${OUT}/${tag}-6-neo-view.png` });
          log(tag, 'neo view', option, summary(await labels(page)));
        } else {
          log(tag, 'neo view: no picker option');
        }
        log(tag, 'errors', JSON.stringify(errors));
        await ctx.close();
      }
    }
  },

  // Reduced motion: opens on Today with the labels shown and nothing moving.
  async reduced(browser) {
    for (const fixture of (process.env.RC_FIXTURES || 'far,close').split(',')) {
      for (const view of (process.env.RC_VIEWS || 'desktop,phone').split(',')) {
        const tag = `${view}-${fixture}-reduced`;
        const { ctx, page, errors } = await open(browser, view, fixture, { reducedMotion: 'reduce' });
        await page.waitForTimeout(4000);
        const a = await labels(page);
        await page.waitForTimeout(2000);
        const b = await labels(page);
        const moved = a.items.filter((r, i) => b.items[i] && (Math.abs(r.x0 - b.items[i].x0) > 0.5 || Math.abs(r.y0 - b.items[i].y0) > 0.5)).length;
        await page.screenshot({ path: `${OUT}/${tag}-today.png` });
        log(tag, await caption(page), summary(b), 'labels moved in 2 s:', moved, 'errors', JSON.stringify(errors));
        await ctx.close();
      }
    }
  },

  // Tab order and accessible names, at Today on the close-pass day.
  async tab(browser) {
    const { ctx, page } = await open(browser, 'desktop', 'close', { reducedMotion: 'reduce' });
    await page.waitForTimeout(4000);
    await page.evaluate(() => document.body.focus());
    const seen = [];
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab');
      const d = await page.evaluate(() => {
        const el = document.activeElement;
        return el ? `${el.tagName.toLowerCase()}${el.dataset.testid ? '#' + el.dataset.testid : ''} "${(el.getAttribute('aria-label') || el.innerText || '').replace(/\s+/g, ' ').slice(0, 140)}"` : 'none';
      });
      seen.push(d);
    }
    log(seen.map((s, i) => `${i + 1}. ${s}`).join('\n'));
    // Enter on a focused label opens its panel.
    const label = page.locator('[data-testid^="neo-label-"]:visible').first();
    await label.focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(600);
    log('Enter on a label opens the panel:', await page.locator('[data-testid="neo-panel"]').isVisible().catch(() => false));
    await page.screenshot({ path: `${OUT}/desktop-close-enter-on-label.png` });
    await ctx.close();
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
