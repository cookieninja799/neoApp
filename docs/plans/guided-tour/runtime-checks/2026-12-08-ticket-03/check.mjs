/**
 * Runtime check for guided-tour ticket 03 (free exploration: hidden names, one dim line,
 * summoned numbers), by builder gt03 on 2026-12-08.
 *
 * Usage (dev server: `npx next dev -p 3103`):
 *   node check.mjs                      every section; writes output.txt and shots/
 *   node check.mjs --only=desktop-far   one section (see SECTIONS)
 *   node check.mjs --label=gt15         output-gt15.txt and shots-gt15/: a run on another branch
 *                                       leaves this folder's committed output alone
 *
 * Every check reads the page from outside the code under test: the tour and Scene state
 * (`window.__tour`, dev only), the camera (`window.__scene`), DOM geometry and computed style.
 * Markers are found by projecting each NEO's object with the page's own camera. A shot is taken
 * after the camera and the layout have been still for 1 s.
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
    for (const entry of fs.existsSync(npxRoot) ? fs.readdirSync(npxRoot) : []) {
      const candidate = path.join(npxRoot, entry, "node_modules", "playwright");
      if (fs.existsSync(candidate)) return require(candidate);
    }
    throw new Error("Playwright not found. Set PLAYWRIGHT_PATH.");
  }
}
const { chromium } = loadPlaywright();

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, ...v] = a.replace(/^--/, "").split("=");
    return [k, v.join("=") || "1"];
  }),
);
const BASE = args.base ?? "http://localhost:3103";
const ONLY = args.only ? new Set(args.only.split(",")) : null;
const LABEL = args.label ?? null;
const SHOTS = path.join(HERE, LABEL ? `shots-${LABEL}` : "shots");
const OUTPUT = path.join(
  HERE,
  LABEL ? `output-${LABEL}.txt` : args.only ? `output-${args.only.replaceAll(",", "-")}.txt` : "output.txt",
);
fs.mkdirSync(SHOTS, { recursive: true });

const lines = [];
let passCount = 0;
let failCount = 0;
function out(line) {
  lines.push(line);
  console.log(line);
}
function check(section, name, pass, detail = "") {
  if (pass) passCount += 1;
  else failCount += 1;
  out(`${pass ? "PASS" : "FAIL"} [${section}] ${name}${detail ? ` | ${detail}` : ""}`);
  return pass;
}
function info(section, text) {
  out(`INFO [${section}] ${text}`);
}

const SIZES = {
  desktop: { viewport: { width: 1280, height: 800 } },
  phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 },
  w390: { viewport: { width: 390, height: 844 } },
  w800: { viewport: { width: 800, height: 800 } },
  w1024: { viewport: { width: 1024, height: 768 } },
  w1150: { viewport: { width: 1150, height: 800 } },
};

const browser = await chromium.launch({
  headless: true,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const pageErrors = [];

async function openPage({ size, fixture, reduced = false }) {
  const ctx = await browser.newContext({
    ...SIZES[size],
    reducedMotion: reduced ? "reduce" : "no-preference",
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => pageErrors.push(`${size}/${fixture}: ${String(e).slice(0, 200)}`));
  await page.goto(`${BASE}/?fixture=${fixture}`, { waitUntil: "domcontentloaded" });
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await page.waitForFunction(
    () => Boolean(window.__tour && window.__scene && window.__tour.getScene().track),
    null,
    { timeout: 90_000 },
  );
  await page.waitForFunction(
    (id) => Boolean(document.querySelector(`[data-testid="neo-label-${id}"]`)),
    `fx-${fixture}-1`,
    { timeout: 60_000 },
  );
  await page.waitForTimeout(300);
  return { ctx, page };
}

async function st(page) {
  return page.evaluate(() => {
    const t = window.__tour.getTour();
    const s = window.__tour.getScene();
    const g = window.__scene.get();
    const c = g.camera;
    const ctl = window.__scene.controlsRef?.current ?? g.controls;
    return {
      phase: t.phase,
      beat: t.phase === "ended" ? "ended" : (t.beat?.id ?? "none"),
      settling: t.layoutSettling,
      mode: s.distanceMode,
      u: s.trackPosition,
      view: s.neoViewTarget,
      cam: [c.position.x, c.position.y, c.position.z],
      tgt: ctl ? [ctl.target.x, ctl.target.y, ctl.target.z] : [0, 0, 0],
    };
  });
}

async function settle(page, section, what, { quietMs = 1000, timeoutMs = 45_000 } = {}) {
  const start = Date.now();
  let last = null;
  let stillSince = Date.now();
  while (Date.now() - start < timeoutMs) {
    const s = await st(page);
    const key = [...s.cam, ...s.tgt, s.mode];
    if (last) {
      const moved = key.some((v, i) => Math.abs(v - last[i]) > 1e-4 * Math.max(1, Math.abs(last[i])));
      if (moved) stillSince = Date.now();
      else if (Date.now() - stillSince >= quietMs) return s;
    }
    last = key;
    await page.waitForTimeout(100);
  }
  check(section, `settle before ${what}`, false, `camera or layout still moving after ${timeoutMs} ms`);
  return st(page);
}

/**
 * Poll `read` until `ok(value)` holds or `timeoutMs` passes; return the last value. Swiftshader
 * draws this page at about 2 frames a second, so a fixed wait can fall between two frames.
 */
async function until(page, read, ok = Boolean, timeoutMs = 5000) {
  const start = Date.now();
  let value = await read();
  while (!ok(value) && Date.now() - start < timeoutMs) {
    await page.waitForTimeout(100);
    value = await read();
  }
  return value;
}
const sameAs = (id) => (pills) => pills.length === 1 && pills[0] === id;
const none = (pills) => pills.length === 0;

async function shot(page, name) {
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
  return `${name}.png`;
}

/** Every NEO marker's screen point, by projecting its object with the page's camera. */
async function markers(page) {
  return page.evaluate(() => {
    const g = window.__scene.get();
    const out = [];
    g.scene.traverse((o) => {
      const m = /^neo-(fx-[a-z]+-\d+)$/.exec(o.name);
      if (!m) return;
      const v = o.getWorldPosition(o.position.clone());
      v.project(g.camera);
      if (v.z < -1 || v.z > 1) return;
      const x = ((v.x + 1) / 2) * g.size.width;
      const y = ((1 - v.y) / 2) * g.size.height;
      if (x < 0 || y < 0 || x > g.size.width || y > g.size.height) return;
      out.push({ id: m[1], x, y });
    });
    return out;
  });
}

/** Earth's screen point (the origin). */
async function earthPoint(page) {
  return page.evaluate(() => {
    const g = window.__scene.get();
    const v = g.camera.position.clone().set(0, 0, 0).project(g.camera);
    return { x: ((v.x + 1) / 2) * g.size.width, y: ((1 - v.y) / 2) * g.size.height };
  });
}

/** Visible pills (not sr-only, displayed, with size). */
/** A NEO's pill is seen: shown, its name drawn in it, and on top at its centre. */
const pillSeen = (page, id) =>
  page.evaluate((nid) => {
    const b = document.querySelector(`[data-testid="neo-label-${nid}"]`);
    if (!b || b.classList.contains("sr-only")) return false;
    const r = b.getBoundingClientRect();
    if (r.width < 2) return false;
    // Its name in it, drawn: not an empty box.
    const name = b.querySelector(".font-medium");
    if (!name || !name.textContent.trim() || name.getBoundingClientRect().width < 2) return false;
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return Boolean(hit && (hit === b || b.contains(hit)));
  }, id);

async function visiblePills(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('[data-testid^="neo-label-"]')]
      .filter((b) => {
        const r = b.getBoundingClientRect();
        return getComputedStyle(b).display !== "none" && !b.classList.contains("sr-only") && r.width > 2;
      })
      .map((b) => b.getAttribute("data-testid").replace("neo-label-", "")),
  );
}

async function earthLabelShown(page) {
  return page.evaluate(() => {
    const el = document.querySelector('[data-testid="earth-pip-label"]');
    if (!el) return false;
    const cs = getComputedStyle(el);
    return cs.display !== "none" && cs.visibility !== "hidden" && el.getBoundingClientRect().width > 0;
  });
}

/** The page's HUD boxes that are on screen. */
async function hudBoxes(page) {
  return page.evaluate(() => {
    const pick = {
      title: "[data-title-card]",
      list: 'button[aria-controls="accessible-neo-list-drawer"]',
      line: '[data-testid="dim-line-row"]',
      compressed: '[data-testid="tour-compressed-label"]',
      card: '[data-testid="neo-view-hud"]',
      readoutFold: '[data-testid="dim-line-readout-fold"]',
      keyFold: '[data-testid="dim-line-key-fold"]',
      lightFold: '[data-testid="dim-line-light-fold"]:not([hidden])',
      moreFold: '[data-testid="dim-line-more-fold"]:not([hidden])',
      backTop: '[data-testid="neo-view-back-top"]',
    };
    const boxes = {};
    for (const [k, sel] of Object.entries(pick)) {
      const el = document.querySelector(sel);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      boxes[k] = { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom };
    }
    return boxes;
  });
}

function overlaps(boxes, skip = []) {
  const keys = Object.keys(boxes).filter((k) => !skip.includes(k));
  const hits = [];
  for (let i = 0; i < keys.length; i += 1) {
    for (let j = i + 1; j < keys.length; j += 1) {
      const a = boxes[keys[i]];
      const b = boxes[keys[j]];
      if (a.x0 < b.x1 - 0.5 && b.x0 < a.x1 - 0.5 && a.y0 < b.y1 - 0.5 && b.y0 < a.y1 - 0.5) {
        hits.push(`${keys[i]}×${keys[j]}`);
      }
    }
  }
  return hits;
}

/** Earth's drawn disc on screen (center and radius in CSS px). */
async function earthDisc(page) {
  return page.evaluate(() => {
    const g = window.__scene.get();
    const c = g.camera;
    const d = c.position.length();
    const fov = (c.fov * Math.PI) / 180;
    const r = (g.size.height / 2) * (Math.tan(Math.asin(Math.min(1, 1 / d))) / Math.tan(fov / 2));
    const v = c.position.clone().set(0, 0, 0).project(c);
    return { x: ((v.x + 1) / 2) * g.size.width, y: ((1 - v.y) / 2) * g.size.height, r };
  });
}

function boxTouchesDisc(b, disc) {
  const cx = Math.min(Math.max(disc.x, b.x0), b.x1);
  const cy = Math.min(Math.max(disc.y, b.y0), b.y1);
  return Math.hypot(cx - disc.x, cy - disc.y) < disc.r;
}

