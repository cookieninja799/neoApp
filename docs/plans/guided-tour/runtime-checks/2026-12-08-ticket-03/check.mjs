/**
 * Runtime check for guided-tour ticket 03 (free exploration: hidden names, one dim line,
 * summoned numbers), by builder gt03 on 2026-12-08.
 *
 * Usage (dev server: `npx next dev -p 3103`):
 *   node check.mjs                      every section; writes output.txt and shots/
 *   node check.mjs --only=desktop-far   one section (see SECTIONS)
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
const SHOTS = path.join(HERE, "shots");
const OUTPUT = path.join(HERE, args.only ? `output-${args.only.replaceAll(",", "-")}.txt` : "output.txt");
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
      rowOpacity: row ? Number(getComputedStyle(row).opacity) : null,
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
  // The line's own fade (0.7 s) and its dim (0.15 s) are over before it is read at rest.
  const l = await until(page, () => lineState(page), (s) => s.rowOpacity !== null && s.rowOpacity < 0.7 && s.wrapOpacity === 1);
  check(S, "the dim line is there; no readout card, no legend, no stops column", l.present && !l.cards.readout && !l.cards.legend && !l.cards.stopsColumn, JSON.stringify(l.cards));
  check(S, "one Start the tour again, in the line", l.cards.oldRestart === 1);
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
      check(S, "the line is dim at rest (the light strip is not left open by the tour)", l.rowOpacity !== null && l.rowOpacity < 0.7, `row opacity ${l.rowOpacity}`);
      check(S, "the light strip is closed at rest", !(await page.isVisible('[data-testid="ruler-play"]')));
      info(S, `line controls: ${l.buttons.join(" · ")}`);
      const boxes = await hudBoxes(page);
      check(S, "no two HUD parts overlap at Today", overlaps(boxes).length === 0, overlaps(boxes).join(", "));
      info(S, `shot ${await shot(page, `desktop-${fixture}-2-today-at-rest`)}`);

      // Hover on the line: full brightness.
      await page.hover('[data-testid="dim-line-key"]');
      const lit = await until(page, () => lineState(page), (s) => s.rowOpacity > 0.95);
      check(S, "the line comes to full brightness on hover", lit.rowOpacity > 0.95, `row opacity ${lit.rowOpacity}`);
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
      await page.mouse.click(5, 400);
      await page.waitForTimeout(300);

      // Distances.
      const compressedLabel = await page.$('[data-testid="distance-mode-compressed"]');
      if (compressedLabel) {
        await page.click('label[for="' + (await compressedLabel.getAttribute("id")) + '"]');
        const lbl = await until(page, () => page.isVisible('[data-testid="tour-compressed-label"]'));
        await settle(page, S, "the compressed view");
        check(S, "Compressed draws the compressed view, labeled", lbl);
        info(S, `shot ${await shot(page, `desktop-${fixture}-9-compressed`)}`);
        const trueInput = await page.$('[data-testid="distance-mode-true"]');
        await page.click('label[for="' + (await trueInput.getAttribute("id")) + '"]');
        check(S, "True takes the label away once the picture is true", !(await until(page, () => page.isVisible('[data-testid="tour-compressed-label"]'), (v) => !v, 15_000)));
      } else {
        check(S, "the distance control is in the line at Today", false);
      }

      // Stops: Earth stop (distance control gives way to its note).
      await clickTestId(page, "stop-earth");
      await settle(page, S, "the Earth stop");
      const atEarth = await page.evaluate(() => ({
        control: !document.querySelector('[data-testid="distance-mode-control"]')?.closest("[hidden]") && Boolean(document.querySelector('[data-testid="distance-mode-control"]')),
        note: document.querySelector('[data-testid="dim-line-true-only-note"]')?.textContent ?? null,
      }));
      check(S, "at the Earth stop the distance control gives way to its note", !atEarth.control && /true proportion/.test(atEarth.note ?? ""), JSON.stringify(atEarth));
      const disc = await earthDisc(page);
      const eb = await hudBoxes(page);
      const touching = Object.entries(eb).filter(([, b]) => boxTouchesDisc(b, disc)).map(([k]) => k);
      check(S, "at the Earth stop nothing touches Earth's disc", touching.length === 0, `disc r ${disc.r.toFixed(0)} at ${disc.x.toFixed(0)},${disc.y.toFixed(0)}; touching: ${touching.join(", ") || "none"}`);
      info(S, `shot ${await shot(page, `desktop-${fixture}-10-earth-stop`)}`);
      for (const stop of ["moon", "nearest", "today"]) {
        if (!(await page.$(`[data-testid="stop-${stop}"]`))) continue;
        await clickTestId(page, `stop-${stop}`);
        const s = await settle(page, S, `stop ${stop}`);
        const u = await page.evaluate((id) => window.__tour.getScene().track.trackStops.find((x) => x.id === id).trackPosition, stop);
        check(S, `stop ${stop} moves the camera there`, Math.abs(s.u - u) < 0.01, `u ${s.u.toFixed(3)} vs ${u.toFixed(3)}`);
      }

      // View from a NEO.
      await page.selectOption('[data-testid="neo-picker"]', { index: 1 });
      const v = await settle(page, S, "a NEO view");
      check(S, "View from a NEO enters a NEO view", v.view !== null, `view ${v.view}`);
      const lv = await lineState(page);
      check(S, "at a NEO view: no light run and no picker in the line", !lv.buttons.includes("Light speed") && !lv.buttons.includes("neo-picker"), lv.buttons.join(" · "));
      const vb = await hudBoxes(page);
      check(S, "at a NEO view: the card and the line do not overlap", Boolean(vb.card) && overlaps(vb).length === 0, overlaps(vb).join(", "));
      check(S, "at a NEO view: no NEO pill and no Earth label", (await visiblePills(page)).length === 0 && !(await earthLabelShown(page)));
      info(S, `shot ${await shot(page, `desktop-${fixture}-11-neo-view`)}`);
      await clickTestId(page, "neo-view-back");
      await settle(page, S, "back to Earth");

      // Click a NEO: its panel (numbers summoned).
      await clickTestId(page, "stop-today");
      await settle(page, S, "Today again");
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
      await settle(page, S, "rest at Today");
      await page.waitForTimeout(800);
      const l = await checkAtRest(page, S);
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

      // A tap on a NEO, then a tap elsewhere.
      const ms = await markers(page);
      const m = ms.find((p) => p.y < 700 && p.y > 120);
      if (check(S, "a NEO marker is on screen to tap", Boolean(m))) {
        await page.touchscreen.tap(m.x, m.y);
        const shown = await until(page, () => visiblePills(page), sameAs(m.id));
        check(S, "a tap on a NEO shows its pill, and only its", sameAs(m.id)(shown), `tapped ${m.id}; visible ${shown.join(", ")}`);
        const panel = await until(page, () => page.isVisible('[data-testid="neo-panel"]'), Boolean, 2000);
        info(S, `the tap also opened: ${panel ? "the NEO panel (as on master: a tap on a marker opens it)" : "nothing"}`);
        info(S, `shot ${await shot(page, `phone-${fixture}-2-neo-tapped`)}`);
        // Close the panel if it opened, then tap empty space.
        if (panel) {
          await page.tap('[data-testid="neo-panel-close"]');
          await until(page, () => page.isVisible('[data-testid="neo-panel"]'), (v) => !v);
        }
        await page.touchscreen.tap(30, 300);
        const after = await until(page, () => visiblePills(page), none);
        check(S, "a tap elsewhere hides it", none(after), after.join(", "));
        info(S, `shot ${await shot(page, `phone-${fixture}-3-tapped-elsewhere`)}`);
      }
      // A tap on Earth.
      const e = await earthPoint(page);
      await page.touchscreen.tap(e.x, e.y);
      check(S, "a tap on Earth shows Earth's label", await until(page, () => earthLabelShown(page)));
      await page.touchscreen.tap(30, 300);
      check(S, "a tap elsewhere hides Earth's label", !(await until(page, () => earthLabelShown(page), (v) => !v)));

      // More, and what it holds.
      await page.tap('[data-testid="dim-line-more"]');
      await page.waitForTimeout(500);
      const more = await page.evaluate(() => document.querySelector('[data-testid="dim-line-more-fold"]')?.innerText ?? "");
      check(S, "More holds Light speed, Distances, View from a NEO, Distance from Earth, Key, Start the tour again", /Light speed/.test(more) && /Distances/.test(more) && /Distance from Earth/.test(more) && /Key/.test(more) && /Start the tour again/.test(more), more.replaceAll("\n", " / "));
      check(S, "no overlap with More open", overlaps(await hudBoxes(page)).length === 0, overlaps(await hudBoxes(page)).join(", "));
      info(S, `shot ${await shot(page, `phone-${fixture}-4-more`)}`);
      await page.tap('[data-testid="dim-line-readout"]');
      await page.waitForTimeout(500);
      const readout = await page.evaluate(() => document.querySelector('[data-testid="dim-line-readout-fold"]')?.textContent ?? "");
      check(S, "Distance from Earth opens the readout above the line", /Distance from Earth to your view/.test(readout) && /Closest today/.test(readout));
      const rb = await hudBoxes(page);
      check(S, "the readout fits the phone's width and does not overlap the line", rb.readoutFold && rb.readoutFold.x0 >= 0 && rb.readoutFold.x1 <= 390 && overlaps(rb).length === 0, `${JSON.stringify(rb.readoutFold)} ${overlaps(rb).join(", ")}`);
      info(S, `shot ${await shot(page, `phone-${fixture}-5-numbers-summoned`)}`);
      await page.touchscreen.tap(30, 300);
      await page.waitForTimeout(300);

      // The Earth stop: the line and its note clear of Earth's disc.
      await page.tap('[data-testid="stop-earth"]');
      await settle(page, S, "the Earth stop");
      const disc = await earthDisc(page);
      const eb = await hudBoxes(page);
      const touching = Object.entries(eb).filter(([, b]) => boxTouchesDisc(b, disc)).map(([k]) => k);
      check(S, "at the Earth stop nothing touches Earth's disc", touching.length === 0, `disc r ${disc.r.toFixed(0)} at ${disc.x.toFixed(0)},${disc.y.toFixed(0)}; touching: ${touching.join(", ") || "none"}`);
      check(S, "at the Earth stop no two HUD parts overlap", overlaps(eb).length === 0, overlaps(eb).join(", "));
      info(S, `shot ${await shot(page, `phone-${fixture}-5b-earth-stop`)}`);
      await page.tap('[data-testid="stop-today"]');
      await settle(page, S, "Today again");

      // A NEO view.
      await page.tap('[data-testid="dim-line-more"]');
      await page.selectOption('[data-testid="neo-picker"]', { index: 1 });
      const v = await settle(page, S, "a NEO view");
      check(S, "View from a NEO enters a NEO view", v.view !== null);
      const vb = await hudBoxes(page);
      check(S, "at a NEO view: no two HUD parts overlap", overlaps(vb).length === 0, overlaps(vb).join(", "));
      info(S, `shot ${await shot(page, `phone-${fixture}-6-neo-view`)}`);
    } finally {
      await ctx.close();
    }
  };
}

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
