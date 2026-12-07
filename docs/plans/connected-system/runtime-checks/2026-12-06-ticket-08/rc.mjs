// Ticket 08 runtime check. Needs playwright-core (found only in another project's
// node_modules: set PW to its path) and a dev server (set BASE, default port 3081).
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const PW = process.env.PW || '/home/cookieninja/projects/lifting/LiftingApp/node_modules/playwright-core';
const { chromium } = require(PW);
const EXE = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, 'shots');
fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE || 'http://localhost:3081/';
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const log = (...a) => console.log(...a);

async function run(name, viewport, fixture, reducedMotion) {
  const args = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const browser = await chromium.launch({ executablePath: EXE, args });
  const ctx = await browser.newContext({ viewport, reducedMotion: reducedMotion ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  await page.goto(`${BASE}?fixture=${fixture}`, { waitUntil: 'networkidle', timeout: 180000 }).catch((e) => log('goto', e.message));
  await page.waitForTimeout(7000);
  const tag = `${name}-${fixture}`;
  await page.screenshot({ path: `${OUT}/${tag}-today.png` });

  // Frame rate: count animation frames the canvas draws over 8 s.
  const fps = await page.evaluate(() => new Promise((resolve) => {
    let n = 0; const t0 = performance.now();
    const tick = () => { n++; if (performance.now() - t0 < 8000) requestAnimationFrame(tick); else resolve(n / ((performance.now() - t0) / 1000)); };
    requestAnimationFrame(tick);
  }));

  // Close to Earth, lit limb in view: camera 4.5 Earth radii out, toward the key light and a little to the side.
  const info = await page.evaluate(() => {
    const s = window.__scene; if (!s) return { hasScene: false };
    const st = s.get();
    const c = s.controlsRef.current;
    if (c) { c.minDistance = 1.8; }
    st.camera.position.set(5.5, 2.4, 7.5);
    st.camera.lookAt(0, 0, 0);
    if (c) c.update();
    return { hasScene: true, logDepth: st.gl.capabilities.logarithmicDepthBuffer, near: st.camera.near, far: st.camera.far };
  });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${OUT}/${tag}-close-earth.png` });
  // Close, seen from the side so the day and night edge (the terminator) is in view.
  await page.evaluate(() => {
    const st = window.__scene.get();
    st.camera.position.set(-7.5, 1.2, 4.6); st.camera.lookAt(0, 0, 0);
    const c = window.__scene.controlsRef.current; if (c) c.update();
  });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${OUT}/${tag}-terminator.png` });
  // A far camera distance beyond the Moon's orbit, off axis.
  await page.evaluate(() => {
    const st = window.__scene.get();
    st.camera.position.set(-40, 25, 90); st.camera.lookAt(0, 0, 0);
    const c = window.__scene.controlsRef.current; if (c) c.update();
  });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${OUT}/${tag}-far-camera.png` });
  log(tag, JSON.stringify({ fps: +fps.toFixed(1), ...info }), 'errors:', JSON.stringify(errors));
  await browser.close();
}

const cases = [];
for (const fixture of ['far', 'close']) {
  cases.push(['desktop', { width: 1280, height: 800 }, fixture, false]);
  cases.push(['phone', { width: 390, height: 844 }, fixture, false]);
}
cases.push(['desktop-reduced', { width: 1280, height: 800 }, 'far', true]);
for (const [n, v, f, r] of cases) {
  if (ONLY && !ONLY.includes(`${n}-${f}`)) continue;
  await run(n, v, f, r);
}
