/**
 * Helpers for the runtime checks of guided-tour ticket 01. Everything here reads the page from
 * outside (the DOM, the live three.js camera and scene graph through the dev hook
 * `window.__scene`) or presses real inputs (Playwright mouse and keyboard, CDP touch).
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);

function loadPlaywright() {
  if (process.env.PLAYWRIGHT_PATH) return require(process.env.PLAYWRIGHT_PATH);
  try {
    return require("playwright");
  } catch {
    const npxRoot = path.join(os.homedir(), ".npm", "_npx");
    if (fs.existsSync(npxRoot)) {
      for (const entry of fs.readdirSync(npxRoot)) {
        const candidate = path.join(npxRoot, entry, "node_modules", "playwright");
        if (fs.existsSync(candidate)) return require(candidate);
      }
    }
    throw new Error("Playwright not found. Set PLAYWRIGHT_PATH.");
  }
}

export const { chromium } = loadPlaywright();

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const BASE_URL = process.env.BASE_URL ?? "http://localhost:3041";
export const DESKTOP = { width: 1280, height: 800 };
export const PHONE = { width: 390, height: 844 };
export const BEATS = ["intro", "pullback", "light", "rock", "handover", "ended"];

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function launch() {
  return chromium.launch({
    headless: true,
    args: [
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--ignore-gpu-blocklist",
    ],
  });
}

/** Open the page on a fixture day. `touch` adds a touch screen to a desktop-size page. */
export async function open(browser, opts = {}) {
  const { fixture = "far", phone = false, reduced = false, touch = phone, init, wait = true, viewport } = opts;
  const ctx = await browser.newContext({
    viewport: viewport ?? (phone ? PHONE : DESKTOP),
    hasTouch: touch,
    isMobile: phone,
    reducedMotion: reduced ? "reduce" : "no-preference",
  });
  const page = await ctx.newPage();
  if (init) await page.addInitScript(init);
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.goto(`${opts.baseUrl ?? BASE_URL}/?fixture=${fixture}`, {
    waitUntil: "domcontentloaded",
  });
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  if (wait) {
    // The HUD's wrapper has no size of its own, so it is waited for in the DOM, not "visible".
    await page.waitForSelector('[data-testid="tour-hud"]', { timeout: 60000, state: "attached" });
    await page.waitForFunction(() => Boolean(window.__scene), null, { timeout: 60000 });
  }
  page.errors = errors;
  page.cdp = await ctx.newCDPSession(page);
  return page;
}

export async function tour(page) {
  return page.evaluate(() => {
    const hud = document.querySelector('[data-testid="tour-hud"]');
    return {
      beat: hud?.getAttribute("data-tour-beat") ?? null,
      phase: hud?.getAttribute("data-tour-phase") ?? null,
    };
  });
}

export const beatNo = (state) => BEATS.indexOf(state.beat) + 1;

export async function waitTour(page, predicate, timeout = 30000) {
  const start = Date.now();
  let state = await tour(page);
  while (!predicate(state)) {
    if (Date.now() - start > timeout) return null;
    await sleep(50);
    state = await tour(page);
  }
  return state;
}

/**
 * What is drawn, read from the live scene: the camera's distance from Earth, the orbit target,
 * Earth's disc on screen, and how far from Earth each NEO is drawn (the layout: it shrinks when
 * distances are compressed). `has` says which parts of the page are in the DOM.
 */
