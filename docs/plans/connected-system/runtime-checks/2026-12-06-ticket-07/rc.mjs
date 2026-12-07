// Runtime check for ticket 07 (the view from a NEO). Headless Chromium on software GL.
// Run: node rc.mjs <scenario|all>   (RC_BASE=http://localhost:3077/ RC_OUT=dir)
import { chromium } from 'playwright-core';
import fs from 'fs';
const EXE = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell';
const OUT = process.env.RC_OUT || process.env.HOME + '/rc-cs07/shots';
const BASE = process.env.RC_BASE || 'http://localhost:3077/';
fs.mkdirSync(OUT, { recursive: true });
const log = (...a) => console.log(...a);
const ARGS = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const VIEWS = {
  desktop: { viewport: { width: 1280, height: 800 } },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
};
const FIRST = { far: 'fx-far-1', close: 'fx-close-1' };
const HAZ = { far: 'fx-far-2', close: 'fx-close-3' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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
  await page.locator('[data-testid="skip-opening"]').waitFor({ state: 'attached', timeout: 120000 });
  await page.locator('[data-testid="skip-opening"]').click();
  await page.waitForTimeout(800);
}

const pickNeo = (page, id) => page.selectOption('[data-testid="neo-picker"]', id);
const hudText = (page, id) => page.locator(`[data-testid="${id}"]`).innerText().catch(() => null);

// The camera, the rock's projected size and where Earth is, from the live scene.
async function view(page, neoId) {
  return page.evaluate((id) => {
    const s = window.__scene.get();
    const cam = s.camera;
    const body = s.scene.getObjectByName('neo-body-' + id);
    const out = { cam: [cam.position.x, cam.position.y, cam.position.z], near: cam.near, far: cam.far, W: s.size.width, H: s.size.height };
    if (body) {
      const pos = body.geometry.attributes.position;
      const v = new (cam.position.constructor)();
      let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, front = 1e9;
      body.updateMatrixWorld(true);
      cam.updateMatrixWorld(true);
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(body.matrixWorld);
        const d = v.clone().sub(cam.position).length();
        front = Math.min(front, d);
        v.project(cam);
        minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x); minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y);
      }
      const w = (maxX - minX) / 2, h = (maxY - minY) / 2;
      out.rock = { visible: body.visible, scale: body.scale.x, centerNdc: [(minX + maxX) / 2, (minY + maxY) / 2], shareShorter: s.size.width >= s.size.height ? h : w, nearestVertexDist: front };
    }
    return out;
  }, neoId);
}

const markerState = (page) => page.evaluate(() => {
  const el = document.querySelector('[data-testid="earth-edge-marker"]');
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { shown: !el.classList.contains('hidden'), text: el.innerText.replace(/\s+/g, ' '), rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], label: el.getAttribute('aria-label') };
});

// Record the camera each animation frame for ms after `act`; report the largest step relative to the range to the pivot.
async function record(page, act, ms, pivotId) {
  await page.evaluate(() => {
    window.__rec = [];
    const s = window.__scene.get();
    const loop = () => {
      const p = s.camera.position;
      const c = window.__scene.controlsRef.current;
      window.__rec.push([performance.now(), p.x, p.y, p.z, c.target.x, c.target.y, c.target.z]);
      window.__recId = requestAnimationFrame(loop);
    };
    window.__recId = requestAnimationFrame(loop);
  });
  await act();
  await page.waitForTimeout(ms);
  return page.evaluate((id) => {
    cancelAnimationFrame(window.__recId);
    const s = window.__scene.get();
    const obj = s.scene.getObjectByName('neo-' + id);
    const pv = obj ? obj.getWorldPosition(obj.position.clone()) : null;
    const rec = window.__rec;
    let maxRel = 0, maxLook = 0;
    for (let i = 1; i < rec.length; i++) {
      const a = rec[i - 1], b = rec[i];
      const step = Math.hypot(b[1] - a[1], b[2] - a[2], b[3] - a[3]);
      const range = pv ? Math.hypot(a[1] - pv.x, a[2] - pv.y, a[3] - pv.z) : Math.hypot(a[1], a[2], a[3]);
      maxRel = Math.max(maxRel, step / Math.max(range, 1e-12));
      maxLook = Math.max(maxLook, Math.hypot(b[4] - a[4], b[5] - a[5], b[6] - a[6]));
    }
    return { frames: rec.length, maxStepOverRange: +maxRel.toFixed(4), maxLookStep: +maxLook.toExponential(2) };
  }, pivotId);
}