/** The Scene's background (`SCENE_COLORS.background`, #050814). */
const SCENE_BG = [5, 8, 20];
function luminance([r, g, b]) {
  const lin = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
/** WCAG contrast of a computed CSS color (alpha blended onto the Scene) against the Scene. */
function contrastOnScene(css) {
  const n = (css.match(/[\d.]+/g) ?? []).map(Number);
  const a = n.length >= 4 ? n[3] : 1;
  const rgb = [0, 1, 2].map((i) => n[i] * a + SCENE_BG[i] * (1 - a));
  const [hi, lo] = [luminance(rgb), luminance(SCENE_BG)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Every piece of text drawn on the line itself (not in a fold, which has its own panel), with
 * the boxes of its lines of text (a Range over the text node, so the words, not the button), its
 * color, and whether it is decorative (the dividers). A select counts by its box.
 */
async function lineTexts(page) {
  return page.evaluate(() => {
    const row = document.querySelector('[data-testid="dim-line-row"]');
    if (!row) return { items: [], vw: innerWidth, controls: [], badControls: [] };
    const inFold = (el) => Boolean(el.closest('[data-testid$="-fold"]'));
    const drawn = (r) => r.width > 1.5 && r.height > 1.5;
    const box = (r) => ({ x0: r.left, y0: r.top, x1: r.right, y1: r.bottom });
    const items = [];
    const walker = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = n.textContent.trim();
      const el = n.parentElement;
      // Not drawn: screen-reader-only text (clipped to 1 px, though its range still has boxes).
      if (!text || !el || inFold(el) || el.closest("select") || el.closest(".sr-only")) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      const rects = [...range.getClientRects()].filter(drawn).map(box);
      if (!rects.length) continue;
      items.push({
        text: text.slice(0, 28),
        rects,
        color: getComputedStyle(el).color,
        decorative: Boolean(el.closest('[aria-hidden="true"]')),
      });
    }
    for (const sel of row.querySelectorAll("select")) {
      if (inFold(sel)) continue;
      const r = sel.getBoundingClientRect();
      if (drawn(r)) items.push({ text: "select", rects: [box(r)], color: getComputedStyle(sel).color, decorative: false });
    }
    // Every control drawn on the line, and any aria-controls naming an id not in the page.
    const controls = [...row.querySelectorAll("button, select, input, label")]
      .filter((c) => !inFold(c) && drawn(c.getBoundingClientRect()))
      .map((c) => ({ id: c.getAttribute("data-testid") ?? c.textContent.trim().slice(0, 20), ...box(c.getBoundingClientRect()) }));
    const badControls = [...document.querySelectorAll("[data-dim-line] [aria-controls]")]
      .map((c) => c.getAttribute("aria-controls"))
      .filter((id) => !document.getElementById(id));
    return { items, vw: innerWidth, controls, badControls };
  });
}

/**
 * The line's text: no two pieces of text overlap (their words, not their boxes), nothing runs
 * off either edge, every control is inside the screen, every aria-controls names something in
 * the page, and (when `atRest`) every word meets WCAG AA (4.5:1) on the Scene.
 */
async function checkLineText(page, S, where, { atRest = true } = {}) {
  if (atRest) {
    await page.evaluate(() => document.activeElement?.blur());
    await page.mouse.move(2, 2);
  }
  const read = () => lineTexts(page);
  const t = atRest
    ? await until(page, read, (v) => v.items.every((i) => i.decorative || contrastOnScene(i.color) >= 4.5), 2000)
    : await read();
  const hits = [];
  for (let i = 0; i < t.items.length; i += 1) {
    for (let j = i + 1; j < t.items.length; j += 1) {
      for (const a of t.items[i].rects) {
        for (const b of t.items[j].rects) {
          if (a.x0 < b.x1 - 0.5 && b.x0 < a.x1 - 0.5 && a.y0 < b.y1 - 0.5 && b.y0 < a.y1 - 0.5) {
            hits.push(`"${t.items[i].text}"×"${t.items[j].text}"`);
          }
        }
      }
    }
  }
  check(S, `${where}: no two pieces of the line's text overlap`, hits.length === 0, [...new Set(hits)].join(", "));
  const off = t.items.filter((i) => i.rects.some((r) => r.x0 < -0.5 || r.x1 > t.vw + 0.5)).map((i) => i.text);
  check(S, `${where}: no text on the line runs off either edge`, off.length === 0, `${off.join(", ")} (width ${t.vw})`);
  const outside = t.controls.filter((c) => c.x0 < -0.5 || c.x1 > t.vw + 0.5).map((c) => c.id);
  check(S, `${where}: every control on the line is inside the screen`, outside.length === 0, outside.join(", "));
  check(S, `${where}: every aria-controls names an element in the page`, t.badControls.length === 0, t.badControls.join(", "));
  if (atRest) {
    const lit = await page.getAttribute('[data-testid="dim-line-row"]', "data-lit");
    check(S, `${where}: the line is at rest (not lit) while its contrast is read`, lit === "false", `data-lit ${lit}`);
    const low = t.items
      .filter((i) => !i.decorative)
      .map((i) => ({ text: i.text, ratio: contrastOnScene(i.color) }))
      .filter((i) => i.ratio < 4.5);
    const least = Math.min(...t.items.filter((i) => !i.decorative).map((i) => contrastOnScene(i.color)));
    check(S, `${where}: every word on the line at rest is at least 4.5:1 on the Scene`, low.length === 0, low.length ? low.map((i) => `${i.text} ${i.ratio.toFixed(2)}`).join(", ") : `least ${least.toFixed(2)}:1`);
  }
  return t;
}

/** The element with focus: its test id, whether it is drawn, and whether it is in the line. */
async function focusState(page) {
  return page.evaluate(() => {
    const a = document.activeElement;
    return {
      id: a?.getAttribute("data-testid") ?? a?.tagName ?? null,
      drawn: Boolean(a && a !== document.body && a.getClientRects().length > 0),
      inLine: Boolean(a?.closest("[data-dim-line]")),
      inLightFold: Boolean(a?.closest("#dim-line-light-fold")),
    };
  });
}

/** Every drawn control inside `selector` under 44 px tall (or, for a button or label, wide). */
async function smallTapAreas(page, selector) {
  return page.evaluate((sel) => {
    const root = document.querySelector(sel);
    if (!root) return [{ t: `${sel} not in the page`, h: 0, w: 0 }];
    return [...root.querySelectorAll("button, label, select, input[type=range]")]
      .filter((c) => c.getClientRects().length > 0 && !c.closest(".sr-only") && !c.classList.contains("sr-only"))
      .map((c) => {
        const r = c.getBoundingClientRect();
        const wide = c.matches("button, label");
        return { t: (c.getAttribute("data-testid") ?? c.textContent.trim()).slice(0, 24), h: Math.round(r.height), w: Math.round(r.width), small: r.height < 43.5 || (wide && r.width < 43.5) };
      })
      .filter((c) => c.small)
      .map(({ t, h, w }) => ({ t, h, w }));
  }, selector);
}

/**
 * Press a stop and wait until the camera is there (its track position, not a fixed time: the
 * move can start a frame or two after the press at 2 frames a second), then until it is still.
 */
async function goToStop(page, S, stop, press = clickTestId) {
  await press(page, `stop-${stop}`);
  const u = await page.evaluate((id) => window.__tour.getScene().track.trackStops.find((x) => x.id === id).trackPosition, stop);
  await until(page, () => st(page), (s) => Math.abs(s.u - u) < 0.01, 45_000);
  const s = await settle(page, S, `stop ${stop}`);
  return { s, u };
}

async function clickTestId(page, id) {
  await page.click(`[data-testid="${id}"]`);
}

async function endTourByBeats(page, section) {
  // Next four times, each at its beat, then beat 5 ends by itself.
  for (let i = 0; i < 4; i += 1) {
    await page.click('[data-testid="tour-next"]');
    await page.waitForTimeout(400);
  }
  const t0 = Date.now();
  await page.waitForFunction(() => window.__tour.getTour().phase === "ended", null, { timeout: 60_000 });
  info(section, `the tour ended ${Date.now() - t0} ms after the fourth Next (beat 5's own end)`);
}

async function lineState(page) {
  return page.evaluate(() => {
    const wrap = document.querySelector('[data-dim-line]');
    const row = document.querySelector('[data-testid="dim-line-row"]');
    return {
      present: Boolean(wrap),
      wrapOpacity: wrap ? Number(getComputedStyle(wrap).opacity) : null,
      wrapTransition: wrap ? getComputedStyle(wrap).transitionDuration : null,
      lit: row?.getAttribute("data-lit") ?? null,
      layout: wrap?.getAttribute("data-layout") ?? null,
      stopColor: document.querySelector('[data-testid="stop-earth"]')
        ? getComputedStyle(document.querySelector('[data-testid="stop-earth"]')).color
        : null,
      rowHeight: row ? row.getBoundingClientRect().height : null,
      rowTop: row ? row.getBoundingClientRect().top : null,
      buttons: row
        ? [...row.querySelectorAll("button, select, input")]
            .filter((b) => !b.closest("[hidden]"))
            .map((b) => b.textContent.trim() || b.getAttribute("data-testid"))
        : [],
      cards: {
        readout: Boolean(document.querySelector('[data-testid="track-readout"]:not([hidden] *)')),
        legend: Boolean(document.querySelector('[data-testid="scene-legend"]')),
        stopsColumn: Boolean(document.querySelector('[data-testid="hud-stops"]')),
        oldRestart: document.querySelectorAll('[data-testid="tour-restart"]').length,
      },
    };
  });
}

/** Free exploration at rest: no pill, no Earth label, no card. */
async function checkAtRest(page, S) {
  await page.mouse.move(2, 2);
  const pills = await until(page, () => visiblePills(page), none);
  check(S, "no NEO pill at rest", pills.length === 0, `visible: ${pills.join(", ") || "none"}`);
  check(S, "no Earth label at rest", !(await until(page, () => earthLabelShown(page), (v) => !v)));
  // The line's own fade (0.7 s) is over, and nothing lights it, before it is read at rest.
  const l = await until(page, () => lineState(page), (s) => s.lit === "false" && s.wrapOpacity === 1);
  check(S, "the dim line is there; no readout card, no legend, no stops column", l.present && !l.cards.readout && !l.cards.legend && !l.cards.stopsColumn, JSON.stringify(l.cards));
  check(S, "one Start the tour again, in the line", l.cards.oldRestart === 1);
  await checkLineText(page, S, "at rest");
  const rest = await lineState(page);
  info(S, `the line's layout: ${l.layout}; a stop's color at rest (nothing focused or hovered): ${rest.stopColor}`);
  return l;
}

const SECTIONS = {};

for (const fixture of ["far", "close"]) {
  SECTIONS[`desktop-${fixture}`] = async () => {
    const S = `desktop ${fixture}`;
    const { ctx, page } = await openPage({ size: "desktop", fixture });
    try {
      await endTourByBeats(page, S);
      // The line appearing: a frame in, then settled.
      const early = await lineState(page);
      info(S, `line just after the end: wrap opacity ${early.wrapOpacity}, transition ${early.wrapTransition}`);
      check(S, "the line fades in (a transition on its opacity)", early.wrapTransition !== "0s", early.wrapTransition);
      if (fixture === "far") info(S, `shot ${await shot(page, `desktop-${fixture}-1-line-appearing`)}`);
      await settle(page, S, "rest at Today");
      const l = await checkAtRest(page, S);
      check(S, "the line is quiet at rest (the light strip is not left open by the tour)", l.lit === "false", `data-lit ${l.lit}`);
      check(S, "the full line fits at 1280 px", l.layout === "full", l.layout);
      check(S, "the light strip is closed at rest", !(await page.isVisible('[data-testid="ruler-play"]')));
      info(S, `line controls: ${l.buttons.join(" · ")}`);
      const boxes = await hudBoxes(page);
      check(S, "no two HUD parts overlap at Today", overlaps(boxes).length === 0, overlaps(boxes).join(", "));
      info(S, `shot ${await shot(page, `desktop-${fixture}-2-today-at-rest`)}`);

      // Hover on the line: full brightness.
      await page.hover('[data-testid="dim-line-key"]');
      const lit = await until(page, () => lineState(page), (s) => s.stopColor === "rgb(226, 232, 240)");
      check(S, "the line comes to full brightness on hover (slate-200)", lit.stopColor === "rgb(226, 232, 240)", `a stop's color ${lit.stopColor}`);
      await page.mouse.move(2, 2);

      // Hover on a NEO: one clear of the line and the title card.
      const ms = await markers(page);
      info(S, `${ms.length} NEO markers on screen: ${ms.map((p) => `${p.id}@${p.x.toFixed(0)},${p.y.toFixed(0)}`).join(" ")}`);
      const m = ms.find((p) => p.y > 120 && p.y < 720);
      if (check(S, "a NEO marker is on screen to hover", Boolean(m))) {
        await page.mouse.move(m.x, m.y);
        const shown = await until(page, () => visiblePills(page), sameAs(m.id));
        check(S, "hovering a NEO shows its pill, and only its", sameAs(m.id)(shown), `hovered ${m.id}; visible ${shown.join(", ")}`);
        info(S, `shot ${await shot(page, `desktop-${fixture}-3-neo-hovered`)}`);
        // Move onto the pill: it stays.
        const pillBox = await page.locator(`[data-testid="neo-label-${m.id}"]`).boundingBox();
        if (pillBox) {
          await page.mouse.move(pillBox.x + pillBox.width / 2, pillBox.y + pillBox.height / 2, { steps: 6 });
          await page.waitForTimeout(1200);
          check(S, "the pill stays while the pointer moves onto it", (await visiblePills(page)).includes(m.id));
        }
        await page.mouse.move(2, 2);
        check(S, "the pill hides when the pointer leaves", none(await until(page, () => visiblePills(page), none)));
      }

      // Hover on Earth.
      const e = await earthPoint(page);
      // A NEO drawn within the 12 px hit radius of Earth's point is in front of it and is named
      // first (the close day's 0.3 lunar distance pass); Earth is then reached by its line stop.
      const inFront = (await markers(page)).find((p) => Math.hypot(p.x - e.x, p.y - e.y) <= 12);
      await page.mouse.move(e.x, e.y);
      if (inFront) {
        const shownFront = await until(page, () => visiblePills(page), sameAs(inFront.id));
        check(S, `hovering Earth's point names ${inFront.id}, drawn in front of Earth within the hit radius`, sameAs(inFront.id)(shownFront) && !(await earthLabelShown(page)), shownFront.join(", "));
      } else {
        check(S, "hovering Earth shows Earth's label", await until(page, () => earthLabelShown(page)));
      }
      info(S, `shot ${await shot(page, `desktop-${fixture}-4-earth-hovered`)}`);
      await page.mouse.move(2, 2);
      check(S, "Earth's label hides when the pointer leaves", !(await until(page, () => earthLabelShown(page), (v) => !v)));

      // Keyboard: Tab to a NEO marker, then to the Earth stop.
      await page.evaluate(() => document.activeElement?.blur());
      let focusedNeo = null;
      for (let i = 0; i < 40 && !focusedNeo; i += 1) {
        await page.keyboard.press("Tab");
        focusedNeo = await page.evaluate(() => {
          const id = document.activeElement?.getAttribute("data-testid") ?? "";
          return id.startsWith("neo-label-") ? id.replace("neo-label-", "") : null;
        });
      }
      if (check(S, "Tab reaches a NEO marker", focusedNeo !== null)) {
        const shown = await until(page, () => visiblePills(page), sameAs(focusedNeo));
        check(S, "the focused NEO shows its pill, and only its", sameAs(focusedNeo)(shown), `focused ${focusedNeo}; visible ${shown.join(", ")}`);
        info(S, `shot ${await shot(page, `desktop-${fixture}-5-neo-focused`)}`);
      }
      const order = [];
      for (let i = 0; i < 40; i += 1) {
        await page.keyboard.press("Tab");
        const now = await page.evaluate(() => {
          const a = document.activeElement;
          if (!a?.closest("[data-dim-line]")) return null;
          return a.getAttribute("data-testid") ?? a.textContent.trim();
        });
        if (now && !order.includes(now)) order.push(now);
        if (now === "stop-earth") {
          check(S, "the Earth stop focused shows Earth's label", await until(page, () => earthLabelShown(page)));
          check(S, "no NEO pill while the Earth stop has focus", none(await until(page, () => visiblePills(page), none)));
          info(S, `shot ${await shot(page, `desktop-${fixture}-5b-earth-stop-focused`)}`);
        }
        if (now === "tour-restart") break;
      }
      info(S, `Tab order in the line: ${order.join(" → ")}`);
      check(S, "Tab reaches every control in the line, ending at Start the tour again", order[0] === "stop-earth" && order.at(-1) === "tour-restart" && order.length >= 8, order.join(","));
      await page.evaluate(() => document.activeElement?.blur());

      // Each control once.
      await clickTestId(page, "dim-line-readout");
      await page.waitForTimeout(300);
      const readout = await page.evaluate(() => document.querySelector('[data-testid="dim-line-readout-fold"]')?.textContent ?? "");
      check(S, "Distance from Earth opens the readout: distance, light line, Closest today", /Distance from Earth to your view/.test(readout) && /km/.test(readout) && /Closest today/.test(readout), readout.slice(0, 160));
      check(S, "no overlap with the readout open", overlaps(await hudBoxes(page)).length === 0, overlaps(await hudBoxes(page)).join(", "));
      const spill = await page.evaluate(() => {
        const card = document.querySelector('[data-testid="track-readout"]');
        if (!card) return "no card";
        const box = card.getBoundingClientRect();
        return [...card.querySelectorAll("*")].filter((el) => el.getBoundingClientRect().right > box.right + 0.5).map((el) => el.textContent.slice(0, 30));
      });
      check(S, "nothing in the readout runs past its card", Array.isArray(spill) && spill.length === 0, JSON.stringify(spill));
      info(S, `shot ${await shot(page, `desktop-${fixture}-6-numbers-summoned-readout`)}`);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(200);
      check(S, "Esc closes the fold", !(await page.$('[data-testid="dim-line-readout-fold"]')));
      const afterEsc = await until(page, () => focusState(page), (f) => f.id === "dim-line-readout");
      check(S, "Esc returns focus to the fold's button", afterEsc.id === "dim-line-readout" && afterEsc.drawn, JSON.stringify(afterEsc));

      await clickTestId(page, "dim-line-key");
      await page.waitForTimeout(300);
      const key = await page.evaluate(() => document.querySelector('[data-testid="dim-line-key-fold"]')?.textContent ?? "");
      check(S, "Key opens the legend: layout line, trails, Moon's orbit, Potentially hazardous", /Distances|proportion|compressed/i.test(key) && /trail/i.test(key) && /Moon's orbit/.test(key) && /Potentially hazardous/.test(key), key.slice(0, 160));
      info(S, `shot ${await shot(page, `desktop-${fixture}-7-key`)}`);
      await clickTestId(page, "dim-line-key");

      await clickTestId(page, "dim-line-light");
      await page.waitForTimeout(300);
      check(S, "Light speed opens the ruler's controls", await page.isVisible('[data-testid="ruler-play"]'));
      await clickTestId(page, "ruler-play");
      await page.waitForTimeout(1500);
      const ruler = await page.evaluate(() => document.querySelector('[data-testid="ruler-clock"]')?.textContent ?? "");
      check(S, "the light run plays, its clock naming the rate", /x/.test(ruler), ruler);
      info(S, `shot ${await shot(page, `desktop-${fixture}-8-light-run`)}`);
      // Pause with the strip's own button; the strip stays open (light time traveled), naming the rate.
      await clickTestId(page, "ruler-play");
      const paused = await until(page, () => page.evaluate(() => document.querySelector('[data-testid="ruler-play"]')?.textContent ?? ""), (t) => /Run|Resume|Play/i.test(t));
      check(S, "the light run pauses, and its strip stays with the clock", /Run|Resume|Play/i.test(paused) && (await page.isVisible('[data-testid="ruler-clock"]')), paused);
      const expanded = await page.getAttribute('[data-testid="dim-line-light"]', "aria-expanded");
      check(S, "Light speed says it is expanded while its strip shows", expanded === "true", `aria-expanded ${expanded}`);
      // One panel above the line at a time. Key pressed while the strip is held: the press also
      // stops the light run (spec Slice 10, rule 1: any press outside the ruler), so the Key shows
      // alone; the rule for a strip still held is in DimLine.test.tsx ("one panel above the line").
      await clickTestId(page, "dim-line-key");
      await page.waitForTimeout(400);
      const both = await hudBoxes(page);
      const lightNow = await page.getAttribute('[data-testid="dim-line-light"]', "aria-expanded");
      check(S, "Key pressed while the light strip is held: the Key alone above the line, Light speed collapsed", Boolean(both.keyFold) && !both.lightFold && lightNow === "false" && overlaps(both).length === 0, `key ${Boolean(both.keyFold)} strip ${Boolean(both.lightFold)} light aria-expanded ${lightNow} ${overlaps(both).join(", ")}`);
      await clickTestId(page, "dim-line-key");
      await page.mouse.click(5, 400);
      await page.waitForTimeout(300);

      // Distances, at Today: the light run above carried the camera out from Earth (it starts
      // there), and the compressed view between Earth and the Moon's orbit has no NEO in frame.
      await goToStop(page, S, "today");
      const compressedLabel = await page.$('[data-testid="distance-mode-compressed"]');
      if (compressedLabel) {
        await page.click('label[for="' + (await compressedLabel.getAttribute("id")) + '"]');
        const lbl = await until(page, () => page.isVisible('[data-testid="tour-compressed-label"]'));
        await settle(page, S, "the compressed view");
        check(S, "Compressed draws the compressed view, labeled", lbl);
        const where = await st(page);
        const stopsU = await page.evaluate(() => window.__tour.getScene().track.trackStops.map((x) => `${x.id}@${x.trackPosition.toFixed(3)}`).join(" "));
        const projected = await page.evaluate(() => {
          const g = window.__scene.get();
          const all = [];
          g.scene.traverse((o) => {
            const m = /^neo-(fx-[a-z]+-\d+)$/.exec(o.name);
            if (!m) return;
            const v = o.getWorldPosition(o.position.clone()).project(g.camera);
            all.push(`${m[1]}@${(((v.x + 1) / 2) * g.size.width).toFixed(0)},${(((1 - v.y) / 2) * g.size.height).toFixed(0)}${v.z > 1 ? " behind" : ""}`);
          });
          return all.join(" ");
        });
        info(S, `compressed view: camera at u ${where.u.toFixed(3)} (stops ${stopsU}), mode ${where.mode}; every NEO projects to ${projected}`);
        const cm = await markers(page);
        check(S, "the compressed view's shot has NEO markers on screen", cm.length > 0, `${cm.length} markers: ${cm.map((p) => `${p.id}@${p.x.toFixed(0)},${p.y.toFixed(0)}`).join(" ")}`);
        info(S, `shot ${await shot(page, `desktop-${fixture}-9-compressed`)}`);
        const trueInput = await page.$('[data-testid="distance-mode-true"]');
        await page.click('label[for="' + (await trueInput.getAttribute("id")) + '"]');
        check(S, "True takes the label away once the picture is true", !(await until(page, () => page.isVisible('[data-testid="tour-compressed-label"]'), (v) => !v, 15_000)));
      } else {
        check(S, "the distance control is in the line at Today", false);
      }

      // Stops: Earth stop (distance control gives way to its note).
      await goToStop(page, S, "earth");
      const atEarth = await page.evaluate(() => ({
        control: !document.querySelector('[data-testid="distance-mode-control"]')?.closest("[hidden]") && Boolean(document.querySelector('[data-testid="distance-mode-control"]')),
        note: document.querySelector('[data-testid="dim-line-true-only-note"]')?.textContent ?? null,
      }));
      check(S, "at the Earth stop the distance control gives way to its note", !atEarth.control && /true proportion/.test(atEarth.note ?? ""), JSON.stringify(atEarth));
      // Clicked, the Earth stop keeps focus, but not keyboard focus: Earth's label does not show.
      await page.mouse.move(2, 2);
      await page.waitForTimeout(800);
      const clickedFocus = await focusState(page);
      check(S, "a click on the Earth stop (focus left on it, not by keyboard) does not show Earth's label", !(await earthLabelShown(page)), `focus ${clickedFocus.id}`);
      await checkLineText(page, S, "at the Earth stop, with the note");
      const disc = await earthDisc(page);
      const eb = await hudBoxes(page);
      const touching = Object.entries(eb).filter(([, b]) => boxTouchesDisc(b, disc)).map(([k]) => k);
      check(S, "at the Earth stop nothing touches Earth's disc", touching.length === 0, `disc r ${disc.r.toFixed(0)} at ${disc.x.toFixed(0)},${disc.y.toFixed(0)}; touching: ${touching.join(", ") || "none"}`);
      info(S, `shot ${await shot(page, `desktop-${fixture}-10-earth-stop`)}`);
      for (const stop of ["moon", "nearest", "today"]) {
        if (!(await page.$(`[data-testid="stop-${stop}"]`))) continue;
        const { s, u } = await goToStop(page, S, stop);
        check(S, `stop ${stop} moves the camera there`, Math.abs(s.u - u) < 0.01, `u ${s.u.toFixed(3)} vs ${u.toFixed(3)}`);
      }

      // View from a NEO, chosen by keyboard: focus moves to the view's card.
      await page.focus('[data-testid="neo-picker"]');
      await page.selectOption('[data-testid="neo-picker"]', { index: 1 });
      const v = await settle(page, S, "a NEO view");
      check(S, "View from a NEO enters a NEO view", v.view !== null, `view ${v.view}`);
      const viewFocus = await until(page, () => page.evaluate(() => { const a = document.activeElement; return { id: a?.getAttribute("data-testid"), inCard: Boolean(a?.closest('[data-testid="neo-view-hud"]')) }; }), (f) => f.inCard, 5000);
      check(S, "after choosing a NEO, focus is in the view's card", viewFocus.inCard, JSON.stringify(viewFocus));
      const lv = await lineState(page);
      check(S, "at a NEO view: no light run and no picker in the line", !lv.buttons.includes("Light speed") && !lv.buttons.includes("neo-picker"), lv.buttons.join(" · "));
      const vb = await hudBoxes(page);
      check(S, "at a NEO view: the card and the line do not overlap", Boolean(vb.card) && overlaps(vb).length === 0, overlaps(vb).join(", "));
      check(S, "at a NEO view: no NEO pill and no Earth label", (await visiblePills(page)).length === 0 && !(await earthLabelShown(page)));
      info(S, `shot ${await shot(page, `desktop-${fixture}-11-neo-view`)}`);
      await clickTestId(page, "neo-view-back");
      await settle(page, S, "back to Earth");

      // Click a NEO: its panel (numbers summoned).
      await goToStop(page, S, "today");
      const m2 = (await markers(page)).find((p) => p.y > 120 && p.y < 720);
      if (m2) {
        await page.mouse.click(m2.x, m2.y);
        const panel = await until(page, () => page.evaluate(() => document.querySelector('[data-testid="neo-panel"]')?.textContent?.slice(0, 200) ?? ""), (t) => t.length > 0);
        check(S, "a click on a NEO's marker opens its panel", /Miss distance/i.test(panel), panel.slice(0, 120));
        info(S, `shot ${await shot(page, `desktop-${fixture}-12-neo-panel`)}`);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(400);
      }

      // Start the tour again.
      await clickTestId(page, "tour-restart");
      await page.waitForTimeout(600);
      const r = await st(page);
      check(S, "Start the tour again returns to beat 1", r.beat === "intro", r.beat);
      check(S, "the line is gone while the tour runs", !(await page.$('[data-dim-line]')));
      const focus = await page.evaluate(() => document.activeElement?.getAttribute("data-testid"));
      check(S, "focus goes to Skip", focus === "tour-skip", focus);
    } finally {
      await ctx.close();
    }
  };

  SECTIONS[`phone-${fixture}`] = async () => {
    const S = `phone ${fixture}`;
    const { ctx, page } = await openPage({ size: "phone", fixture });
    try {
      await page.click('[data-testid="tour-skip"]');
      await page.waitForFunction(() => window.__tour.getTour().phase === "ended", null, { timeout: 20_000 });
      // Skip moves focus to something drawn: More (Start the tour again is folded inside it).
      // Waits for focus to be drawn too, as the width sections do: in the frame focus first enters
      // the line it can still be on Start the tour again, folded into More (guided-tour 15's run).
      const skipFocus = await until(page, () => focusState(page), (f) => f.inLine && f.drawn, 3000);
      check(S, "after Skip, focus is on something drawn in the line (More)", skipFocus.drawn && skipFocus.id === "dim-line-more", JSON.stringify(skipFocus));
      await settle(page, S, "rest at Today");
      await page.waitForTimeout(800);
      const l = await checkAtRest(page, S);
      check(S, "the line is compact on the phone", l.layout === "compact", l.layout);
      info(S, `line controls: ${l.buttons.join(" · ")}`);
      const boxes = await hudBoxes(page);
      check(S, "no two HUD parts overlap at Today", overlaps(boxes).length === 0, overlaps(boxes).join(", "));
      const tops = Object.values(boxes).filter((b) => b.y0 > 400);
      const hudHeight = tops.length ? 844 - Math.min(...tops.map((b) => b.y0)) : 0;
      info(S, `HUD height at Today, from the bottom edge: ${hudHeight.toFixed(0)} px (the line's row ${l.rowHeight?.toFixed(0)} px)`);
      const tapAreas = await page.evaluate(() =>
        [...document.querySelectorAll('[data-testid="dim-line-row"] button')]
          .filter((b) => !b.closest("[hidden]"))
          .map((b) => ({ t: b.textContent.trim(), h: b.getBoundingClientRect().height, w: b.getBoundingClientRect().width })),
      );
      check(S, "every button on the line has a 44 px tap area", tapAreas.every((b) => b.h >= 44 && b.w >= 44), JSON.stringify(tapAreas));
      info(S, `shot ${await shot(page, `phone-${fixture}-1-today-at-rest`)}`);

      // A tap on a NEO opens its panel and shows that NEO's pill (only it: the panel's NEO, which is
      // the Scene's pick, front-most hit area first, so not always the nearest marker centre);
      // closing the panel (its close button, or its backdrop) leaves that pill seen, with its name,
      // not covered; the next tap elsewhere hides it. Every NEO on screen, alternating the two ways.
      const ms = (await markers(page)).filter((p) => p.y < 760 && p.y > 120);
      if (check(S, "NEO markers on screen to tap", ms.length > 0, ms.map((p) => p.id).join(", "))) {
        for (const [i, m] of ms.entries()) {
          const how = i % 2 === 0 ? "its close button" : "its backdrop";
          await page.touchscreen.tap(m.x, m.y);
          const panel = await until(page, () => page.isVisible('[data-testid="neo-panel"]'), Boolean, 3000);
          const pid = panel ? await page.getAttribute('[data-testid="neo-panel"]', "data-neo-id") : null;
          const shown = await until(page, () => visiblePills(page), sameAs(pid));
          if (pid !== m.id) info(S, `${m.id}: the tap at its marker centre opened ${pid}'s panel (the Scene's pick: ${pid}'s hit area is in front there)`);
          if (i === 0) info(S, `shot ${await shot(page, `phone-${fixture}-2-neo-tapped`)}`);
          let landsOn = "no panel opened";
          if (panel) {
            if (how === "its close button") {
              landsOn = "neo-panel-close";
              await page.tap('[data-testid="neo-panel-close"]');
            } else {
              // Above the sheet, where the title card is drawn: the backdrop lies over it.
              const tc = await page.locator("[data-title-card]").boundingBox();
              landsOn = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.getAttribute("data-testid") ?? "?", { x: tc.x + 20, y: tc.y + 12 });
              await page.touchscreen.tap(tc.x + 20, tc.y + 12);
            }
            await until(page, () => page.isVisible('[data-testid="neo-panel"]'), (v) => !v);
          }
          const seen = await until(page, () => pillSeen(page, pid), Boolean, 5000);
          const covered = seen
            ? ""
            : await page.evaluate((nid) => {
                const b = document.querySelector(`[data-testid="neo-label-${nid}"]`);
                if (!b) return "no pill";
                const r = b.getBoundingClientRect();
                const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
                return `pill at ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)} classes "${b.className.slice(0, 60)}"; on top: ${hit ? hit.tagName.toLowerCase() + (hit.getAttribute("data-testid") ? `[${hit.getAttribute("data-testid")}]` : "") : "nothing"}`;
              }, pid);
          check(S, `${m.id}: a tap opens a NEO's panel and shows that NEO's pill (only it); the panel closed by ${how}, the pill is seen, not covered`, panel && sameAs(pid)(shown) && seen, `panel for ${pid}; visible after the tap: ${shown.join(", ")}; closed by a tap on ${landsOn}; seen ${seen} ${covered}`);
          if (i === 0) info(S, `shot ${await shot(page, `phone-${fixture}-3-pill-seen-after-close`)}`);
          await page.touchscreen.tap(30, 300);
          const after = await until(page, () => visiblePills(page), none);
          check(S, `${m.id}: the next tap elsewhere hides it`, none(after), after.join(", "));
        }
      }
      // A tap on Earth, then a tap on each thing off the Scene: a stop, More, the title card.
      const e = await earthPoint(page);
      for (const [what, tapOff] of [
        ["empty space", () => page.touchscreen.tap(30, 300)],
        ["the current stop", () => page.tap('[data-testid="stop-today"]')],
        ["More", () => page.tap('[data-testid="dim-line-more"]')],
        ["the title card", () => page.tap("[data-title-card]", { position: { x: 20, y: 12 } })],
      ]) {
        await page.touchscreen.tap(e.x, e.y);
        check(S, `a tap on Earth shows Earth's label (before a tap on ${what})`, await until(page, () => earthLabelShown(page)));
        await tapOff();
        check(S, `a tap on ${what} hides Earth's label`, !(await until(page, () => earthLabelShown(page), (v) => !v)));
        if (what === "More") await page.tap('[data-testid="dim-line-more"]');
      }
      await page.waitForTimeout(300);

      // More: one tap shows the numbers (the readout and the Key), then the controls.
      await page.tap('[data-testid="dim-line-more"]');
      await page.waitForTimeout(500);
      const more = await page.evaluate(() => document.querySelector('[data-testid="dim-line-more-fold"]')?.innerText ?? "");
      // The readout's own rule: in the compressed view it names the compression, not a distance
      // the picture does not show; in the true view, km and the light line.
      const compressedNow = (await st(page)).mode > 0;
      const readoutNumbers = compressedNow
        ? /Distances compressed/.test(more)
        : /km/.test(more) && /Light from Earth takes/.test(more);
      check(S, `one tap (More) shows the distance from Earth (${compressedNow ? "compressed view: the compression named" : "true view: km and the light line"}) and Closest today`, /Distance from Earth to your view/.test(more) && readoutNumbers && /Closest today/.test(more), more.replaceAll("\n", " / ").slice(0, 240));
      check(S, "the same tap shows every legend line: layout, trails, Moon's orbit, Potentially hazardous", /trail/i.test(more) && /Moon's orbit/.test(more) && /Potentially hazardous/.test(more) && /proportion|compressed/i.test(more));
      check(S, "More then holds Light speed, Distances, View from a NEO, Start the tour again", /Light speed/.test(more) && /Distances/.test(more) && /Start the tour again/.test(more) && (await page.isVisible('[data-testid="neo-picker"]')));
      const mb = await hudBoxes(page);
      check(S, "More fits the phone (both edges and the top) and overlaps nothing", mb.moreFold && mb.moreFold.x0 >= 0 && mb.moreFold.x1 <= 390 && mb.moreFold.y0 >= 0 && overlaps(mb).length === 0, `${JSON.stringify(mb.moreFold)} ${overlaps(mb).join(", ")}`);
      const moreTaps = await smallTapAreas(page, '[data-testid="dim-line-more-fold"]');
      check(S, "every control in More has a 44 px tap area (tall, and buttons and labels wide)", moreTaps.length === 0, JSON.stringify(moreTaps));
      info(S, `shot ${await shot(page, `phone-${fixture}-4-more-numbers-one-tap`)}`);
      await page.evaluate(() => document.querySelector('[data-testid="dim-line-more-fold"]').scrollTo(0, 10_000));
      info(S, `shot ${await shot(page, `phone-${fixture}-5-more-controls`)}`);

      // Light speed from inside More: More closes around it, the strip opens, focus moves in.
      await page.tap('[data-testid="dim-line-light"]');
      const lightFocus = await until(page, () => focusState(page), (f) => f.inLightFold, 3000);
      const ls = await page.evaluate(() => ({
        strip: document.querySelector('[data-testid="ruler-play"]')?.getClientRects().length > 0,
        moreOpen: document.querySelector('[data-testid="dim-line-more"]')?.getAttribute("aria-expanded"),
      }));
      check(S, "Light speed in More opens the strip, closes More, and moves focus into the strip", ls.strip && ls.moreOpen === "false" && lightFocus.inLightFold && lightFocus.drawn, `${JSON.stringify(ls)} focus ${JSON.stringify(lightFocus)}`);
      const lb = await hudBoxes(page);
      check(S, "the light strip fits the phone and overlaps nothing", lb.lightFold && lb.lightFold.x0 >= 0 && lb.lightFold.x1 <= 390 && overlaps(lb).length === 0, `${JSON.stringify(lb.lightFold)} ${overlaps(lb).join(", ")}`);
      const stripTaps = await smallTapAreas(page, '[data-testid="dim-line-light-fold"]');
      check(S, "the light strip's buttons are 44 px", stripTaps.length === 0, JSON.stringify(stripTaps));
      info(S, `shot ${await shot(page, `phone-${fixture}-5a-light-strip`)}`);
      await page.touchscreen.tap(30, 300);
      await page.waitForTimeout(300);

      // The Earth stop: the line and its note clear of Earth's disc.
      await goToStop(page, S, "earth", (pg, id) => pg.tap(`[data-testid="${id}"]`));
      await page.waitForTimeout(800);
      check(S, "a tap on the Earth stop (focus left on it) does not show Earth's label", !(await earthLabelShown(page)), JSON.stringify(await focusState(page)));
      await checkLineText(page, S, "at the Earth stop, with the note");
      const disc = await earthDisc(page);
      const eb = await hudBoxes(page);
      const touching = Object.entries(eb).filter(([, b]) => boxTouchesDisc(b, disc)).map(([k]) => k);
      check(S, "at the Earth stop nothing touches Earth's disc", touching.length === 0, `disc r ${disc.r.toFixed(0)} at ${disc.x.toFixed(0)},${disc.y.toFixed(0)}; touching: ${touching.join(", ") || "none"}`);
      check(S, "at the Earth stop no two HUD parts overlap", overlaps(eb).length === 0, overlaps(eb).join(", "));
      info(S, `shot ${await shot(page, `phone-${fixture}-5b-earth-stop`)}`);
      await goToStop(page, S, "today", (pg, id) => pg.tap(`[data-testid="${id}"]`));

      // A NEO view.
      await page.tap('[data-testid="dim-line-more"]');
      await page.focus('[data-testid="neo-picker"]');
      await page.selectOption('[data-testid="neo-picker"]', { index: 1 });
      const v = await settle(page, S, "a NEO view");
      check(S, "View from a NEO enters a NEO view", v.view !== null);
      const viewFocus = await until(page, () => page.evaluate(() => { const a = document.activeElement; return { id: a?.getAttribute("data-testid"), inCard: Boolean(a?.closest('[data-testid="neo-view-hud"]')) }; }), (f) => f.inCard, 5000);
      check(S, "after choosing a NEO in More, focus is in the view's card (More closed around the picker)", viewFocus.inCard, JSON.stringify(viewFocus));
      const vb = await hudBoxes(page);
      check(S, "at a NEO view: no two HUD parts overlap", overlaps(vb).length === 0, overlaps(vb).join(", "));
      info(S, `shot ${await shot(page, `phone-${fixture}-6-neo-view`)}`);
    } finally {
      await ctx.close();
    }
  };
}

// Between the phone and the wide desktop: the line folds by whether it fits (S2), never off an
// edge, never two words on top of each other.
for (const width of [800, 1024, 1150]) {
  for (const fixture of ["far", "close"]) {
    SECTIONS[`width-${width}-${fixture}`] = async () => {
      const S = `${width} px ${fixture}`;
      const { ctx, page } = await openPage({ size: `w${width}`, fixture });
      try {
        await page.click('[data-testid="tour-skip"]');
        await page.waitForFunction(() => window.__tour.getTour().phase === "ended", null, { timeout: 20_000 });
        const skipFocus = await until(page, () => focusState(page), (f) => f.inLine && f.drawn, 3000);
        check(S, "after Skip, focus is on something drawn in the line", skipFocus.inLine && skipFocus.drawn, JSON.stringify(skipFocus));
        await settle(page, S, "rest at Today");
        // The line settles its layout once measured; give the fit a moment.
        await page.waitForTimeout(800);
        const afterFit = await focusState(page);
        check(S, "once the line has settled its layout, focus is still on something drawn in it", afterFit.inLine && afterFit.drawn, JSON.stringify(afterFit));
        const l = await checkAtRest(page, S);
        info(S, `line controls: ${l.buttons.join(" · ")}`);
        const boxes = await hudBoxes(page);
        check(S, "no two HUD parts overlap at Today", overlaps(boxes).length === 0, overlaps(boxes).join(", "));
        info(S, `shot ${await shot(page, `w${width}-${fixture}-1-today-at-rest`)}`);
        // The reviewers' cases: the full line fits here at Today (far 990 px, close 1075 px).
        if ((width === 1024 && fixture === "far") || (width === 1150 && fixture === "close")) {
          check(S, "the full line fits at Today here", l.layout === "full", l.layout);
        }
        if (l.layout === "compact") {
          const taps = await page.evaluate(() =>
            [...document.querySelectorAll('[data-testid="dim-line-row"] button')]
              .filter((b) => b.getClientRects().length > 0 && !b.closest('[data-testid$="-fold"]'))
              .map((b) => ({ t: b.textContent.trim(), h: b.getBoundingClientRect().height, w: b.getBoundingClientRect().width }))
              .filter((b) => b.h < 44 || b.w < 44),
          );
          check(S, "the compact line: every button has a 44 px tap area", taps.length === 0, JSON.stringify(taps));
          await clickTestId(page, "dim-line-more");
          await page.waitForTimeout(400);
          const more = await page.evaluate(() => document.querySelector('[data-testid="dim-line-more-fold"]')?.innerText ?? "");
          check(S, "one press of More shows the distance from Earth, Closest today and the Key", /Distance from Earth to your view/.test(more) && /Closest today/.test(more) && /Moon's orbit/.test(more));
          const mb = await hudBoxes(page);
          check(S, "More fits the screen and overlaps nothing", mb.moreFold && mb.moreFold.x0 >= 0 && mb.moreFold.x1 <= width && mb.moreFold.y0 >= 0 && overlaps(mb).length === 0, `${JSON.stringify(mb.moreFold)} ${overlaps(mb).join(", ")}`);
          info(S, `shot ${await shot(page, `w${width}-${fixture}-2-more`)}`);
          const moreSmall = await smallTapAreas(page, '[data-testid="dim-line-more-fold"]');
          check(S, "every control in More is 44 px tall (and buttons and labels 44 px wide)", moreSmall.length === 0, JSON.stringify(moreSmall));
          await page.keyboard.press("Escape");
          const back = await until(page, () => focusState(page), (f) => f.id === "dim-line-more");
          check(S, "Esc closes More and returns focus to it", back.id === "dim-line-more" && back.drawn, JSON.stringify(back));
          // Light speed from More: the strip's buttons are 44 px too.
          await clickTestId(page, "dim-line-more");
          await clickTestId(page, "dim-line-light");
          await until(page, () => page.isVisible('[data-testid="ruler-play"]'));
          const stripSmall = await smallTapAreas(page, '[data-testid="dim-line-light-fold"]');
          check(S, "the light strip's buttons are 44 px", stripSmall.length === 0, JSON.stringify(stripSmall));
          await page.mouse.click(5, 400);
        } else {
          for (const [button, fold] of [
            ["dim-line-readout", "readoutFold"],
            ["dim-line-key", "keyFold"],
            ["dim-line-light", "lightFold"],
          ]) {
            await clickTestId(page, button);
            await page.waitForTimeout(400);
            const fb = await hudBoxes(page);
            check(S, `${button.replace("dim-line-", "")}: its fold fits the screen and overlaps nothing`, fb[fold] && fb[fold].x0 >= 0 && fb[fold].x1 <= width && overlaps(fb).length === 0, `${JSON.stringify(fb[fold])} ${overlaps(fb).join(", ")}`);
            if (button === "dim-line-readout") info(S, `shot ${await shot(page, `w${width}-${fixture}-2-readout`)}`);
            if (button === "dim-line-light") {
              const stripSmall = await smallTapAreas(page, '[data-testid="dim-line-light-fold"]');
              check(S, "the light strip's buttons are 44 px", stripSmall.length === 0, JSON.stringify(stripSmall));
            }
            await clickTestId(page, button);
            await page.waitForTimeout(300);
          }
        }
        // The Earth stop: the note in place of the distance control.
        await page.mouse.click(5, 400);
        await goToStop(page, S, "earth");
        await checkLineText(page, S, "at the Earth stop, with the note");
        const atEarth = await lineState(page);
        info(S, `the line's layout at the Earth stop: ${atEarth.layout}`);
        info(S, `shot ${await shot(page, `w${width}-${fixture}-3-earth-stop`)}`);
        // Back at Today the line takes Today's own layout again (the note's extra width at the
        // Earth stop is not remembered for Today).
        await goToStop(page, S, "today");
        const again = await until(page, () => lineState(page), (x) => x.layout === l.layout, 5000);
        check(S, `back at Today the line is ${l.layout} again, as when it first came to rest there`, again.layout === l.layout, `at rest ${l.layout}; at the Earth stop ${atEarth.layout}; back at Today ${again.layout}`);
        await checkLineText(page, S, "back at Today");
        info(S, `shot ${await shot(page, `w${width}-${fixture}-4-today-again`)}`);
      } finally {
        await ctx.close();
      }
    };
  }
}

// The window widened from a phone's width (a phone turned, a window dragged wider), and narrowed
// again: the measured width decides both ways.
SECTIONS["resize"] = async () => {
  const S = "resize 390 → 1280 → 390";
  const { ctx, page } = await openPage({ size: "w390", fixture: "far" });
  try {
    await page.click('[data-testid="tour-skip"]');
    await page.waitForFunction(() => window.__tour.getTour().phase === "ended", null, { timeout: 20_000 });
    await settle(page, S, "rest at Today");
    const narrow = await until(page, () => lineState(page), (x) => x.layout === "compact");
    check(S, "at 390 px the line is compact", narrow.layout === "compact", narrow.layout);
    await page.setViewportSize({ width: 1280, height: 800 });
    const wide = await until(page, () => lineState(page), (x) => x.layout === "full", 10_000);
    check(S, "widened to 1280 px, the full line comes back", wide.layout === "full", wide.layout);
    await checkLineText(page, S, "at 1280 px");
    info(S, `shot ${await shot(page, "resize-1-widened")}`);
    await page.setViewportSize({ width: 390, height: 844 });
    const again = await until(page, () => lineState(page), (x) => x.layout === "compact", 10_000);
    check(S, "narrowed to 390 px again, it folds again", again.layout === "compact", again.layout);
    await checkLineText(page, S, "back at 390 px");
  } finally {
    await ctx.close();
  }
};

// Round 4: the open control is never mounted again by the line's measuring, and focus stays on it.
// Each control is tagged in the page (a property on its element); "the same element" means the
// tag is still there, so a control mounted again fails even when focus lands on its new copy.
async function tagFocused(page) {
  return page.evaluate(() => {
    const el = document.activeElement;
    if (el) el.__round4 = true;
    return el?.getAttribute("data-testid") ?? el?.tagName ?? null;
  });
}
async function focusedTagged(page) {
  return page.evaluate(() => {
    const el = document.activeElement;
    return { id: el?.getAttribute("data-testid") ?? el?.tagName ?? null, same: Boolean(el && el.__round4) };
  });
}
async function rulerRunning(page) {
  return page.evaluate(() => document.querySelector('[data-testid="ruler-play"]')?.getAttribute("aria-pressed") === "true");
}

for (const size of ["w390", "w800"]) {
  SECTIONS[`light-run-keys-${size}`] = async () => {
    const S = `light run by keys, ${size.slice(1)} px far`;
    const { ctx, page } = await openPage({ size, fixture: "far" });
    try {
      await page.click('[data-testid="tour-skip"]');
      await page.waitForFunction(() => window.__tour.getTour().phase === "ended", null, { timeout: 20_000 });
      await settle(page, S, "rest at Today");
      const l = await until(page, () => lineState(page), (x) => x.layout === "compact");
      check(S, "the line is folded here", l.layout === "compact", l.layout);
      // Keyboard only: More, then Light speed, then Enter on Run at light speed.
      await page.focus('[data-testid="dim-line-more"]');
      await page.keyboard.press("Enter");
      await until(page, () => page.isVisible('[data-testid="dim-line-light"]'), Boolean);
      await page.focus('[data-testid="dim-line-light"]');
      await page.keyboard.press("Enter");
      const inStrip = await until(page, () => focusState(page), (f) => f.id === "ruler-play", 3000);
      check(S, "Light speed moves focus to Run at light speed", inStrip.id === "ruler-play", JSON.stringify(inStrip));
      await tagFocused(page);
      await page.keyboard.press("Enter");
      const running = await until(page, () => rulerRunning(page), Boolean, 3000);
      check(S, "Enter runs the light run", running, String(running));
      // Hold through the run: sample focus for 6 s.
      const lost = [];
      let earthShown = false;
      const t0 = Date.now();
      while (Date.now() - t0 < 6000) {
        const f = await focusedTagged(page);
        if (!(f.id === "ruler-play" && f.same)) lost.push(`${Date.now() - t0} ms: ${JSON.stringify(f)}`);
        if (await earthLabelShown(page)) earthShown = true;
        await page.waitForTimeout(250);
      }
      check(S, "through 6 s of the run, focus stays on the same Run button (never mounted again)", lost.length === 0, lost.slice(0, 3).join("; "));
      check(S, "and Earth's label does not show (no stop took focus)", !earthShown);
      const before = (await st(page)).u;
      await page.keyboard.press("Enter");
      const paused = await until(page, () => rulerRunning(page), (v) => !v, 3000);
      await page.waitForTimeout(1500);
      const after = await st(page);
      check(S, "the next Enter pauses the run, and the camera does not fly to Earth", !paused && Math.abs(after.u - before) < 0.02, `running ${paused}; u ${before.toFixed(3)} then ${after.u.toFixed(3)}`);
    } finally {
      await ctx.close();
    }
  };
}

SECTIONS["slider-keys-w390"] = async () => {
  const S = "slider by PageDown, 390 px far";
  const { ctx, page } = await openPage({ size: "w390", fixture: "far" });
  try {
    await page.click('[data-testid="tour-skip"]');
    await page.waitForFunction(() => window.__tour.getTour().phase === "ended", null, { timeout: 20_000 });
    await settle(page, S, "rest at Today");
    await page.focus('[data-testid="dim-line-more"]');
    await page.keyboard.press("Enter");
    await until(page, () => page.isVisible('[data-testid="track-slider"]'), Boolean);
    await page.focus('[data-testid="track-slider"]');
    await tagFocused(page);
    const start = (await st(page)).u;
    const lost = [];
    let presses = 0;
    let u = start;
    while (presses < 30 && u > 0.005) {
      await page.keyboard.press("PageDown");
      presses += 1;
      await page.waitForTimeout(350);
      const f = await focusedTagged(page);
      if (!(f.id === "track-slider" && f.same)) lost.push(`press ${presses}: ${JSON.stringify(f)}`);
      u = (await st(page)).u;
    }
    check(S, "PageDown takes the slider from Today toward Earth", u < start - 0.1, `u ${start.toFixed(3)} to ${u.toFixed(3)} in ${presses} presses`);
    check(S, "at every press focus stays on the same slider (never mounted again)", lost.length === 0, lost.slice(0, 3).join("; "));
    check(S, "Earth's label does not show (no stop took focus)", !(await earthLabelShown(page)));
  } finally {
    await ctx.close();
  }
};

SECTIONS["phone-pick"] = async () => {
  const S = "phone far, a drifted tap and a keyboard selection";
  const { ctx, page } = await openPage({ size: "phone", fixture: "far" });
  try {
    await page.click('[data-testid="tour-skip"]');
    await page.waitForFunction(() => window.__tour.getTour().phase === "ended", null, { timeout: 20_000 });
    await settle(page, S, "rest at Today");
    const ms = await markers(page);
    const m1 = ms.find((p) => p.id === "fx-far-1");
    const m2 = ms.find((p) => p.id === "fx-far-2");
    if (!check(S, "fx-far-1 and fx-far-2 are on screen", Boolean(m1 && m2), JSON.stringify(ms))) return;
    const panelOf = () => page.evaluate(() => document.querySelector('[data-testid="neo-panel"]')?.getAttribute("data-neo-id") ?? null);
    const closeByButton = async () => {
      await page.tap('[data-testid="neo-panel-close"]');
      await until(page, () => page.isVisible('[data-testid="neo-panel"]'), (v) => !v);
    };
    // fx-far-1 tapped, its panel closed: its pill is up.
    await page.touchscreen.tap(m1.x, m1.y);
    const p1 = await until(page, panelOf, Boolean, 3000);
    await closeByButton();
    const up1 = await until(page, () => visiblePills(page), sameAs(p1));
    check(S, "a tap opens a panel; closed, its NEO's pill is up", sameAs(p1)(up1), `panel ${p1}; visible ${up1.join(", ")}`);
    // A tap on fx-far-2 that drifts 11 px before it lifts.
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: m2.x, y: m2.y }] });
    await page.waitForTimeout(60);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: m2.x + 11, y: m2.y }] });
    await page.waitForTimeout(60);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    const p2 = await until(page, panelOf, (v) => v !== null, 3000);
    // The reviewers' case: the Scene counts this drifted tap and opens a panel.
    check(S, "the drifted tap opens a panel (the Scene counts it)", p2 !== null, `panel ${p2}`);
    if (p2 !== null) {
      const shown = await until(page, () => visiblePills(page), sameAs(p2));
      check(S, "a drifted tap that opens a panel shows that panel's NEO's pill (only it)", sameAs(p2)(shown), `panel ${p2}; visible ${shown.join(", ")}`);
      await closeByButton();
      const seen = await until(page, () => pillSeen(page, p2), Boolean, 5000);
      check(S, "closing that panel leaves its NEO's pill seen", seen, `panel ${p2}`);
    }
    await page.touchscreen.tap(30, 300);
    await until(page, () => visiblePills(page), none);
    // A keyboard selection, after those Scene taps: no tap behind it, so no pill. On the phone
    // the keyboard selects a NEO by "Closest today" in More (the readout).
    await page.focus('[data-testid="dim-line-more"]');
    await page.keyboard.press("Enter");
    await until(page, () => page.isVisible('[data-testid="closest-today"]'), Boolean);
    await page.focus('[data-testid="closest-today"]');
    await page.keyboard.press("Enter");
    const p3 = await until(page, panelOf, Boolean, 3000);
    const during = await visiblePills(page);
    await page.keyboard.press("Escape");
    await until(page, () => page.isVisible('[data-testid="neo-panel"]'), (v) => !v);
    await page.waitForTimeout(600);
    const after = await visiblePills(page);
    check(S, "a keyboard selection (Closest today, Enter) shows no pill, nor once its panel closes", p3 !== null && none(during) && none(after), `panel ${p3}; visible while open ${during.join(", ") || "none"}, after ${after.join(", ") || "none"}`);
  } finally {
    await ctx.close();
  }
};