export function readScene() {
  const hook = window.__scene;
  if (!hook) return null;
  const { camera, scene, size } = hook.get();
  const controls = hook.controlsRef.current;
  const round = (n) => Math.round(n * 1000) / 1000;
  const origin = camera.position.clone().set(0, 0, 0).project(camera);
  const fov = (camera.fov * Math.PI) / 180;
  const dist = camera.position.length();
  const neos = {};
  const group = scene.getObjectByName("neos-group");
  group?.traverse((object) => {
    if (/^neo-(fx|[0-9])/.test(object.name) && !/^neo-(hit|marker|halo|selected|body|trail)-/.test(object.name)) {
      const at = object.getWorldPosition(camera.position.clone());
      const screen = at.clone().project(camera);
      neos[object.name.slice(4)] = {
        r: round(at.length()),
        fromCamera: round(at.distanceTo(camera.position)),
        x: Math.round(((screen.x + 1) / 2) * size.width),
        y: Math.round(((1 - screen.y) / 2) * size.height),
        inFront: screen.z >= -1 && screen.z <= 1,
      };
    }
  });
  const has = (id) => Boolean(document.querySelector(`[data-testid="${id}"]`));
  return {
    dist: round(dist),
    near: round(camera.near),
    far: round(camera.far),
    target: controls ? [round(controls.target.x), round(controls.target.y), round(controls.target.z)] : null,
    targetLen: controls ? round(controls.target.length()) : null,
    earth: {
      x: Math.round(((origin.x + 1) / 2) * size.width),
      y: Math.round(((1 - origin.y) / 2) * size.height),
      radius: round(size.height / (2 * dist * Math.tan(fov / 2))),
      inFront: origin.z >= -1 && origin.z <= 1,
    },
    neos,
    distanceControl: has("distance-mode-control"),
    compressedLabel: has("tour-compressed-label"),
    neoViewHud: has("neo-view-hud"),
    beat: document.querySelector('[data-testid="tour-hud"]')?.getAttribute("data-tour-beat") ?? null,
    phase: document.querySelector('[data-testid="tour-hud"]')?.getAttribute("data-tour-phase") ?? null,
  };
}

export const scene = (page) => page.evaluate(readScene);

/** The drawn distance from Earth of the farthest NEO: one number for the layout. */
export function layoutR(state) {
  const all = Object.values(state?.neos ?? {}).map((neo) => neo.r);
  return all.length ? Math.max(...all) : null;
}

/** Wait until the camera's distance and target, and the layout, have not moved for 1 s. */
export async function settle(page, { timeout = 40000, quietMs = 1000 } = {}) {
  const start = Date.now();
  let last = await scene(page);
  let quietSince = Date.now();
  while (Date.now() - start < timeout) {
    await sleep(200);
    const next = await scene(page);
    const same =
      last &&
      next &&
      Math.abs(next.dist - last.dist) <= Math.max(last.dist, 1) * 1e-4 &&
      Math.abs((next.targetLen ?? 0) - (last.targetLen ?? 0)) <= 1e-3 &&
      Math.abs((layoutR(next) ?? 0) - (layoutR(last) ?? 0)) <= 1e-3;
    if (!same) quietSince = Date.now();
    last = next;
    if (same && Date.now() - quietSince >= quietMs) return { settled: true, state: next };
  }
  return { settled: false, state: last };
}

/** A point of the page where the canvas itself is on top (no card, button or label). */
export async function freePoint(page) {
  return page.evaluate(() => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const tries = [
      [0.85, 0.3], [0.8, 0.5], [0.5, 0.12], [0.85, 0.15], [0.15, 0.6], [0.7, 0.7], [0.5, 0.3], [0.9, 0.6],
    ];
    for (const [fx, fy] of tries) {
      const x = Math.round(w * fx);
      const y = Math.round(h * fy);
      const ok = [0, -130, 130].every((dy) => {
        const el = document.elementFromPoint(x, Math.min(Math.max(y + dy, 1), h - 1));
        return el?.tagName === "CANVAS";
      });
      if (ok) return { x, y };
    }
    return null;
  });
}

/** One finger down at `from`, moved to `to` in steps, lifted: real touch input through CDP. */
export async function touchDrag(page, from, to, { steps = 8, stepMs = 16 } = {}) {
  const point = (x, y) => [{ x, y, id: 1, radiusX: 4, radiusY: 4, force: 1 }];
  await page.cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: point(from.x, from.y) });
  for (let i = 1; i <= steps; i += 1) {
    await sleep(stepMs);
    await page.cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: point(from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps),
    });
  }
  await sleep(stepMs);
  await page.cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

/** Two fingers moving apart: a pinch. */
export async function pinch(page, center, { from = 40, to = 120, steps = 8 } = {}) {
  const points = (gap) => [
    { x: center.x - gap, y: center.y, id: 1, radiusX: 4, radiusY: 4, force: 1 },
    { x: center.x + gap, y: center.y, id: 2, radiusX: 4, radiusY: 4, force: 1 },
  ];
  await page.cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: points(from) });
  for (let i = 1; i <= steps; i += 1) {
    await sleep(16);
    await page.cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: points(from + ((to - from) * i) / steps),
    });
  }
  await page.cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