async function launch() { return chromium.launch({ executablePath: EXE, args: ARGS }); }

const scenarios = {
  // The nearest NEO's view of each fixture day, desktop and phone: shots and numbers.
  async nearest(browser) {
    for (const fixture of ['far', 'close']) {
      for (const vw of ['desktop', 'phone']) {
        const { ctx, page, errors } = await open(browser, vw, fixture);
        await toToday(page);
        await pickNeo(page, FIRST[fixture]);
        await page.waitForTimeout(4500);
        const v = await view(page, FIRST[fixture]);
        await page.screenshot({ path: `${OUT}/${vw}-${fixture}-neo-view.png` });
        log(vw, fixture, 'view', JSON.stringify(v));
        log(vw, fixture, 'marker', JSON.stringify(await markerState(page)));
        log(vw, fixture, 'caption:', await hudText(page, 'neo-view-caption'));
        log(vw, fixture, 'earth line:', await hudText(page, 'neo-view-earth-direction'));
        log(vw, fixture, 'drawn note:', await hudText(page, 'neo-view-scale'));
        log(vw, fixture, 'pill:', await hudText(page, 'neo-view-pill'));
        log(vw, fixture, 'readout:', (await hudText(page, 'track-readout-distance')));
        log(vw, fixture, 'errors', JSON.stringify(errors));
        await ctx.close();
      }
    }
  },

  // A potentially hazardous NEO's view is calm: shots and the HUD text.
  async hazardous(browser) {
    for (const fixture of ['far', 'close']) {
      const { ctx, page, errors } = await open(browser, 'desktop', fixture);
      await toToday(page);
      await pickNeo(page, HAZ[fixture]);
      await page.waitForTimeout(4500);
      await page.screenshot({ path: `${OUT}/desktop-${fixture}-hazardous-view.png` });
      const html = await page.locator('[data-testid="neo-view-hud"]').innerHTML();
      log('hazardous', fixture, JSON.stringify({ view: await view(page, HAZ[fixture]), red: /(bg|text|border|ring)-(red|rose)-/.test(html), pulse: /animate-(pulse|ping|bounce)/.test(html), alarm: /danger|threat|hazard|warning/i.test(await page.locator('[data-testid="neo-view-hud"]').innerText()), errors }));
      await ctx.close();
    }
  },

  // Exits: Back to Earth, Esc, a drag, a wheel turn.
  async exits(browser) {
    for (const [name, vw, act] of [
      ['Back to Earth button', 'desktop', (p) => p.locator('[data-testid="neo-view-back"]').click()],
      ['Back to Earth (top pill, phone)', 'phone', (p) => p.locator('[data-testid="neo-view-back-top"]').tap()],
      ['Esc', 'desktop', (p) => p.keyboard.press('Escape')],
      ['drag', 'desktop', async (p) => { await p.mouse.move(500, 300); await p.mouse.down(); await p.mouse.move(560, 330, { steps: 6 }); await p.mouse.up(); }],
      ['wheel', 'desktop', async (p) => { await p.mouse.move(500, 300); await p.mouse.wheel(0, 150); }],
    ]) {
      const { ctx, page, errors } = await open(browser, vw, 'far');
      await toToday(page);
      await pickNeo(page, FIRST.far);
      await page.waitForTimeout(3500);
      const rec = await record(page, () => act(page), 3500, FIRST.far);
      const hudGone = (await page.locator('[data-testid="neo-view-hud"]').count()) === 0;
      const slider = Number(await page.locator('[data-testid="track-slider"]').inputValue());
      const cam = await view(page, FIRST.far);
      log('exit', name, JSON.stringify({ hudGone, slider, dist: Math.round(Math.hypot(...cam.cam)), near: cam.near, far: cam.far, rec, errors }));
      await page.screenshot({ path: `${OUT}/${vw}-exit-${name.replace(/[^a-z]/gi, '')}.png` });
      await ctx.close();
    }
  },

  // Debug: the first frames of an Esc exit, range to the rock in log10 and the step between frames.
  async trace(browser) {
    const { ctx, page } = await open(browser, 'desktop', 'far');
    await toToday(page);
    await pickNeo(page, FIRST.far);
    await page.waitForTimeout(3500);
    await page.evaluate(() => {
      window.__t = [];
      const s = window.__scene.get();
      const obj = s.scene.getObjectByName('neo-fx-far-1');
      const pv = obj.getWorldPosition(obj.position.clone());
      const loop = () => { const p = s.camera.position; const c = window.__scene.controlsRef.current; window.__t.push([+performance.now().toFixed(0), +Math.log10(Math.hypot(p.x - pv.x, p.y - pv.y, p.z - pv.z)).toFixed(3), +Math.log10(Math.hypot(c.target.x - pv.x, c.target.y - pv.y, c.target.z - pv.z) + 1e-12).toFixed(3)]); window.__ti = requestAnimationFrame(loop); };
      window.__ti = requestAnimationFrame(loop);
    });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(3000);
    log(JSON.stringify(await page.evaluate(() => { cancelAnimationFrame(window.__ti); return window.__t.slice(0, 60); })));
    await ctx.close();
  },

  // Stepping: `]` and the buttons, continuous, clamped at the ends; `]` at Today enters; `[` at the first stays.
  async step(browser) {
    for (const fixture of ['far', 'close']) {
      const { ctx, page, errors } = await open(browser, 'desktop', fixture);
      await toToday(page);
      await page.keyboard.press(']');
      await page.waitForTimeout(3500);
      log('step', fixture, '] at Today ->', await hudText(page, 'neo-view-pill'));
      const ids = fixture === 'far' ? ['fx-far-1', 'fx-far-2', 'fx-far-3', 'fx-far-4'] : ['fx-close-1', 'fx-close-2', 'fx-close-3', 'fx-close-4'];
      for (let i = 1; i < ids.length; i++) {
        const rec = await record(page, () => page.keyboard.press(']'), 3200, ids[i]);
        const v = await view(page, ids[i]);
        log('step', fixture, '] to', ids[i], JSON.stringify({ rec, rockShare: v.rock && +v.rock.shareShorter.toFixed(3), center: v.rock && v.rock.centerNdc.map((x) => +x.toFixed(3)) }));
        if (i === 2) await page.screenshot({ path: `${OUT}/desktop-${fixture}-stepped.png` });
      }
      await page.keyboard.press(']'); await page.waitForTimeout(1500);
      log('step', fixture, '] at the last stays:', (await hudText(page, 'neo-view-pill'))?.slice(0, 40), '| next disabled:', await page.locator('[data-testid="neo-view-next"]').isDisabled());
      await page.locator('[data-testid="neo-view-prev"]').click(); await page.waitForTimeout(3200);
      log('step', fixture, 'prev button ->', (await hudText(page, 'neo-view-pill'))?.slice(0, 40));
      for (let i = 0; i < 4; i++) { await page.keyboard.press('['); await page.waitForTimeout(1800); }
      log('step', fixture, '[ at the first stays:', (await hudText(page, 'neo-view-pill'))?.slice(0, 40), '| prev disabled:', await page.locator('[data-testid="neo-view-prev"]').isDisabled());
      log('step', fixture, 'errors', JSON.stringify(errors));
      await ctx.close();
    }
  },

  // Reduced motion: a cut to and from a view, no spin.
  async reduced(browser) {
    for (const vw of ['desktop', 'phone']) {
      const { ctx, page, errors } = await open(browser, vw, 'close', { reducedMotion: 'reduce' });
      await page.waitForTimeout(4000);
      await pickNeo(page, FIRST.close);
      await page.waitForTimeout(250);
      const v = await view(page, FIRST.close);
      log('reduced', vw, 'after 250 ms (a cut):', JSON.stringify({ dist: Math.round(Math.hypot(...v.cam) * 1000) / 1000, rock: v.rock && { share: +v.rock.shareShorter.toFixed(3), center: v.rock.centerNdc.map((x) => +x.toFixed(3)) } }));
      const q0 = await page.evaluate((id) => window.__scene.get().scene.getObjectByName('neo-body-' + id).quaternion.toArray(), FIRST.close);
      await page.waitForTimeout(2500);
      const q1 = await page.evaluate((id) => window.__scene.get().scene.getObjectByName('neo-body-' + id).quaternion.toArray(), FIRST.close);
      log('reduced', vw, 'rock rotation unchanged over 2.5 s:', JSON.stringify({ same: q0.every((x, i) => x === q1[i]), q0, q1 }));
      await page.screenshot({ path: `${OUT}/${vw}-close-reduced-neo-view.png` });
      const rec = await record(page, () => page.keyboard.press(']'), 800, 'fx-close-2');
      log('reduced', vw, ']  a cut:', JSON.stringify(rec));
      await page.keyboard.press('Escape'); await page.waitForTimeout(250);
      const after = await view(page, FIRST.close);
      log('reduced', vw, 'Esc 250 ms later:', JSON.stringify({ dist: Math.round(Math.hypot(...after.cam)), hudGone: (await page.locator('[data-testid="neo-view-hud"]').count()) === 0 }));
      log('reduced', vw, 'errors', JSON.stringify(errors));
      await ctx.close();
    }
    // Contrast: without reduced motion the rock spins.
    const { ctx, page } = await open(browser, 'desktop', 'close');
    await toToday(page);
    await pickNeo(page, FIRST.close); await page.waitForTimeout(3500);
    const q0 = await page.evaluate((id) => window.__scene.get().scene.getObjectByName('neo-body-' + id).quaternion.toArray(), FIRST.close);
    await page.waitForTimeout(2500);
    const q1 = await page.evaluate((id) => window.__scene.get().scene.getObjectByName('neo-body-' + id).quaternion.toArray(), FIRST.close);
    log('reduced contrast, normal motion rock spins:', JSON.stringify({ changed: !q0.every((x, i) => x === q1[i]) }));
    await ctx.close();
  },

  // Every NEO in two actions: the picker (open, choose) and a marker tap plus the panel's button; double tap.
  async reach(browser) {
    const { ctx, page, errors } = await open(browser, 'desktop', 'far');
    await toToday(page);
    const options = await page.locator('[data-testid="neo-picker"] option').allInnerTexts();
    log('reach picker options:', JSON.stringify(options));
    // From a far-out camera position too: wheel out first.
    await page.mouse.move(400, 300); await page.mouse.wheel(0, 400); await page.waitForTimeout(500);
    await pickNeo(page, 'fx-far-4'); await page.waitForTimeout(3500);
    log('reach picker from the far end ->', (await hudText(page, 'neo-view-pill'))?.slice(0, 50));
    await page.keyboard.press('Escape'); await page.waitForTimeout(3500);
    // Tap a marker, then the panel's button.
    const pos = await page.evaluate(() => {
      const s = window.__scene.get();
      const o = s.scene.getObjectByName('neo-fx-far-3');
      const v = o.getWorldPosition(o.position.clone()).project(s.camera);
      return { x: ((v.x + 1) / 2) * s.size.width, y: ((1 - v.y) / 2) * s.size.height };
    });
    await page.mouse.click(pos.x, pos.y); await page.waitForTimeout(600);
    const panelOpen = (await page.locator('[data-testid="neo-panel"]').count()) > 0;
    await page.screenshot({ path: `${OUT}/desktop-far-panel-button.png` });
    log('reach panel is for:', await page.locator('[data-testid="neo-panel"] h2').innerText());
    await page.locator('[data-testid="neo-view-from-here"]').click(); await page.waitForTimeout(3500);
    log('reach marker tap -> panel -> View from here:', JSON.stringify({ panelOpenedFirst: panelOpen, panelClosed: (await page.locator('[data-testid="neo-panel"]').count()) === 0, pill: (await hudText(page, 'neo-view-pill'))?.slice(0, 50) }));
    await page.keyboard.press('Escape'); await page.waitForTimeout(3500);
    // Double click a marker.
    const pos2 = await page.evaluate(() => {
      const s = window.__scene.get();
      const o = s.scene.getObjectByName('neo-fx-far-2');
      const v = o.getWorldPosition(o.position.clone()).project(s.camera);
      return { x: ((v.x + 1) / 2) * s.size.width, y: ((1 - v.y) / 2) * s.size.height };
    });
    await page.mouse.dblclick(pos2.x, pos2.y); await page.waitForTimeout(3500);
    log('reach double click ->', JSON.stringify({ pill: (await hudText(page, 'neo-view-pill'))?.slice(0, 50), panelClosed: (await page.locator('[data-testid="neo-panel"]').count()) === 0 }));
    log('reach errors', JSON.stringify(errors));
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