for (const width of [1024, 1280]) {
  SECTIONS[`coarse-${width}`] = async () => {
    const S = `coarse pointer at ${width} px`;
    SIZES[`coarse${width}`] = { viewport: { width, height: 800 }, hasTouch: true };
    const { ctx, page } = await openPage({ size: `coarse${width}`, fixture: "far" });
    try {
      const coarse = await page.evaluate(() => window.matchMedia("(pointer: coarse)").matches);
      check(S, "the page reads a coarse pointer", coarse, String(coarse));
      await page.click('[data-testid="tour-skip"]');
      await page.waitForFunction(() => window.__tour.getTour().phase === "ended", null, { timeout: 20_000 });
      await settle(page, S, "rest at Today");
      const l = await lineState(page);
      info(S, `the line's layout: ${l.layout}`);
      const small = await smallTapAreas(page, '[data-testid="dim-line-row"]');
      check(S, "every control on the line has a 44 px tap area", small.length === 0, JSON.stringify(small));
    } finally {
      await ctx.close();
    }
  };
}

// Round 5: the layout changes under the visitor (their key press crosses the fold point, or a
// resize): the control they hold keeps focus (the same element: tagged) and its container is open.
async function expanded(page, id) {
  return page.evaluate((t) => document.querySelector(`[data-testid="${t}"]`)?.getAttribute("aria-expanded") ?? null, id);
}
async function focusTestId(page, id) {
  return page.evaluate((t) => {
    const el = document.querySelector(`[data-testid="${t}"]`);
    if (!el) return false;
    const target = el.matches("button, select, input") ? el : el.querySelector("button, select, input");
    target?.focus();
    if (document.activeElement !== target) return false;
    target.__round5 = true;
    return true;
  }, id);
}
async function heldState(page) {
  return page.evaluate(() => {
    const el = document.activeElement;
    return {
      id: el?.getAttribute("data-testid") ?? el?.closest("[data-testid]")?.getAttribute("data-testid") ?? el?.tagName ?? null,
      same: Boolean(el && el.__round5),
      drawn: Boolean(el && el !== document.body && el.getClientRects().length > 0),
    };
  });
}

