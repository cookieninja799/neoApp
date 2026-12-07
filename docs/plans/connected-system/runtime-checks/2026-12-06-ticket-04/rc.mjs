import { chromium } from 'playwright-core';
import fs from 'fs';
const EXE = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell';
const OUT = process.env.HOME + '/rc-cs04/shots';
fs.mkdirSync(OUT, { recursive: true });
const BASE = 'http://localhost:3040/';
const log = (...a) => console.log(...a);

async function run(name, viewport, fixture) {
  const args = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const browser = await chromium.launch({ executablePath: EXE, args });
  const page = await browser.newPage({ viewport });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 200)));
  await page.goto(`${BASE}?fixture=${fixture}`, { waitUntil: 'networkidle', timeout: 180000 }).catch((e) => log('goto', e.message));
  await page.waitForTimeout(6000);
  await page.screenshot({ path: `${OUT}/${name}-${fixture}.png` });
  const info = await page.evaluate(() => {
    const s = window.__scene;
    const out = { hasScene: !!s };
    if (s) {
      const st = s.get();
      out.cam = st.camera.position.toArray();
      out.near = st.camera.near; out.far = st.camera.far;
      const gl = st.gl;
      out.logDepth = gl.capabilities.logarithmicDepthBuffer;
    }
    const legend = document.querySelector('[data-testid="scene-legend"]');
    out.legend = legend ? legend.innerText : null;
    const marks = [];
    if (s) {
      const st = s.get();
      const W = st.size.width, H = st.size.height;
      st.scene.traverse((o) => {
        if (o.name && o.name.startsWith('neo-marker-')) {
          const v = o.getWorldPosition(o.position.clone());
          const p = v.clone().project(st.camera);
          marks.push({ n: o.name, x: Math.round(((p.x + 1) / 2) * W), y: Math.round(((1 - p.y) / 2) * H), z: +p.z.toFixed(4), vis: o.visible, parentVis: o.parent && o.parent.visible, world: v.toArray().map((c) => Math.round(c)) });
        }
      });
    }
    out.marks = marks;
    return out;
  });
  log(name, fixture, JSON.stringify(info));
  log(name, fixture, 'console errors:', JSON.stringify(errors));
  await browser.close();
}
for (const fixture of ['far', 'close']) {
  await run('desktop', { width: 1280, height: 800 }, fixture);
  await run('phone', { width: 390, height: 844 }, fixture);
}
