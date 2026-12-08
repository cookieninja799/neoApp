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

async function measureRockLuminance(page, neoId, pngPath) {
  const box = await page.evaluate((id) => {
    const s = window.__scene?.get();
    const body = s?.scene.getObjectByName('neo-body-' + id);
    if (!body || !s) return null;
    const pos = body.geometry.attributes.position;
    const v = s.camera.position.clone();
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    body.updateMatrixWorld(true);
    s.camera.updateMatrixWorld(true);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(body.matrixWorld).project(s.camera);
      minX = Math.min(minX, v.x);
      maxX = Math.max(maxX, v.x);
      minY = Math.min(minY, v.y);
      maxY = Math.max(maxY, v.y);
    }
    const w = s.size.width;
    const h = s.size.height;
    return {
      x0: Math.max(0, Math.floor(((minX + 1) / 2) * w)),
      x1: Math.min(w, Math.ceil(((maxX + 1) / 2) * w)),
      y0: Math.max(0, Math.floor(((1 - maxY) / 2) * h)),
      y1: Math.min(h, Math.ceil(((1 - minY) / 2) * h)),
    };
  }, neoId);
  if (!box) return null;
  const b64 = fs.readFileSync(pngPath).toString('base64');
  return page.evaluate(
    async ({ dataUrl, rect }) => {
      const img = new Image();
      img.src = dataUrl;
      await img.decode();
      const scaleX = img.width / window.innerWidth;
      const scaleY = img.height / window.innerHeight;
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const x0 = Math.max(0, Math.floor(rect.x0 * scaleX));
      const y0 = Math.max(0, Math.floor(rect.y0 * scaleY));
      const w = Math.max(1, Math.min(img.width - x0, Math.ceil((rect.x1 - rect.x0) * scaleX)));
      const h = Math.max(1, Math.min(img.height - y0, Math.ceil((rect.y1 - rect.y0) * scaleY)));
      const data = ctx.getImageData(x0, y0, w, h).data;
      const lums = [];
      let sumR = 0, sumB = 0;
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i + 1], b = data[i + 2];
        const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        // Background space is ~#050814 (lum ~8); count pixels belonging to the rock.
        if (lum > 18) {
          lums.push(lum);
          sumR += r;
          sumB += b;
        }
      }
      if (lums.length === 0) return { pixels: 0, medianLum: 0, p90Lum: 0, warmth: 0, cropB64: null };
      lums.sort((a, b) => a - b);
      const median = lums[Math.floor(lums.length / 2)];
      const p90 = lums[Math.floor(lums.length * 0.9)];
      const pad = 24;
      const cx0 = Math.max(0, x0 - pad);
      const cy0 = Math.max(0, y0 - pad);
      const cw = Math.min(img.width - cx0, w + pad * 2);
      const ch = Math.min(img.height - cy0, h + pad * 2);
      const crop = document.createElement('canvas');
      crop.width = cw;
      crop.height = ch;
      crop.getContext('2d').drawImage(img, cx0, cy0, cw, ch, 0, 0, cw, ch);
      return {
        pixels: lums.length,
        medianLum: Number(median.toFixed(1)),
        p90Lum: Number(p90.toFixed(1)),
        warmth: Number(((sumR - sumB) / lums.length).toFixed(1)),
        cropB64: crop.toDataURL('image/png').replace(/^data:image\/png;base64,/, ''),
      };
    },
    { dataUrl: 'data:image/png;base64,' + b64, rect: box },
  );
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
        const nearPath = `${OUT}/${vw}-${fixture}-nearest.png`;
        await page.screenshot({ path: nearPath });
        const nearLum = await measureRockLuminance(page, FIRST[fixture], nearPath);
        if (nearLum?.cropB64) {
          delete nearLum.cropB64;
        }
        log(
          vw,
          fixture,
          'nearest:',
          JSON.stringify({
            lights: await readLights(page),
            lum: nearLum,
          }),
        );

        // Potentially hazardous NEO
        await page.keyboard.press('Escape');
        await page.waitForTimeout(2500);
        await page.selectOption('[data-testid="neo-picker"]', HAZ[fixture]);
        await page.waitForTimeout(3800);
        const hazPath = `${OUT}/${vw}-${fixture}-hazardous.png`;
        await page.screenshot({ path: hazPath });
        const hazLum = await measureRockLuminance(page, HAZ[fixture], hazPath);
        if (hazLum?.cropB64) {
          fs.writeFileSync(`/tmp/cs17-crop-${vw}-${fixture}-hazardous.png`, Buffer.from(hazLum.cropB64, 'base64'));
          delete hazLum.cropB64;
        }
        log(
          vw,
          fixture,
          'hazardous:',
          JSON.stringify({
            lum: hazLum,
            errors,
          }),
        );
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

        // Real Today stop frame: click Today (NO ArrowLeft; slider at 1000/1000; readout says Today).
        await page.evaluate(() => {
          const btn = document.querySelector('[data-testid="stop-today"]');
          if (btn instanceof HTMLElement) btn.click();
        });
        await page.waitForTimeout(2200);
        await page.screenshot({ path: `${OUT}/${vw}-${fixture}-ruler-today.png` });
        const todayInfo = await page.evaluate(() => {
          const s = window.__scene?.get();
          const p = s?.scene.getObjectByName('ruler-pulse');
          const r = document.querySelector('[data-testid="track-readout-distance"]')?.textContent?.trim();
          const sliderVal = document.querySelector('[data-testid="track-slider"]')?.value;
          return {
            sliderVal,
            pulse: p ? { visible: p.visible, scale: Number(p.scale.x.toFixed(1)) } : null,
            readout: r,
          };
        });
        // Verify what happens when Play is clicked at Today (rulerController resets trackPosition to 0).
        await page.locator('[data-testid="ruler-play"]').click();
        await page.waitForTimeout(150);
        const afterPlayAtToday = await page.evaluate(() => ({
          sliderVal: document.querySelector('[data-testid="track-slider"]')?.value,
          readout: document.querySelector('[data-testid="track-readout-distance"]')?.textContent?.trim(),
        }));
        log(
          vw,
          fixture,
          'ruler-today:',
          JSON.stringify({ atToday: todayInfo, afterPlayAtToday, errors }),
        );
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