for (const [width, fixture] of [[1024, "far"], [1150, "close"]]) {
  SECTIONS[`cross-fold-${width}-${fixture}`] = async () => {
    const S = `across the fold by keys, ${width} px ${fixture}`;
    const size = `w${width}`;
    const { ctx, page } = await openPage({ size, fixture });
    try {
      await page.click('[data-testid="tour-skip"]');
      await page.waitForFunction(() => window.__tour.getTour().phase === "ended", null, { timeout: 20_000 });
      await settle(page, S, "rest at Today");
      const start = await until(page, () => lineState(page), (x) => x.layout === "full");
      if (!check(S, "full at Today", start.layout === "full", start.layout)) return;
      // Open "Distance from Earth" by keys, then hold its slider.
      await page.focus('[data-testid="dim-line-readout"]');
      await page.keyboard.press("Enter");
      await until(page, () => page.isVisible('[data-testid="track-slider"]'), Boolean);
      const held = await focusTestId(page, "track-slider");
      check(S, "the slider in Distance from Earth takes focus", held);
      // PageDown to the Earth stop: the line goes compact under the held slider.
      const lost = [];
      let layout = "full";
      for (let i = 1; i <= 15; i += 1) {
        await page.keyboard.press("PageDown");
        await page.waitForTimeout(350);
        const f = await heldState(page);
        if (!(f.same && f.drawn)) lost.push(`press ${i}: ${JSON.stringify(f)}`);
        layout = (await lineState(page)).layout;
        if ((await st(page)).u < 0.005) break;
      }
      // The line folds once the Earth stop's note is up (the camera arrived): wait for it.
      layout = (await until(page, () => lineState(page), (x) => x.layout === "compact", 5000)).layout;
      check(S, "PageDown to Earth folds the line", layout === "compact", `${layout}; u ${(await st(page)).u.toFixed(3)}`);
      const afterFold = await heldState(page);
      if (!(afterFold.same && afterFold.drawn)) lost.push(`once folded: ${JSON.stringify(afterFold)}`);
      check(S, "at every press, and once folded, the same slider holds focus, drawn", lost.length === 0, lost.slice(0, 3).join("; "));
      check(S, "folded, its container is open: More", (await expanded(page, "dim-line-more")) === "true", await expanded(page, "dim-line-more"));
      // PageUp back to Today: full again, the same slider, "Distance from Earth" open.
      const lostBack = [];
      for (let i = 1; i <= 15; i += 1) {
        await page.keyboard.press("PageUp");
        await page.waitForTimeout(350);
        const f = await heldState(page);
        if (!(f.same && f.drawn)) lostBack.push(`press ${i}: ${JSON.stringify(f)}`);
        layout = (await lineState(page)).layout;
        if ((await st(page)).u > 0.995) break;
      }
      layout = (await until(page, () => lineState(page), (x) => x.layout === "full", 5000)).layout;
      check(S, "PageUp back to Today unfolds the line", layout === "full", layout);
      const afterUnfold = await heldState(page);
      if (!(afterUnfold.same && afterUnfold.drawn)) lostBack.push(`once unfolded: ${JSON.stringify(afterUnfold)}`);
      check(S, "at every press back, and once unfolded, the same slider holds focus, drawn", lostBack.length === 0, lostBack.slice(0, 3).join("; "));
      check(S, "unfolded, its container is open: Distance from Earth", (await expanded(page, "dim-line-readout")) === "true", await expanded(page, "dim-line-readout"));
    } finally {
      await ctx.close();
    }
  };
}

