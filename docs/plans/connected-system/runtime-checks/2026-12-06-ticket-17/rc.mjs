// Runtime check for ticket 17 (rocks, sunlight, and the light pulse).
// Run: RC_BASE=http://localhost:3117/ RC_OUT=shots node rc.mjs [neo|ruler|reduced|all]
import { createRequire } from 'module';
import fs from 'fs';

const require = createRequire(import.meta.url);
let playwright;
try {
  playwright = require('playwright-core');
} catch {
  playwright = require(process.env.HOME + '/rc-cs07/node_modules/playwright-core');
}
const { chromium } = playwright;

const EXE =
  process.env.HOME +
  '/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell';
const OUT = process.env.RC_OUT || 'docs/plans/connected-system/runtime-checks/2026-12-06-ticket-17/shots';
const BASE = process.env.RC_BASE || 'http://localhost:3117/';
fs.mkdirSync(OUT, { recursive: true });

const log = (...a) => console.log(...a);
const ARGS = [
  '--no-sandbox',
  '--use-gl=angle',
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
];
const VIEWS = {
  desktop: { viewport: { width: 1280, height: 800 } },
  phone: {
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  },
};
const FIRST = { far: 'fx-far-1', close: 'fx-close-1' };
const HAZ = { far: 'fx-far-2', close: 'fx-close-3' };

async function open(browser, viewName, fixture, extra = {}) {
  const ctx = await browser.newContext({ ...VIEWS[viewName], ...extra });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200));
  });
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 200)));
  await page
    .goto(`${BASE}?fixture=${fixture}`, { waitUntil: 'domcontentloaded', timeout: 120000 })
    .catch((e) => log('goto', e.message));
  await page.waitForFunction(() => Boolean(window.__scene?.get()), { timeout: 90000 }).catch(() => {});
  return { ctx, page, errors };
}

async function toToday(page) {
  const skip = page.locator('[data-testid="skip-opening"]');
  await skip.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
  if ((await skip.count()) > 0) {
    await skip.click({ timeout: 3000 }).catch(() => {});
  }
  await page.waitForTimeout(800);
}

async function readLights(page) {
  return page.evaluate(() => {
    const s = window.__scene?.get();
    if (!s) return null;
    const out = {};
    s.scene.traverse((obj) => {
      if (obj.isLight) {
        const key = obj.name || obj.type;
        out[key] = {
          type: obj.type,
          intensity: Number(obj.intensity.toFixed(3)),
          pos: obj.position ? obj.position.toArray().map((n) => Number(n.toFixed(1))) : null,
        };
      }
    });
    return out;
  });
}

async function ensureTrueDistances(page) {
  const trueInput = page.locator('[data-testid="distance-mode-true"]');
  if ((await trueInput.count()) > 0) {
    const checked = await trueInput.isChecked();
    if (!checked) {
      await page.locator('label', { hasText: /^True$/ }).click();
      await page.waitForTimeout(1400);
    }
  }
}

