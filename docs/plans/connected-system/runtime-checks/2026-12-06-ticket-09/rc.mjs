// Ticket 09 runtime check: rocks and trails. Pattern of ticket 04's rc.mjs.
// Needs playwright-core (found only in another project's node_modules) and the
// headless shell in ~/.cache/ms-playwright. Env: PW_CORE (path to playwright-core),
// BASE (dev server URL), OUT (screenshot folder).
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW_CORE);
const EXE = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell';
const OUT = process.env.OUT;
const BASE = process.env.BASE;
fs.mkdirSync(OUT, { recursive: true });
const log = (...a) => console.log(...a);

// What the page can report about trails and bodies.
const MEASURE = `(() => {
  const s = window.__scene; if (!s) return null;
  const st = s.get(); const W = st.size.width, H = st.size.height;
  const out = { cam: st.camera.position.toArray().map((c) => +c.toFixed(5)), near: st.camera.near, trails: [], bodies: [] };
  const px = (v) => { const p = v.clone().project(st.camera); return [((p.x + 1) / 2) * W, ((1 - p.y) / 2) * H]; };
  st.scene.traverse((o) => {
    if (o.name && o.name.startsWith('neo-trail-')) {
      const a = o.localToWorld(o.position.clone().set(0, 0, 0)); const b = o.localToWorld(o.position.clone().set(1, 0, 0));
      const inFront = (v) => v.clone().applyMatrix4(st.camera.matrixWorldInverse).z < 0;
      if (!inFront(a) || !inFront(b)) { out.trails.push({ n: o.name, behindCamera: true }); return; }
      const [ax, ay] = px(a), [bx, by] = px(b);
      out.trails.push({ n: o.name, lenPx: +Math.hypot(ax - bx, ay - by).toFixed(1), hasMap: !!o.material.map });
    }
    if (o.name && o.name.startsWith('neo-body-')) {
      out.bodies.push({ n: o.name, visible: o.visible, faces: o.geometry.attributes.position.count / 3 });
    }
  });
  return out;
})()`;

const NEAR = `((id, factor) => {
  const s = window.__scene; const st = s.get();
  const group = st.scene.getObjectByName('neo-' + id);
  const body = st.scene.getObjectByName('neo-body-' + id);
  const r = body.scale.x;
  const pos = group.getWorldPosition(group.position.clone());
  const d = r * factor;
  st.camera.near = d / 200; st.camera.updateProjectionMatrix();
  const c = s.controlsRef.current;
  c.minDistance = 0; c.maxDistance = 1e9;
  c.target.copy(pos);
  const dir = pos.clone().normalize();
  const side = new (pos.constructor)(0, 1, 0).cross(dir).normalize();
  st.camera.position.copy(pos).addScaledVector(dir, d * 0.7).addScaledVector(side, d * 0.5).addScaledVector(new (pos.constructor)(0, 1, 0), d * 0.35);
  c.update();
  return { d, r };
})`;

async function run(name, viewport, fixture, opts = {}) {
  const args = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const browser = await chromium.launch({ executablePath: EXE, args });
  const ctx = await browser.newContext({ viewport, reducedMotion: opts.reduced ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 200)));
  await page.goto(`${BASE}?fixture=${fixture}`, { waitUntil: 'networkidle', timeout: 180000 }).catch((e) => log('goto', e.message));
  await page.waitForTimeout(7000);
  const tag = `${name}-${fixture}`;
  await page.screenshot({ path: `${OUT}/${tag}-today.png` });
  log(tag, 'today', JSON.stringify(await page.evaluate(MEASURE)));
  const legend = await page.evaluate(() => document.querySelector('[data-testid="scene-legend"]')?.innerText ?? null);
  log(tag, 'legend', JSON.stringify(legend));
  const ids = fixture === 'far' ? ['fx-far-1', 'fx-far-2'] : ['fx-close-1', 'fx-close-3'];
  for (const id of ids) {
    const info = await page.evaluate(`${NEAR}('${id}', 4)`);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${OUT}/${tag}-near-${id}.png` });
    log(tag, 'near', id, JSON.stringify(info), JSON.stringify(await page.evaluate(MEASURE)));
  }
  log(tag, 'console errors:', JSON.stringify(errors));
  await browser.close();
}

const only = process.argv[2];
const plans = [
  ['desktop', { width: 1280, height: 800 }, {}],
  ['phone', { width: 390, height: 844 }, {}],
  ['reduced', { width: 1280, height: 800 }, { reduced: true }],
  ['phone-reduced', { width: 390, height: 844 }, { reduced: true }],
];
for (const fixture of ['far', 'close']) {
  for (const [name, vp, o] of plans) {
    if (only && only !== name) continue;
    await run(name, vp, fixture, o);
  }
}