export async function tap(page, at) {
  const touchPoints = [{ x: at.x, y: at.y, id: 1, radiusX: 4, radiusY: 4, force: 1 }];
  await page.cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints });
  await sleep(30);
  await page.cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

export const click = (page, testId) =>
  page.locator(`[data-testid="${testId}"]`).first().click({ timeout: 10000 });

export const blur = (page) =>
  page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  });

/**
 * One input that steps nothing, so the tour will not step by itself at 5 s under a check: a Tab
 * (which the tour counts as input and never steps on), then the focus put back on nothing.
 */
export async function touchNothing(page) {
  await page.keyboard.press("Tab");
  await blur(page);
}

/**
 * Bring the tour to beat `n` (1 to 5) by steps that are not the input under test: Start the
 * tour again from the end, the Next button forward, the ArrowUp key back.
 */
export async function gotoBeat(page, n) {
  for (let guard = 0; guard < 20; guard += 1) {
    const state = await tour(page);
    const at = beatNo(state);
    if (at === n) return true;
    if (state.beat === "ended") {
      await click(page, "tour-restart");
      await waitTour(page, (s) => s.beat === "intro", 10000);
    } else if (at < n) {
      await click(page, "tour-next");
      await waitTour(page, (s) => beatNo(s) !== at, 10000);
    } else {
      await blur(page);
      await page.keyboard.press("ArrowUp");
      await waitTour(page, (s) => beatNo(s) !== at, 10000);
    }
  }
  return false;
}

/** Collect a reading of the scene every `everyMs` inside the page; returns a stop function. */
export async function startSampling(page, everyMs = 100) {
  await page.evaluate(
    ({ source, everyMs }) => {
      const read = new Function(`return (${source})`)();
      const start = performance.now();
      window.__samples = [];
      window.__sampler = setInterval(() => {
        const s = read();
        if (!s) return;
        const rs = Object.values(s.neos).map((neo) => neo.r);
        window.__samples.push({
          t: Math.round(performance.now() - start),
          layoutR: rs.length ? Math.max(...rs) : null,
          dist: s.dist,
          near: s.near,
          far: s.far,
          targetLen: s.targetLen,
          earthOnScreen: s.earth.inFront && s.earth.x >= 0 && s.earth.x <= window.innerWidth && s.earth.y >= 0 && s.earth.y <= window.innerHeight,
          control: s.distanceControl,
          label: s.compressedLabel,
          neoView: s.neoViewHud,
          beat: s.beat,
        });
      }, everyMs);
    },
    { source: readScene.toString(), everyMs },
  );
  return async () =>
    page.evaluate(() => {
      clearInterval(window.__sampler);
      return window.__samples;
    });
}

/**
 * The largest change of `key` between two samples next to each other, as a share of its range.
 * With `log`, measured on log10 of the value: the camera's distance runs over three orders of
 * magnitude (32 to 37,000 Earth radii), and what a visitor sees is the ratio between frames.
 */
export function largestJump(samples, key, { log = false } = {}) {
  const values = samples
    .map((s) => s[key])
    .filter((v) => typeof v === "number")
    .map((v) => (log ? Math.log10(Math.max(v, 1e-6)) : v));
  if (values.length < 2) return { jump: 0, range: 0, share: 0, distinct: values.length };
  const range = Math.max(...values) - Math.min(...values);
  let jump = 0;
  for (let i = 1; i < values.length; i += 1) jump = Math.max(jump, Math.abs(values[i] - values[i - 1]));
  return {
    jump: Math.round(jump * 1000) / 1000,
    range: Math.round(range * 1000) / 1000,
    share: range > 0 ? Math.round((jump / range) * 1000) / 1000 : 0,
    distinct: new Set(values.map((v) => v.toFixed(2))).size,
  };
}

/** Boxes of the things a visitor reads, in page pixels. */
export function box(page, selector) {
  return page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { left: Math.round(r.left), top: Math.round(r.top), right: Math.round(r.right), bottom: Math.round(r.bottom), width: Math.round(r.width), height: Math.round(r.height) };
  }, selector);
}

/** The gap in pixels between a box and a disc (negative: they overlap). */
export function gapToDisc(rect, disc) {
  const nearestX = Math.min(Math.max(disc.x, rect.left), rect.right);
  const nearestY = Math.min(Math.max(disc.y, rect.top), rect.bottom);
  return Math.round(Math.hypot(disc.x - nearestX, disc.y - nearestY) - disc.radius);
}