// Guided-tour 15: Skip on a coarse pointer at 1024 px (an iPad in landscape). The tour's end
// changes what the line holds, and the line may fold then. Nothing the visitor did caused that:
// More stays closed, and focus stays on "Start the tour again" or, folded, on More (ticket 03's
// words for Skip on the compact line).
for (const fixture of ["far", "close"]) {
  SECTIONS[`skip-1024-coarse-${fixture}`] = async () => {
    const S = `Skip on a coarse pointer at 1024 px, ${fixture}`;
    SIZES.coarse1024skip = { viewport: { width: 1024, height: 768 }, hasTouch: true };
    const { ctx, page } = await openPage({ size: "coarse1024skip", fixture });
    try {
      const coarse = await page.evaluate(() => window.matchMedia("(pointer: coarse)").matches);
      check(S, "the page reads a coarse pointer", coarse, String(coarse));
      // Watch More from before Skip: every change of its state, with the layout and focus then.
      await page.evaluate(() => {
        window.__moreLog = [];
        const read = () => {
          const more = document.querySelector('[data-testid="dim-line-more"]');
          const wrap = document.querySelector("[data-dim-line]");
          const a = document.activeElement;
          return {
            open: more?.getAttribute("aria-expanded") ?? null,
            layout: wrap?.getAttribute("data-layout") ?? null,
            focus: a?.getAttribute("data-testid") ?? a?.tagName ?? null,
            settling: window.__tour.getTour().layoutSettling,
            distanceControl: Boolean(document.querySelector('[data-testid="distance-mode-true"]')),
          };
        };
        let last = "";
        const t0 = performance.now();
        const note = () => {
          const r = read();
          const key = JSON.stringify(r);
          if (key === last) return;
          last = key;
          window.__moreLog.push({ t: Math.round(performance.now() - t0), ...r });
        };
        new MutationObserver(note).observe(document.body, { subtree: true, childList: true, attributes: true });
        document.addEventListener("focusin", note, true);
      });
      await page.tap('[data-testid="tour-skip"]');
      await page.waitForFunction(() => window.__tour.getTour().phase === "ended", null, { timeout: 20_000 });
      await page.waitForFunction(() => window.__tour.getTour().layoutSettling === false, null, { timeout: 30_000 });
      await settle(page, S, "rest at Today");
      await page.waitForTimeout(1500);
      const log = await page.evaluate(() => window.__moreLog);
      info(S, `as it changed (layout/More open/focus/settling/distance control): ${log.map((e) => `${e.t} ms ${e.layout ?? "-"}/${e.open ?? "-"}/${e.focus}/${e.settling}/${e.distanceControl}`).join("; ")}`);
      const opened = log.filter((e) => e.open === "true");
      check(S, "More never opened by itself after Skip", opened.length === 0, opened.length ? JSON.stringify(opened[0]) : "");
      const end = await lineState(page);
      info(S, `the line's layout once settled: ${end.layout}`);
      const want = end.layout === "compact" ? ["tour-restart", "dim-line-more"] : ["tour-restart"];
      const f = await focusState(page);
      check(S, `focus is on ${want.join(" or ")}, drawn`, want.includes(f.id) && f.drawn, JSON.stringify(f));
      check(S, "More is closed", (await expanded(page, "dim-line-more")) !== "true", await expanded(page, "dim-line-more"));
      info(S, `shot ${await shot(page, `skip-1024-coarse-${fixture}`)}`);
    } finally {
      await ctx.close();
    }
  };
}

