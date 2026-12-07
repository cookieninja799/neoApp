// Runtime check for ticket 10 (the compressed view as a named mode). Headless
// Chromium on software GL. Run:
//   PW=<path to playwright-core/index.mjs> RC_BASE=http://localhost:3071/ \
//   RC_OUT=<dir> node rc.mjs
const { chromium } = await import(process.env.PW);
import fs from 'fs';

const EXE =
  process.env.HOME +
  '/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell';
const OUT = process.env.RC_OUT || './shots';
const BASE = process.env.RC_BASE || 'http://localhost:3071/';
fs.mkdirSync(OUT, { recursive: true });
const log = (...a) => console.log(...a);
const ARGS = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const VIEWS = {
  desktop: { viewport: { width: 1280, height: 800 } },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
};
const results = {};

async function open(browser, viewName, fixture, extra = {}) {
  const ctx = await browser.newContext({ ...VIEWS[viewName], ...extra });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 200)));
  await page.goto(`${BASE}?fixture=${fixture}`, { waitUntil: 'networkidle', timeout: 240000 }).catch((e) => log('goto', e.message));
  await page.locator('[data-testid="track-readout"]').waitFor({ state: 'attached', timeout: 240000 });
  return { ctx, page, errors };
}

async function toToday(page) {
  const skip = page.locator('[data-testid="skip-opening"]');
  if (await skip.count()) await skip.click().catch(() => {});
  await page.locator('[data-testid="stop-today"]').click();
  await page.waitForTimeout(1500);
}

async function state(page) {
  return page.evaluate(() => {
    const st = window.__scene.get();
    const cam = st.camera;
    const d = cam.position.length();
    const fov = (cam.fov * Math.PI) / 180;
    const W = st.size.width, H = st.size.height;
    const earthPx = (2 * Math.tan(Math.asin(Math.min(1, 1 / d))) * (H / 2)) / Math.tan(fov / 2);
    const group = st.scene.getObjectByName('neos-group');
    const neos = group.children.map((c) => ({ name: c.name, dist: c.position.length() }));
    const ringGroup = st.scene.getObjectByName('moon-orbit-group');
    const ring = st.scene.getObjectByName('moon-orbit-ring');
    let ringRadius = null;
    if (ring && ring.geometry && ring.geometry.attributes && ring.geometry.attributes.instanceStart) {
      const a = ring.geometry.attributes.instanceStart;
      ringRadius = Math.hypot(a.getX(0), a.getY(0), a.getZ(0)) * ringGroup.scale.x;
    }
    // Every NEO's place on screen, in CSS pixels.
    const onScreen = group.children.map((c) => {
      const v = c.getWorldPosition(new (cam.position.constructor)()).project(cam);
      return { name: c.name, x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H, behind: v.z > 1 };
    });
    return { dist: d, earthPx, earthShare: earthPx / Math.min(W, H), W, H, neos, ringRadius, onScreen };
  });
}

async function ui(page) {
  return page.evaluate(() => ({
    legend: document.querySelector('[data-testid="scene-legend"]')?.innerText ?? null,
    readout: document.querySelector('[data-testid="track-readout-distance"]')?.innerText ?? null,
    compressedReadout: !!document.querySelector('[data-testid="track-readout-compressed"]'),
    sliderText: document.querySelector('[data-testid="track-slider"]')?.getAttribute('aria-valuetext') ?? null,
    trueChecked: document.querySelector('[data-testid="distance-mode-true"]')?.checked ?? null,
    compressedChecked: document.querySelector('[data-testid="distance-mode-compressed"]')?.checked ?? null,
  }));
}

// Earth's width in a screenshot: the run of pixels unlike the background along
// the row through the screen center, measured in the page with a canvas.
async function earthWidthFromShot(page, pngBuffer, W, H, dpr) {
  const b64 = pngBuffer.toString('base64');
  return page.evaluate(
    async ({ b64, W, H, dpr }) => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + b64;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      const cy = Math.round((H / 2) * dpr);
      const row = g.getImageData(0, cy, img.width, 1).data;
      const bg = [row[0], row[1], row[2]];
      const diff = (i) => Math.abs(row[i * 4] - bg[0]) + Math.abs(row[i * 4 + 1] - bg[1]) + Math.abs(row[i * 4 + 2] - bg[2]);
      const cx = Math.round((W / 2) * dpr);
      let l = cx, r = cx;
      while (l > 0 && diff(l - 1) > 24) l -= 1;
      while (r < img.width - 1 && diff(r + 1) > 24) r += 1;
      return (r - l + 1) / dpr;
    },
    { b64, W, H, dpr },
  );
}