const scenarios = {
  async neo(browser) {
    // Capture Earth opening frame on desktop once for lit-side reference.
    {
      const { ctx, page } = await open(browser, 'desktop', 'close');
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${OUT}/desktop-earth-lit-ref.png` });
      log('earth-ref lights:', JSON.stringify(await readLights(page)));
      await ctx.close();
    }

    for (const fixture of ['far', 'close']) {
      for (const vw of ['desktop', 'phone']) {
        const { ctx, page, errors } = await open(browser, vw, fixture);
        await toToday(page);

        // Nearest NEO
        await page.selectOption('[data-testid="neo-picker"]', FIRST[fixture]);
        await page.waitForTimeout(3800);
        await page.screenshot({ path: `${OUT}/${vw}-${fixture}-nearest.png` });
        log(vw, fixture, 'nearest lights:', JSON.stringify(await readLights(page)));

        // Potentially hazardous NEO
        await page.keyboard.press('Escape');
        await page.waitForTimeout(2500);
        await page.selectOption('[data-testid="neo-picker"]', HAZ[fixture]);
        await page.waitForTimeout(3800);
        await page.screenshot({ path: `${OUT}/${vw}-${fixture}-hazardous.png` });
        log(vw, fixture, 'hazardous errors:', JSON.stringify(errors));
        await ctx.close();
      }
    }
  },

  async ruler(browser) {
    for (const fixture of ['far', 'close']) {
      for (const vw of ['desktop', 'phone']) {
        const { ctx, page, errors } = await open(browser, vw, fixture);
        await toToday(page);
        await ensureTrueDistances(page);

        // Select 20x rate if available
        const rate20 = page.locator('[data-testid="ruler-rate-20"]');
        if ((await rate20.count()) > 0) {
          await rate20.click();
          await page.waitForTimeout(200);
        }

        // Mid-travel frame: jump to Moon stop, run at 20x, pause with pulse engaged
        const moonStop = page.getByRole('button', { name: 'Moon', exact: true });
        if ((await moonStop.count()) > 0) {
          await moonStop.click({ force: true });
          await page.waitForTimeout(1600);
        }
        await page.locator('[data-testid="ruler-play"]').click();
        await page.waitForTimeout(fixture === 'close' ? 220 : 1100);
        await page.locator('[data-testid="ruler-play"]').click(); // pause with pulse still engaged
        await page.waitForTimeout(200);
        await page.screenshot({ path: `${OUT}/${vw}-${fixture}-ruler-mid.png` });
        const midInfo = await page.evaluate(() => {
          const s = window.__scene?.get();
          const p = s?.scene.getObjectByName('ruler-pulse');
          const r = document.querySelector('[data-testid="track-readout-distance"]')?.textContent?.trim();
          return { pulse: p ? { visible: p.visible, scale: Number(p.scale.x.toFixed(1)) } : null, readout: r };
        });
        log(vw, fixture, 'ruler-mid:', JSON.stringify(midInfo));

        // Real Today stop frame: click the real Today stop button (via DOM click on phone where
        // the legend footer overlaps the stop row), nudge slider back slightly so Play doesn't
        // reset to Earth, run at 20x right at Today's distance, then pause with pulse engaged
        await page.evaluate(() => {
          const btn = document.querySelector('[data-testid="stop-today"]');
          if (btn instanceof HTMLElement) btn.click();
        });
        await page.waitForTimeout(2200);
        const slider = page.locator('[data-testid="track-slider"]');
        await slider.focus();
        const stepsBack = fixture === 'close' ? 40 : 15;
        for (let k = 0; k < stepsBack; k++) {
          await page.keyboard.press('ArrowLeft');
        }
        await page.waitForTimeout(300);
        await page.locator('[data-testid="ruler-play"]').click();
        await page.waitForTimeout(fixture === 'close' ? 100 : 350);
        await page.locator('[data-testid="ruler-play"]').click(); // pause with pulse still engaged
        await page.waitForTimeout(200);
        await page.screenshot({ path: `${OUT}/${vw}-${fixture}-ruler-today.png` });
        const todayInfo = await page.evaluate(() => {
          const s = window.__scene?.get();
          const p = s?.scene.getObjectByName('ruler-pulse');
          const r = document.querySelector('[data-testid="track-readout-distance"]')?.textContent?.trim();
          return { pulse: p ? { visible: p.visible, scale: Number(p.scale.x.toFixed(1)) } : null, readout: r };
        });
        log(vw, fixture, 'ruler-today:', JSON.stringify(todayInfo), 'errors:', JSON.stringify(errors));
        await ctx.close();
      }
    }
  },

  async reduced(browser) {
    const { ctx, page, errors } = await open(browser, 'desktop', 'close', {
      reducedMotion: 'reduce',
    });
    await page.waitForTimeout(2500);
    const pulsePresent = await page.evaluate(
      () => window.__scene?.get().scene.getObjectByName('ruler-pulse') != null,
    );
    const lightsBefore = await readLights(page);
    await page.selectOption('[data-testid="neo-picker"]', FIRST.close);
    await page.waitForTimeout(250);
    const lightsImmediate = await readLights(page);
    const q0 = await page.evaluate(
      (id) => window.__scene.get().scene.getObjectByName('neo-body-' + id).quaternion.toArray(),
      FIRST.close,
    );
    await page.waitForTimeout(2500);
    const q1 = await page.evaluate(
      (id) => window.__scene.get().scene.getObjectByName('neo-body-' + id).quaternion.toArray(),
      FIRST.close,
    );
    await page.screenshot({ path: `${OUT}/desktop-close-reduced.png` });
    log(
      'reduced:',
      JSON.stringify({
        pulsePresent,
        noSpin: q0.every((x, i) => x === q1[i]),
        lightsBefore,
        lightsImmediate,
        errors,
      }),
    );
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