SECTIONS["key-cleared-1150-close"] = async () => {
  const S = "Key, then Earth, then Today, 1150 px close";
  const { ctx, page } = await openPage({ size: "w1150", fixture: "close" });
  try {
    await page.click('[data-testid="tour-skip"]');
    await page.waitForFunction(() => window.__tour.getTour().phase === "ended", null, { timeout: 20_000 });
    await settle(page, S, "rest at Today");
    await page.click('[data-testid="dim-line-key"]');
    const open = await until(page, () => page.isVisible('[data-testid="dim-line-key-fold"]'), Boolean);
    check(S, "Key opens", open);
    await goToStop(page, S, "earth");
    const atEarth = await until(page, () => lineState(page), (x) => x.layout === "compact");
    check(S, "at the Earth stop the line is compact, no Key fold", atEarth.layout === "compact" && !(await page.isVisible('[data-testid="dim-line-key-fold"]')), atEarth.layout);
    await goToStop(page, S, "today");
    const back = await until(page, () => lineState(page), (x) => x.layout === "full");
    await page.waitForTimeout(800);
    const keyOpen = await page.isVisible('[data-testid="dim-line-key-fold"]');
    check(S, "back at Today (full), Key stays closed: it does not reopen by itself", back.layout === "full" && !keyOpen && (await expanded(page, "dim-line-key")) === "false", `layout ${back.layout}; Key fold ${keyOpen}`);
  } finally {
    await ctx.close();
  }
};