async function shot(page, name, view) {
  const buf = await page.screenshot({ path: `${OUT}/${name}.png` });
  const v = VIEWS[view];
  const px = await earthWidthFromShot(page, buf, v.viewport.width, v.viewport.height, v.deviceScaleFactor || 1);
  return px;
}

const browser = await chromium.launch({ executablePath: EXE, args: ARGS });

// 1. Same day, true and compressed, both sizes, both fixture days.
const ONLY = process.env.RC_ONLY || '';
for (const fixture of ONLY ? [] : ['far', 'close']) {
  for (const view of ['desktop', 'phone']) {
    const { ctx, page, errors } = await open(browser, view, fixture);
    await toToday(page);
    const key = `${view}-${fixture}`;
    const first = await ui(page);
    const firstIsCompressed = first.compressedChecked;
    const A = firstIsCompressed ? 'compressed' : 'true';
    const B = firstIsCompressed ? 'true' : 'compressed';
    const stA = await state(page);
    const pxA = await shot(page, `${key}-today-${A}`, view);
    const uiA = await ui(page);

    // Switch, and catch the animation half way.
    await page.locator(`label[for="${await page.locator(`[data-testid="distance-mode-${B}"]`).getAttribute('id')}"]`).click();
    await page.waitForTimeout(350);
    await shot(page, `${key}-today-switching`, view);
    await page.waitForTimeout(1500);
    const stB = await state(page);
    const pxB = await shot(page, `${key}-today-${B}`, view);
    const uiB = await ui(page);
    results[key] = { default: A, [A]: { ...stA, shotEarthPx: pxA, shotShare: pxA / Math.min(stA.W, stA.H), ui: uiA }, [B]: { ...stB, shotEarthPx: pxB, shotShare: pxB / Math.min(stB.W, stB.H), ui: uiB }, errors };
    await ctx.close();
  }
}

// 2. Earth stop with the control on Compressed: still true.
{
  const { ctx, page, errors } = await open(browser, 'desktop', 'close');
  await toToday(page);
  const id = await page.locator('[data-testid="distance-mode-compressed"]').getAttribute('id');
  await page.locator(`label[for="${id}"]`).click();
  await page.waitForTimeout(1500);
  const todayCompressed = await state(page);
  await page.locator('[data-testid="stop-earth"]').click();
  await page.waitForTimeout(8000);
  const st = await state(page);
  const px = await shot(page, 'desktop-close-earth-stop-control-compressed', 'desktop');
  const u = await ui(page);
  results.earthStop = { todayCompressedRing: todayCompressed.ringRadius, earthStop: { ...st, shotEarthPx: px, ui: u }, errors };
  await ctx.close();
}

// 3. Keyboard and labels.
{
  const { ctx, page, errors } = await open(browser, 'desktop', 'far');
  await toToday(page);
  const group = await page.getByRole('group', { name: 'Distances' }).count();
  const radios = await page.getByRole('radio').evaluateAll((els) => els.map((e) => ({ name: e.labels?.[0]?.innerText, checked: e.checked })));
  await page.locator('[data-testid="distance-mode-true"]').focus();
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(1500);
  const afterRight = await ui(page);
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(1500);
  const afterLeft = await ui(page);
  // The choice holds for the session: choose compressed, reload, still compressed.
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(500);
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('[data-testid="track-readout"]').waitFor({ state: 'attached', timeout: 240000 });
  await page.waitForTimeout(800);
  const afterReload = await ui(page);
  results.keyboard = { groupCount: group, radios, afterRight, afterLeft, afterReload, errors };
  await ctx.close();
}

// 4. Reduced motion: the mode switches at once; the phone still opens compressed.
for (const view of ONLY ? [] : ['desktop', 'phone']) {
  const { ctx, page, errors } = await open(browser, view, 'far', { reducedMotion: 'reduce' });
  const opened = await ui(page);
  await page.waitForTimeout(500);
  const before = await state(page);
  const target = opened.compressedChecked ? 'true' : 'compressed';
  const id = await page.locator(`[data-testid="distance-mode-${target}"]`).getAttribute('id');
  await page.locator(`label[for="${id}"]`).click();
  await page.waitForTimeout(150);
  const soon = await state(page);
  await page.waitForTimeout(1500);
  const later = await state(page);
  const px = await shot(page, `${view}-far-reduced-motion-${target}`, view);
  results[`reduced-${view}`] = { opened: opened.compressedChecked ? 'compressed' : 'true', before: before.dist, at150ms: soon.dist, later: later.dist, shotEarthPx: px, errors };
  await ctx.close();
}

await browser.close();
fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 2));
log(JSON.stringify(results, null, 2));