for (const [width, fixture] of [[1024, "far"], [1150, "close"]]) {
  SECTIONS[`resize-held-${width}-${fixture}`] = async () => {
    const S = `resize to 800 and back with a control held, ${width} px ${fixture}`;
    const size = `w${width}`;
    const { ctx, page } = await openPage({ size, fixture });
    try {
      await page.click('[data-testid="tour-skip"]');
      await page.waitForFunction(() => window.__tour.getTour().phase === "ended", null, { timeout: 20_000 });
      await settle(page, S, "rest at Today");
      const height = SIZES[size].viewport.height;
      for (const [id, onLine] of [
        ["dim-line-light", true],
        ["distance-mode-true", true],
        ["neo-picker", true],
        ["tour-restart", true],
        ["dim-line-readout", false],
        ["dim-line-key", false],
      ]) {
        await until(page, () => lineState(page), (x) => x.layout === "full", 10_000);
        if (!(await focusTestId(page, id))) {
          check(S, `${id}: takes focus on the full line`, false);
          continue;
        }
        await page.setViewportSize({ width: 800, height });
        await until(page, () => lineState(page), (x) => x.layout === "compact", 10_000);
        await page.waitForTimeout(400);
        const narrow = await heldState(page);
        const moreOpen = (await expanded(page, "dim-line-more")) === "true";
        if (onLine) {
          check(S, `${id}: at 800 px the same control holds focus, in More, open`, narrow.same && narrow.drawn && moreOpen, `${JSON.stringify(narrow)}; More open ${moreOpen}`);
        } else {
          check(S, `${id}: at 800 px (no such toggle on the compact line) More takes focus, open`, narrow.id === "dim-line-more" && narrow.drawn && moreOpen, `${JSON.stringify(narrow)}; More open ${moreOpen}`);
        }
        await page.setViewportSize({ width, height });
        await until(page, () => lineState(page), (x) => x.layout === "full", 10_000);
        await page.waitForTimeout(400);
        const wide = await heldState(page);
        check(S, `${id}: back at ${width} px the same control holds focus, drawn`, wide.same && wide.drawn && wide.id === id, JSON.stringify(wide));
        await page.evaluate(() => {
          for (const el of document.querySelectorAll("*")) delete el.__round5;
          document.activeElement?.blur();
        });
      }
    } finally {
      await ctx.close();
    }
  };
}

SECTIONS["coarse-1280-readout"] = async () => {
  const S = "coarse pointer at 1280 px, Distance from Earth open";
  SIZES.coarse1280r = { viewport: { width: 1280, height: 800 }, hasTouch: true };
  const { ctx, page } = await openPage({ size: "coarse1280r", fixture: "far" });
  try {
    await page.click('[data-testid="tour-skip"]');
    await page.waitForFunction(() => window.__tour.getTour().phase === "ended", null, { timeout: 20_000 });
    await settle(page, S, "rest at Today");
    await page.click('[data-testid="dim-line-readout"]');
    await until(page, () => page.isVisible('[data-testid="dim-line-readout-fold"]'), Boolean);
    const small = await smallTapAreas(page, '[data-testid="dim-line-readout-fold"]');
    check(S, "every control in the fold (the slider, Closest today) has a 44 px tap area", small.length === 0, JSON.stringify(small));
  } finally {
    await ctx.close();
  }
};

SECTIONS["phone-no-pointer-type"] = async () => {
  const S = "phone far, clicks without a pointer type (iOS Safari before 18.2)";
  const ctx = await browser.newContext({ ...SIZES.phone, reducedMotion: "no-preference" });
  await ctx.addInitScript(() => {
    const get = Object.getOwnPropertyDescriptor(PointerEvent.prototype, "pointerType").get;
    Object.defineProperty(PointerEvent.prototype, "pointerType", {
      configurable: true,
      get() {
        return this.type === "click" ? "" : get.call(this);
      },
    });
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => pageErrors.push(`no-pointer-type: ${String(e).slice(0, 200)}`));
  try {
    await page.goto(`${BASE}/?fixture=far`, { waitUntil: "domcontentloaded" });
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await page.waitForFunction(() => Boolean(window.__tour && window.__scene && window.__tour.getScene().track), null, { timeout: 90_000 });
    await page.waitForFunction(() => Boolean(document.querySelector('[data-testid="neo-label-fx-far-1"]')), null, { timeout: 60_000 });
    const stripped = await page.evaluate(() => new PointerEvent("click", { pointerType: "touch" }).pointerType);
    check(S, "a click's pointer type reads empty here", stripped === "", JSON.stringify(stripped));
    await page.click('[data-testid="tour-skip"]');
    await page.waitForFunction(() => window.__tour.getTour().phase === "ended", null, { timeout: 20_000 });
    await settle(page, S, "rest at Today");
    const m = (await markers(page)).find((p) => p.id === "fx-far-1");
    if (!check(S, "fx-far-1 is on screen", Boolean(m))) return;
    await page.touchscreen.tap(m.x, m.y);
    const pid = await until(page, () => page.evaluate(() => document.querySelector('[data-testid="neo-panel"]')?.getAttribute("data-neo-id") ?? null), Boolean, 3000);
    const shown = await until(page, () => visiblePills(page), sameAs(pid));
    check(S, "a tap on a NEO still shows its pill (the press's pointer type says touch)", pid !== null && sameAs(pid)(shown), `panel ${pid}; visible ${shown.join(", ")}`);
    await page.tap('[data-testid="neo-panel-close"]');
    const seen = await until(page, () => pillSeen(page, pid), Boolean, 5000);
    check(S, "closed, that pill is seen", seen);
  } finally {
    await ctx.close();
  }
};

SECTIONS["measuring-copy"] = async () => {
  const S = "the measuring copy, caught as it is added";
  const { ctx, page } = await openPage({ size: "desktop", fixture: "far" });
  try {
    await page.click('[data-testid="tour-skip"]');
    await page.waitForFunction(() => window.__tour.getTour().phase === "ended", null, { timeout: 20_000 });
    await settle(page, S, "rest at Today");
    await page.evaluate(() => {
      window.__copies = [];
      const row = document.querySelector('[data-testid="dim-line-row"]');
      new MutationObserver((records) => {
        for (const r of records) {
          for (const n of r.addedNodes) {
            if (!(n instanceof HTMLElement) || n.getAttribute("aria-hidden") !== "true" || n.style.visibility !== "hidden") continue;
            const inside = [n, ...n.querySelectorAll("*")];
            window.__copies.push({
              ariaHidden: n.getAttribute("aria-hidden"),
              inert: n.inert === true,
              ids: inside.filter((e) => e.hasAttribute("id")).length,
              names: inside.filter((e) => e.hasAttribute("name")).length,
              testIds: inside.filter((e) => e.hasAttribute("data-testid")).length,
              pieces: n.children.length,
            });
          }
        }
      }).observe(row, { childList: true });
    });
    await page.setViewportSize({ width: 1100, height: 800 });
    await page.waitForTimeout(800);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForTimeout(800);
    const copies = await page.evaluate(() => window.__copies);
    const left = await page.evaluate(() => [...document.querySelector('[data-testid="dim-line-row"]').children].filter((c) => c.getAttribute("aria-hidden") === "true" && c.style.visibility === "hidden").length);
    check(S, "the line measured itself on the resizes", copies.length > 0, `${copies.length} copies`);
    check(S, "every copy: aria-hidden, inert, no id, name or test id inside, holding pieces", copies.length > 0 && copies.every((c) => c.ariaHidden === "true" && c.inert && c.ids === 0 && c.names === 0 && c.testIds === 0 && c.pieces > 0), JSON.stringify(copies.slice(0, 2)));
    check(S, "and none is left in the row", left === 0, `${left} left`);
  } finally {
    await ctx.close();
  }
};

// Round 3's repeat: the step that failed in round 2 (fx-far-3, far day, phone), alone, 20 times in a
// row: a tap at its marker centre, the panel closed by its button, the panel's NEO's pill seen.
SECTIONS["phone-tap-repeat"] = async () => {
  const S = "phone far, tap and close, 20 times";
  const { ctx, page } = await openPage({ size: "phone", fixture: "far" });
  try {
    await page.click('[data-testid="tour-skip"]');
    await page.waitForFunction(() => window.__tour.getTour().phase === "ended", null, { timeout: 20_000 });
    await settle(page, S, "rest at Today");
    const m = (await markers(page)).find((p) => p.id === "fx-far-3");
    if (!check(S, "fx-far-3's marker is on screen", Boolean(m), JSON.stringify(m))) return;
    let green = 0;
    for (let i = 0; i < 20; i += 1) {
      await page.touchscreen.tap(m.x, m.y);
      const panel = await until(page, () => page.isVisible('[data-testid="neo-panel"]'), Boolean, 3000);
      const pid = panel ? await page.getAttribute('[data-testid="neo-panel"]', "data-neo-id") : null;
      const shown = await until(page, () => visiblePills(page), sameAs(pid));
      if (panel) await page.tap('[data-testid="neo-panel-close"]');
      await until(page, () => page.isVisible('[data-testid="neo-panel"]'), (v) => !v);
      const seen = await until(page, () => pillSeen(page, pid), Boolean, 5000);
      const ok = panel && sameAs(pid)(shown) && seen;
      if (ok) green += 1;
      check(S, `#${i + 1}: the panel's NEO's pill shows (only it) and is seen after the close button`, ok, `panel for ${pid}; visible: ${shown.join(", ")}; seen ${seen}`);
      await page.touchscreen.tap(30, 300);
      await until(page, () => visiblePills(page), none);
    }
    check(S, "20 in a row", green === 20, `${green} / 20`);
  } finally {
    await ctx.close();
  }
};

for (const size of ["desktop", "phone"]) {
  SECTIONS[`reduced-${size}`] = async () => {
    const S = `reduced ${size}`;
    const { ctx, page } = await openPage({ size, fixture: "far", reduced: true });
    try {
      // Next at each beat until the tour ends (beat 5 may end by itself).
      for (let i = 0; i < 8; i += 1) {
        if ((await st(page)).phase === "ended") break;
        const next = await page.$('[data-testid="tour-next"]');
        if (next) await next.click().catch(() => {});
        await page.waitForTimeout(600);
      }
      await page.waitForFunction(() => window.__tour.getTour().phase === "ended", null, { timeout: 30_000 });
      await page.waitForFunction(() => Boolean(document.querySelector("[data-dim-line]")), null, { timeout: 5_000 });
      const l = await lineState(page);
      check(S, "the line appears with no fade (no opacity transition, fully there at once)", l.wrapOpacity === 1 && (l.wrapTransition === "0s" || l.wrapTransition === ""), `opacity ${l.wrapOpacity} transition ${l.wrapTransition}`);
      await settle(page, S, "rest");
      await checkAtRest(page, S);
      if (size === "desktop") {
        const m = (await markers(page)).find((p) => p.y > 120 && p.y < 720);
        if (m) {
          await page.mouse.move(m.x, m.y);
          // Shown on the next drawn frame (about 0.5 s here), with no opacity transition.
          const shown = await until(page, () => visiblePills(page), sameAs(m.id));
          const pill = await page.evaluate((id) => {
            const b = document.querySelector(`[data-testid="neo-label-${id}"]`);
            return b ? { t: getComputedStyle(b).transitionDuration, o: getComputedStyle(b).opacity } : null;
          }, m.id);
          check(S, "a hovered pill shows with no fade", sameAs(m.id)(shown) && pill?.o === "1" && /^0s(, 0s)*$/.test(pill?.t ?? "0s"), JSON.stringify(pill));
        }
      }
      info(S, `shot ${await shot(page, `reduced-${size}-ended`)}`);
    } finally {
      await ctx.close();
    }
  };
}

for (const [name, run] of Object.entries(SECTIONS)) {
  if (ONLY && !ONLY.has(name)) continue;
  out(`--- ${name}`);
  try {
    await run();
  } catch (error) {
    check(name, "section ran to its end", false, String(error).slice(0, 300));
  }
}
await browser.close();
check("page", "no page errors", pageErrors.length === 0, pageErrors.join(" | "));
out(`TOTAL ${passCount} passed, ${failCount} failed`);
fs.writeFileSync(OUTPUT, `${lines.join("\n")}\n`);
