/**
 * Runtime check for guided-tour ticket 05 (the NEO view's pose and caption), 2026-12-10.
 *
 * Usage (dev server: `npx next dev --webpack -p 3055` in the worktree):
 *   node check.mjs --label=run1 --base=http://localhost:3055
 *   node check.mjs --label=try --only=beat4,reduced
 * Writes output-<label>.txt and shots/<label>/*.png beside this file, so a later run never
 * overwrites committed output.
 *
 * Sections (--only=a,b): beat4, free, cont, drag, wheel, reduced, aria, big, overlay, scroll.
 * Everything runs on the real clock (SwiftShader frames are slow, so every wait is generous).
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
const BASE = args.base ?? "http://localhost:3055";
const LABEL = args.label ?? "run1";
const ONLY = args.only ? new Set(args.only.split(",")) : null;
const want = (s) => !ONLY || ONLY.has(s);
const SHOTS = path.join(HERE, "shots", LABEL);
const OUTPUT = path.join(HERE, `output-${LABEL}.txt`);
fs.mkdirSync(SHOTS, { recursive: true });

const lines = [];
let pass = 0;
let fail = 0;
function out(line) {
  lines.push(line);
  console.log(line);
  fs.writeFileSync(OUTPUT, lines.join("\n") + "\n");
}
const J = (v) => JSON.stringify(v);
function check(sec, name, ok, detail = "") {
  if (ok) pass += 1;
  else fail += 1;
  out(`${ok ? "PASS" : "FAIL"} [${sec}] ${name}${detail ? ` | ${detail}` : ""}`);
}
const info = (sec, text) => out(`INFO [${sec}] ${text}`);
const rr = (x, d = 1) => (typeof x === "number" ? Number(x.toFixed(d)) : x);
const rb = (b) => (b ? b.map((v) => rr(v, 1)) : b);

const SIZES = {
  desktop: { viewport: { width: 1280, height: 800 } },
  phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 },
  phone664: { viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 },
  big: { viewport: { width: 1877, height: 1057 } },
};

const browser = await chromium.launch({
  headless: true,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const pageErrors = [];

async function openPage({ size, fixture, reduced = false, clock = false }) {
  const ctx = await browser.newContext({ ...SIZES[size], reducedMotion: reduced ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  if (clock) await page.clock.install();
  page.on("pageerror", (e) => pageErrors.push(`${size}/${fixture}: ${String(e).slice(0, 200)}`));
  await page.goto(`${BASE}/?fixture=${fixture}`, { waitUntil: "domcontentloaded" });
  // Beat 1 steps on by itself unless the visitor acts: a pointerdown disarms it.
  await page.waitForFunction(
    () => {
      if (!window.__tour) return false;
      const t = window.__tour.getTour();
      if (t.phase === "ended" || t.beat?.id !== "intro") return true;
      if (!t.autoStepArmed) return true;
      document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }));
      return !window.__tour.getTour().autoStepArmed;
    },
    null,
    { timeout: 120_000, polling: 20 },
  );
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await page.waitForFunction(() => Boolean(window.__tour && window.__scene && window.__tour.getScene().track), null, { timeout: 120_000 });
  await page.waitForTimeout(800);
  await installSampler(page);
  return { ctx, page };
}

/** A per-frame sampler of the camera and the tour beat; window.__cam holds the frames. */
async function installSampler(page) {
  await page.evaluate(() => {
    window.__cam = [];
    const tick = () => {
      const g = window.__scene.get();
      const p = g.camera.position;
      const t = window.__tour.getTour();
      window.__cam.push({ t: performance.now(), x: p.x, y: p.y, z: p.z, beat: t.phase === "ended" ? "ended" : t.beat?.id, phase: t.phase });
      if (window.__cam.length > 30000) window.__cam.splice(0, 10000);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

const tourState = (page) =>
  page.evaluate(() => {
    const t = window.__tour.getTour();
    return { beat: t.phase === "ended" ? "ended" : t.beat?.id, phase: t.phase, target: window.__tour.getScene().neoViewTarget };
  });

async function toBeat4(page) {
  const start = Date.now();
  while (Date.now() - start < 240_000) {
    const s = await tourState(page);
    if (s.beat === "rock") return true;
    if (s.beat === "ended") return false;
    await page.keyboard.press("ArrowDown");
    const before = s.beat;
    const t0 = Date.now();
    while (Date.now() - t0 < 4000) {
      await page.waitForTimeout(100);
      if ((await tourState(page)).beat !== before) break;
    }
    if ((await tourState(page)).beat === before) await page.evaluate(() => document.querySelector('[data-testid="tour-next"]')?.click());
    await page.waitForTimeout(300);
  }
  return false;
}

/** Wait until the camera has not moved for 1.2 s over at least 3 frames, after a minimum wait. */
async function settleCamera(page, minMs = 2500, maxMs = 120_000) {
  await page.waitForTimeout(minMs);
  const ok = await page
    .waitForFunction(
      () => {
        const a = window.__cam;
        if (a.length < 4) return false;
        const last = a[a.length - 1];
        let i = a.length - 1;
        while (i > 0 && last.t - a[i].t < 1200) i -= 1;
        const win = a.slice(i);
        if (win.length < 3 || last.t - win[0].t < 1200) return false;
        const scale = Math.hypot(last.x, last.y, last.z) || 1;
        return win.every((s) => Math.hypot(s.x - last.x, s.y - last.y, s.z - last.z) < 1e-7 * scale);
      },
      null,
      { timeout: maxMs, polling: 100 },
    )
    .then(() => true)
    .catch(() => false);
  await page.waitForTimeout(500);
  return ok;
}

async function shot(page, name) {
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), timeout: 90_000 });
  return `shots/${LABEL}/${name}.png`;
}

/** Everything measured at a NEO view, in the page. */
function measureInPage() {
  const g = window.__scene.get();
  const cam = g.camera;
  const w = g.size.width;
  const h = g.size.height;
  const V = cam.position.constructor;
  const proj = (v) => {
    const c = v.clone().project(cam);
    return { x: ((c.x + 1) / 2) * w, y: ((1 - c.y) / 2) * h, front: c.z < 1 };
  };
  const target = window.__tour.getScene().neoViewTarget;
  const res = { w, h, target, beat: window.__tour.getTour().beat?.id ?? null, camera: [cam.position.x, cam.position.y, cam.position.z] };
  // The rock.
  const body = target ? g.scene.getObjectByName(`neo-body-${target}`) : null;
  if (body) {
    body.updateWorldMatrix(true, true);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    let meshes = 0;
    let anyBehind = false;
    // The loose box (8 corners of the geometry's bounding box) and the tight box (every vertex).
    let lx0 = Infinity, ly0 = Infinity, lx1 = -Infinity, ly1 = -Infinity;
    let verts = 0;
    const tmp = new V();
    body.traverse((o) => {
      const geo = o.geometry;
      if (!geo) return;
      if (!geo.boundingBox) geo.computeBoundingBox();
      const b = geo.boundingBox;
      if (!b) return;
      meshes += 1;
      for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) {
        const p = proj(new V(x, y, z).applyMatrix4(o.matrixWorld));
        if (!p.front) anyBehind = true;
        lx0 = Math.min(lx0, p.x); ly0 = Math.min(ly0, p.y); lx1 = Math.max(lx1, p.x); ly1 = Math.max(ly1, p.y);
      }
      const pa = geo.attributes?.position;
      if (pa) {
        const stride = Math.max(1, Math.floor(pa.count / 30000));
        for (let i = 0; i < pa.count; i += stride) {
          tmp.set(pa.getX(i), pa.getY(i), pa.getZ(i)).applyMatrix4(o.matrixWorld);
          const p = proj(tmp);
          if (!p.front) continue;
          verts += 1;
          x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y);
        }
      }
    });
    if (meshes) {
      if (!verts) { x0 = lx0; y0 = ly0; x1 = lx1; y1 = ly1; }
      res.rock = { box: [x0, y0, x1, y1], looseBox: [lx0, ly0, lx1, ly1], center: [(x0 + x1) / 2, (y0 + y1) / 2], size: [x1 - x0, y1 - y0], shareOfShorterSide: Math.max(x1 - x0, y1 - y0) / Math.min(w, h), anyBehind, meshes, verts };
    }
  }
  const earth = proj(new V(0, 0, 0));
  res.earth = { x: earth.x, y: earth.y, front: earth.front, inFrame: earth.front && earth.x >= 0 && earth.x <= w && earth.y >= 0 && earth.y <= h, fracX: earth.x / w, fracY: earth.y / h };
  const moonObj = g.scene.getObjectByName("moon");
  if (moonObj) {
    const mp = moonObj.getWorldPosition(new V());
    const m = proj(mp);
    res.moon = { x: m.x, y: m.y, front: m.front, inFrame: m.front && m.x >= 0 && m.x <= w && m.y >= 0 && m.y <= h };
  } else res.moon = null;

  // DOM.
  const vis = (el) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return false;
    if (typeof el.checkVisibility === "function") return el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    const cs = getComputedStyle(el);
    return cs.visibility !== "hidden" && cs.display !== "none" && Number(cs.opacity) > 0.05;
  };
  const box = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return [r.left, r.top, r.right, r.bottom];
  };
  const q = (id) => document.querySelector(`[data-testid="${id}"]`);
  const text = (id) => q(id)?.textContent?.trim() ?? null;
  const card = q("neo-view-hud");
  const frame = q("neo-view-caption-frame");
  res.card = { present: Boolean(card), visible: vis(card), box: box(card) };
  res.frame = { box: box(frame), side: frame?.getAttribute("data-caption-side") ?? null };
  res.earthLabel = { present: Boolean(q("neo-view-earth-label")), visible: vis(q("neo-view-earth-label")), box: box(q("neo-view-earth-label")), text: text("neo-view-earth-label") };
  res.moonLabel = { present: Boolean(q("neo-view-moon-label")), visible: vis(q("neo-view-moon-label")), box: box(q("neo-view-moon-label")), text: text("neo-view-moon-label") };
  res.edgeMarker = { present: Boolean(q("earth-edge-marker")), visible: vis(q("earth-edge-marker")), box: box(q("earth-edge-marker")) };
  res.texts = {
    caption: text("neo-view-caption"),
    drawnNote: text("neo-view-drawn-note"),
    passLine: text("neo-view-pass-line"),
    classification: text("neo-view-classification"),
    linkHref: q("neo-view-nasa-link")?.getAttribute("href") ?? null,
    linkText: text("neo-view-nasa-link"),
    twoDiscsRole: q("neo-view-two-discs")?.getAttribute("role") ?? null,
    twoDiscsAria: q("neo-view-two-discs")?.getAttribute("aria-label") ?? null,
    phaBadgeVisible: vis(q("neo-view-pha-badge")),
    phaBadgeText: text("neo-view-pha-badge"),
  };
  // Label duplicates: visible elements whose own text is exactly the word.
  const own = (el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim();
  const count = (word) => {
    let vis_ = 0, all = 0, labels = 0;
    const where = [];
    for (const el of document.body.querySelectorAll("*")) {
      if (own(el) === word) {
        all += 1;
        if (vis(el)) {
          vis_ += 1;
          if (!el.closest("button, a, select")) labels += 1;
          where.push(`${el.tagName.toLowerCase()}${el.dataset?.testid ? `[${el.dataset.testid}]` : ""}${el.className && typeof el.className === "string" ? "." + el.className.split(" ").slice(0, 2).join(".") : ""}`);
        }
      }
    }
    return { visible: vis_, labels, all, where };
  };
  res.moonWord = count("Moon");
  res.earthWord = count("Earth");
  // Controls.
  const controls = [];
  for (const el of document.querySelectorAll("button, a, select")) {
    if (!vis(el)) continue;
    controls.push({ tag: el.tagName.toLowerCase(), id: el.dataset.testid ?? "", label: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 40), box: box(el) });
  }
  res.controls = controls;
  const named = (re) => controls.filter((c) => re.test(`${c.label} ${c.id}`)).map((c) => c.label || c.id);
  res.forbidden = {
    previous: named(/Previous NEO|neo-view-prev/i),
    next: named(/Next NEO|neo-view-next/i),
    drawn: named(/What is drawn here|neo-view-toggle/i),
    back: named(/Back to Earth|neo-view-back/i),
  };
  return res;
}

const hit = (b, x, y) => b && x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3];
const overlap = (a, b) => a && b && a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

const measure = (page) => page.evaluate(measureInPage);

/** Write one measurement block; returns the measurement. */
function report(sec, m, { tour = false, expectBadge = null } = {}) {
  info(sec, `view target ${m.target}, tour beat ${m.beat}, viewport ${m.w}x${m.h}`);
  if (!m.rock) {
    check(sec, "a rock was measured", false, `no neo-body object for target ${m.target}`);
  } else {
    info(sec, `rock loose box (geometry bounding box corners) ${J(rb(m.rock.looseBox))}; tight box below is from ${m.rock.verts} vertices`);
    info(sec, `rock box ${J(rb(m.rock.box))} size ${J(rb(m.rock.size))} center ${J(rb(m.rock.center))} (fraction ${rr(m.rock.center[0] / m.w, 3)}, ${rr(m.rock.center[1] / m.h, 3)}); larger side is ${rr(m.rock.shareOfShorterSide, 3)} of the shorter viewport side; ${m.rock.meshes} mesh(es); a corner behind the camera: ${m.rock.anyBehind}`);
  }
  info(sec, `Earth at ${rr(m.earth.x)}, ${rr(m.earth.y)} px (fraction ${rr(m.earth.fracX, 3)}, ${rr(m.earth.fracY, 3)}), in frame: ${m.earth.inFrame}`);
  info(sec, `Moon ${m.moon ? `at ${rr(m.moon.x)}, ${rr(m.moon.y)} px, in frame: ${m.moon.inFrame}` : "object not found"}`);
  info(sec, `caption frame side ${m.frame.side}, frame box ${J(rb(m.frame.box))}; card box ${J(rb(m.card.box))} visible ${m.card.visible}`);
  info(sec, `Earth label visible ${m.earthLabel.visible} text ${J(m.earthLabel.text)} box ${J(rb(m.earthLabel.box))}; Moon label visible ${m.moonLabel.visible} text ${J(m.moonLabel.text)} box ${J(rb(m.moonLabel.box))}`);
  info(sec, `Earth edge marker present ${m.edgeMarker.present}, visible ${m.edgeMarker.visible}`);
  info(sec, `visible elements whose own text is exactly "Moon": ${m.moonWord.visible} (${m.moonWord.where.join(" | ")}); exactly "Earth": ${m.earthWord.visible} (${m.earthWord.where.join(" | ")}); counting hidden too: Moon ${m.moonWord.all}, Earth ${m.earthWord.all}`);
  info(sec, `caption ${J(m.texts.caption)}`);
  info(sec, `drawn note ${J(m.texts.drawnNote)}`);
  info(sec, `pass line ${J(m.texts.passLine)}`);
  info(sec, `classification ${J(m.texts.classification)}; PHA badge visible ${m.texts.phaBadgeVisible} ${J(m.texts.phaBadgeText)}`);
  info(sec, `link href ${J(m.texts.linkHref)} text ${J(m.texts.linkText)}`);
  info(sec, `two discs role ${J(m.texts.twoDiscsRole)} aria-label ${J(m.texts.twoDiscsAria)}`);
  info(sec, `visible controls: ${m.controls.map((c) => `${c.tag}:${c.id || c.label}`).join(", ")}`);

  const cardBox = m.card.box;
  if (m.rock) check(sec, "rock box does not overlap the caption card box", !overlap(m.rock.box, cardBox), `rock ${J(rb(m.rock.box))} card ${J(rb(cardBox))}`);
  check(sec, "Earth is in frame", m.earth.inFrame);
  check(sec, "Earth point is not inside the caption card", !hit(cardBox, m.earth.x, m.earth.y));
  const earthInControls = m.controls.filter((c) => hit(c.box, m.earth.x, m.earth.y));
  check(sec, "Earth point is not inside any visible control", earthInControls.length === 0, earthInControls.map((c) => c.id || c.label).join(", "));
  if (m.rock) check(sec, "Earth point is not inside the rock box", !hit(m.rock.box, m.earth.x, m.earth.y));
  check(sec, "Earth label visible, text Earth", m.earthLabel.visible && m.earthLabel.text === "Earth");
  check(sec, "exactly one visible non-control element with own text \"Earth\" (a button such as the free view's Earth stop is counted separately)", m.earthWord.labels === 1, `${m.earthWord.labels} label(s), ${m.earthWord.visible - m.earthWord.labels} in a control`);
  check(sec, "exactly one visible non-control element with own text \"Moon\" when the Moon is in frame, none when not", m.moonWord.labels === (m.moon?.inFrame ? 1 : 0), `moon in frame ${m.moon?.inFrame}, ${m.moonWord.labels} label(s), ${m.moonWord.visible - m.moonWord.labels} in a control`);
  check(sec, "Moon label visible iff the Moon is in frame", m.moonLabel.visible === Boolean(m.moon?.inFrame), `label ${m.moonLabel.visible}, in frame ${m.moon?.inFrame}`);
  {
    const e = m.earthLabel, mo = m.moonLabel;
    const both = e.visible && mo.visible && e.box && mo.box;
    const overlap = both && e.box[0] < mo.box[2] && mo.box[0] < e.box[2] && e.box[1] < mo.box[3] && mo.box[1] < e.box[3];
    check(sec, "Earth and Moon labels do not overlap when both are visible", !overlap, both ? `Earth ${J(rb(e.box))}, Moon ${J(rb(mo.box))}` : "not both visible");
  }
  check(sec, "edge marker not visible while Earth is in frame", !m.edgeMarker.visible);
  if (tour) {
    for (const [k, v] of Object.entries(m.forbidden)) check(sec, `${k} control not visible in the tour's beat 4`, v.length === 0, v.join(", "));
  }
  if (expectBadge !== null) check(sec, `the gold PHA badge is ${expectBadge ? "shown" : "absent"}`, m.texts.phaBadgeVisible === expectBadge);
}

// ---------------------------------------------------------------------------
async function beat4Section(size, fixture, shotName) {
  const sec = `beat4 ${size} ${fixture}`;
  const { ctx, page } = await openPage({ size, fixture });
  try {
    const ok = await toBeat4(page);
    check(sec, "the tour reaches beat 4 (rock)", ok);
    if (!ok) return;
    const settled = await settleCamera(page);
    info(sec, `camera settled: ${settled}`);
    const m = await measure(page);
    report(sec, m, { tour: true });
    info(sec, `shot ${await shot(page, shotName)}`);
    return m;
  } finally {
    await ctx.close();
  }
}

async function enterFree(page) {
  await page.evaluate(() => document.querySelector('[data-testid="tour-skip"]')?.click());
  await page.waitForFunction(() => window.__tour.getTour().phase === "ended", null, { timeout: 60_000 });
  await page.waitForFunction(() => Boolean(document.querySelector('[data-testid="neo-picker"]')), null, { timeout: 60_000 });
  await settleCamera(page, 1500);
}
async function pick(page, value) {
  await page.evaluate((v) => {
    const s = document.querySelector('[data-testid="neo-picker"]');
    s.value = v;
    s.dispatchEvent(new Event("change", { bubbles: true }));
  }, value);
  await page.waitForFunction((v) => window.__tour.getScene().neoViewTarget === v, value, { timeout: 60_000 });
  return settleCamera(page);
}
async function backToEarth(page) {
  await page.evaluate(() => (document.querySelector('[data-testid="neo-view-back"]') ?? document.querySelector('[data-testid="neo-view-back-top"]'))?.click());
  await page.waitForFunction(() => window.__tour.getScene().neoViewTarget === null, null, { timeout: 60_000 });
  await page.waitForFunction(() => Boolean(document.querySelector('[data-testid="neo-picker"]')), null, { timeout: 60_000 });
  await settleCamera(page, 1500);
}
const pickerOptions = (page) => page.evaluate(() => [...document.querySelectorAll('[data-testid="neo-picker"] option')].map((o) => ({ value: o.value, text: o.textContent })).filter((o) => o.value));

/** Click a control and sample the camera every ~50 ms until it settles; report continuity. */
async function sampledMove(page, testid) {
  await page.evaluate(() => {
    window.__move = [];
    window.__moveTimer = setInterval(() => {
      const p = window.__scene.get().camera.position;
      window.__move.push({ t: performance.now(), x: p.x, y: p.y, z: p.z, f: window.__cam.length });
    }, 50);
  });
  await page.evaluate((id) => document.querySelector(`[data-testid="${id}"]`).click(), testid);
  await page.waitForFunction((id) => Boolean(id), testid);
  await page.waitForTimeout(500);
  await settleCamera(page, 2500);
  const samples = await page.evaluate(() => {
    clearInterval(window.__moveTimer);
    return window.__move;
  });
  return samples;
}
function continuity(sec, name, samples) {
  const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const first = samples[0];
  const last = samples[samples.length - 1];
  const total = d(first, last);
  let largest = 0;
  let at = 0;
  let largestFrame = 0;
  const distinct = [samples[0]];
  for (let i = 1; i < samples.length; i += 1) {
    const j = d(samples[i - 1], samples[i]);
    if (j > largest) { largest = j; at = i; }
    if (d(distinct[distinct.length - 1], samples[i]) > 0) distinct.push(samples[i]);
  }
  for (let i = 1; i < distinct.length; i += 1) largestFrame = Math.max(largestFrame, d(distinct[i - 1], distinct[i]));
  const share = total > 0 ? largest / total : 0;
  const gap = at > 0 ? samples[at].t - samples[at - 1].t : 0;
  const frames = new Set(samples.map((s) => s.f)).size;
  info(sec, `${name}: ${samples.length} samples over ${rr((last.t - first.t) / 1000, 1)} s, total move ${rr(total, 4)}, ${distinct.length} distinct positions (frames), largest jump between consecutive 50 ms samples ${rr(share * 100, 1)}% (time gap ${rr(gap, 0)} ms); largest jump between distinct frames ${rr((total > 0 ? largestFrame / total : 0) * 100, 1)}%`);
  // Real clock: SwiftShader frames are 0.5 to 1.5 s apart, so this only shows how sparse the frames are.
  // Not asserted; the `cont` section (driven clock, one frame per 50 ms) holds the continuity check.
  info(sec, `${name} (real clock, not asserted: ${distinct.length} distinct frames in the move; see the cont section for the driven-clock check)`);
}

async function freeSection(size, fixture) {
  const sec0 = `free ${size} ${fixture}`;
  const { ctx, page } = await openPage({ size, fixture });
  try {
    await enterFree(page);
    const opts = await pickerOptions(page);
    info(sec0, `picker options: ${opts.map((o) => o.value).join(", ")}`);
    const pha = `fx-${fixture}-${fixture === "far" ? 2 : 3}`;
    const far = opts[opts.length - 1].value;
    await pick(page, pha);
    let sec = `${sec0} ${pha}`;
    report(sec, await measure(page), { expectBadge: true });
    info(sec, `shot ${await shot(page, `${fixture}-${size}-free-${pha}`)}`);
    // Next then Prev, sampled.
    continuity(sec, "Next NEO", await sampledMove(page, "neo-view-next"));
    sec = `${sec0} after next`;
    report(sec, await measure(page));
    info(sec, `shot ${await shot(page, `${fixture}-${size}-free-after-next`)}`);
    continuity(sec, "Previous NEO", await sampledMove(page, "neo-view-prev"));
    sec = `${sec0} after prev`;
    report(sec, await measure(page));
    info(sec, `shot ${await shot(page, `${fixture}-${size}-free-after-prev`)}`);
    // The farthest NEO of the day, through the picker.
    await backToEarth(page);
    await pick(page, far);
    sec = `${sec0} farthest ${far}`;
    report(sec, await measure(page));
    info(sec, `shot ${await shot(page, `${fixture}-${size}-free-farthest`)}`);
  } finally {
    await ctx.close();
  }
}

/**
 * Next and Previous on Playwright's driven clock, so every 50 ms is one frame whatever the
 * renderer's speed: the camera is read after each frame, and the largest jump between consecutive
 * frames is a share of the whole move.
 */
async function contSection(size, fixture) {
  const sec = `cont ${size} ${fixture}`;
  const { ctx, page } = await openPage({ size, fixture, clock: true });
  const camPos = () => page.evaluate(() => {
    const p = window.__scene.get().camera.position;
    return [p.x, p.y, p.z];
  });
  const step = (ms) => page.clock.fastForward(ms);
  const driveUntil = async (ms, max, pred) => {
    for (let i = 0; i < max; i += 1) {
      await step(ms);
      if (await page.evaluate(pred)) return i + 1;
    }
    return -1;
  };
  const driveStill = async (ms = 100, quiet = 8, max = 300) => {
    let last = await camPos();
    let still = 0;
    for (let i = 0; i < max; i += 1) {
      await step(ms);
      const p = await camPos();
      if (Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]) < 1e-7 * Math.hypot(...p)) still += 1;
      else still = 0;
      last = p;
      if (still >= quiet) return i + 1;
    }
    return -1;
  };
  try {
    const at = await page.evaluate(() => Date.now());
    await page.clock.pauseAt(at + 1000);
    await page.evaluate(() => document.querySelector('[data-testid="tour-skip"]')?.click());
    const n1 = await driveUntil(100, 300, () => window.__tour.getTour().phase === "ended" && Boolean(document.querySelector('[data-testid="neo-picker"]')));
    await driveStill();
    const pha = `fx-${fixture}-${fixture === "far" ? 2 : 3}`;
    await page.evaluate((v) => {
      const s = document.querySelector('[data-testid="neo-picker"]');
      s.value = v;
      s.dispatchEvent(new Event("change", { bubbles: true }));
    }, pha);
    const n2 = await driveUntil(100, 300, () => window.__tour.getScene().neoViewTarget !== null);
    const n3 = await driveStill();
    info(sec, `driven: ended after ${n1} frames, view entered after ${n2}, still after ${n3} more`);
    report(`${sec} ${pha}`, await measure(page), { expectBadge: true });
    info(sec, `shot ${await shot(page, `${fixture}-${size}-cont-${pha}`)}`);
    for (const [name, id] of [["Next NEO", "neo-view-next"], ["Previous NEO", "neo-view-prev"]]) {
      const before = await camPos();
      const frames = [before];
      await page.evaluate((i) => document.querySelector(`[data-testid="${i}"]`).click(), id);
      let still = 0;
      for (let i = 0; i < 400; i += 1) {
        await step(50);
        const p = await camPos();
        const l = frames[frames.length - 1];
        if (Math.hypot(p[0] - l[0], p[1] - l[1], p[2] - l[2]) < 1e-7 * Math.hypot(...p)) still += 1;
        else still = 0;
        frames.push(p);
        if (still >= 20 && i > 10) break;
      }
      const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      const total = d(frames[0], frames[frames.length - 1]);
      let largest = 0;
      let at_ = 0;
      let movingFrames = 0;
      for (let i = 1; i < frames.length; i += 1) {
        const j = d(frames[i - 1], frames[i]);
        if (j > 1e-7 * total) movingFrames += 1;
        if (j > largest) { largest = j; at_ = i; }
      }
      const share = total > 0 ? largest / total : 1;
      info(sec, `${name}: ${frames.length - 1} frames of 50 ms, ${movingFrames} with movement; total move ${rr(total, 3)}; largest jump between consecutive frames ${rr(share * 100, 1)}% at frame ${at_} (${rr(at_ * 0.05, 2)} s after the click)`);
      check(sec, `${name}: no single 50 ms frame covers more than 25% of the move`, total > 0 && share <= 0.25, `${rr(share * 100, 1)}%, ${movingFrames} moving frames`);
      await driveStill();
      report(`${sec} after ${name}`, await measure(page));
      info(sec, `shot ${await shot(page, `${fixture}-${size}-cont-after-${id}`).catch((e) => `not taken (${String(e).slice(0, 60)})`)}`);
    }
  } finally {
    await ctx.close();
  }
}

async function dragSection(fixture) {
  const sec = `drag desktop ${fixture}`;
  const { ctx, page } = await openPage({ size: "desktop", fixture });
  try {
    await enterFree(page);
    await pick(page, `fx-${fixture}-2`);
    const m0 = await measure(page);
    const [cx, cy] = m0.rock.center;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    for (let i = 1; i <= 10; i += 1) {
      await page.mouse.move(cx + i * 20, cy);
      await page.waitForTimeout(80);
    }
    await page.mouse.up();
    await settleCamera(page, 3000);
    const m = await measure(page);
    info(sec, `after the drag: view target ${m.target} (was ${m0.target}); camera moved ${rr(Math.hypot(...m.camera.map((v, i) => v - m0.camera[i])), 4)}; Earth in frame ${m.earth.inFrame} at ${rr(m.earth.x)}, ${rr(m.earth.y)}; edge marker visible ${m.edgeMarker.visible}; card visible ${m.card.visible}; rock center ${m.rock ? J(rb(m.rock.center)) : "none"}; Earth label visible ${m.earthLabel.visible}; Moon in frame ${m.moon?.inFrame}`);
    info(sec, `shot ${await shot(page, `${fixture}-desktop-after-drag`)}`);
  } finally {
    await ctx.close();
  }
}

async function wheelSection(fixture) {
  const sec = `wheel desktop ${fixture}`;
  const { ctx, page } = await openPage({ size: "desktop", fixture });
  try {
    await enterFree(page);
    await pick(page, `fx-${fixture}-2`);
    const m0 = await measure(page);
    const [cx, cy] = m0.rock.center;
    await page.mouse.move(cx, cy);
    await page.mouse.wheel(0, 300);
    await settleCamera(page, 3000);
    const m = await measure(page);
    info(sec, `after the wheel: view target ${m.target} (was ${m0.target}); camera moved ${rr(Math.hypot(...m.camera.map((v, i) => v - m0.camera[i])), 4)}; camera distance to origin ${rr(Math.hypot(...m0.camera), 4)} -> ${rr(Math.hypot(...m.camera), 4)}; Earth in frame ${m.earth.inFrame} at ${rr(m.earth.x)}, ${rr(m.earth.y)}; edge marker visible ${m.edgeMarker.visible}; card visible ${m.card.visible}; rock box ${m.rock ? J(rb(m.rock.box)) : "none"}`);
    info(sec, `shot ${await shot(page, `${fixture}-desktop-after-wheel`)}`);
  } finally {
    await ctx.close();
  }
}

async function reducedSection(size) {
  const sec = `reduced ${size} far`;
  const { ctx, page } = await openPage({ size, fixture: "far", reduced: true });
  try {
    // Step to the beat before the rock, then press once and watch the frames.
    const start = Date.now();
    while (Date.now() - start < 120_000) {
      const s = await tourState(page);
      if (s.beat === "light" || s.beat === "rock") break;
      await page.keyboard.press("ArrowDown");
      await page.waitForTimeout(1500);
    }
    let s = await tourState(page);
    if (s.beat !== "rock") {
      await page.waitForTimeout(2500);
      await page.evaluate(() => (window.__mark = window.__cam.length));
      await page.keyboard.press("ArrowDown");
      await page.waitForFunction(() => window.__tour.getTour().beat?.id === "rock", null, { timeout: 30_000 }).catch(() => {});
    } else {
      await page.evaluate(() => (window.__mark = 0));
    }
    s = await tourState(page);
    check(sec, "reached beat 4", s.beat === "rock", J(s));
    await settleCamera(page, 4000);
    const data = await page.evaluate(() => ({ mark: window.__mark, cam: window.__cam }));
    const cam = data.cam;
    const fromRock = cam.findIndex((c, i) => i >= Math.max(0, data.mark - 1) && c.beat === "rock");
    const pre = cam[Math.max(0, fromRock - 1)];
    const finalP = cam[cam.length - 1];
    const dd = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    const total = dd(pre, finalP);
    let arrive = -1;
    for (let i = fromRock; i < cam.length; i += 1) if (dd(cam[i], finalP) < 0.01 * total) { arrive = i - fromRock; break; }
    const gapMs = arrive >= 0 ? cam[fromRock + arrive].t - cam[fromRock].t : null;
    info(sec, `rock beat first frame index ${fromRock}; move ${rr(total, 4)}; camera within 1% of its final pose after ${arrive} frame(s) after the beat's first (${rr(gapMs, 0)} ms)`);
    check(sec, "the move cuts: camera at the pose within two frames of the beat's start", arrive >= 0 && arrive <= 2, `${arrive} frames`);
    // The rock stays still.
    const q = () => page.evaluate(() => {
      const t = window.__tour.getScene().neoViewTarget;
      const o = window.__scene.get().scene.getObjectByName(`neo-body-${t}`);
      return o ? [o.quaternion.x, o.quaternion.y, o.quaternion.z, o.quaternion.w] : null;
    });
    const q1 = await q();
    await page.waitForTimeout(1000);
    const q2 = await q();
    const dq = q1 && q2 ? Math.max(...q1.map((v, i) => Math.abs(v - q2[i]))) : null;
    info(sec, `rock quaternion ${J(q1?.map((v) => rr(v, 5)))} then ${J(q2?.map((v) => rr(v, 5)))} 1 s later, largest component difference ${dq}`);
    check(sec, "the rock does not spin", dq !== null && dq < 1e-6, `${dq}`);
    const m = await measure(page);
    report(sec, m, { tour: true });
    check(sec, "the caption card and two discs are shown", m.card.visible && m.texts.twoDiscsRole === "img" && Boolean(m.texts.twoDiscsAria));
    info(sec, `shot ${await shot(page, `far-${size}-reduced-beat4`)}`);
  } finally {
    await ctx.close();
  }
}

async function ariaSection() {
  const sec = "aria desktop far";
  const { ctx, page } = await openPage({ size: "desktop", fixture: "far" });
  try {
    check(sec, "reached beat 4", await toBeat4(page));
    await settleCamera(page);
    const m = await measure(page);
    const snap = await page.locator("body").ariaSnapshot({ timeout: 60_000 });
    const count = (needle) => (needle ? snap.split(needle).length - 1 : -1);
    // The caption's own text ends with the "NASA" source tag, which the snapshot spaces off.
    const items = { caption: m.texts.caption?.replace(/NASA$/, "").trim(), passLine: m.texts.passLine, classification: m.texts.classification };
    for (const [k, v] of Object.entries(items)) {
      const c = count(v);
      check(sec, `the ${k} appears once in the accessibility snapshot`, c === 1, `${c} time(s): ${J(v)}`);
    }
    const arr = snap.split("\n");
    const imgLines = arr.filter((l) => /\bimg\b/.test(l));
    info(sec, `image lines in the snapshot: ${J(imgLines.map((l) => l.trim()))}`);
    check(sec, "the two-disc image has its text equivalent in the snapshot", Boolean(m.texts.twoDiscsAria) && imgLines.some((l) => l.includes(m.texts.twoDiscsAria.slice(0, 40))), `aria-label ${J(m.texts.twoDiscsAria)}`);
    const at = arr.findIndex((l) => m.texts.caption && l.includes(m.texts.caption.slice(0, 30)));
    const from = Math.max(0, at - 6);
    out(`--- snapshot excerpt (lines ${from + 1} to ${Math.min(arr.length, at + 24)} of ${arr.length}) ---`);
    for (const l of arr.slice(from, at + 24)) out(l);
    out("--- end excerpt ---");
  } finally {
    await ctx.close();
  }
}

// ---------------------------------------------------------------------------
// overlay: the open list and the NEO panel must paint over the beat-4 caption card (red1 section).
const gridHit = (page, sel, box) =>
  page.evaluate(
    ({ sel, box }) => {
      const root = document.querySelector(sel);
      const desc = (el) => (el ? `${el.tagName.toLowerCase()}${el.dataset?.testid ? `[${el.dataset.testid}]` : ""}${el.id ? `#${el.id}` : ""}` : "none");
      let inside = 0;
      const outside = [];
      for (let i = 0; i < 7; i += 1) for (let j = 0; j < 7; j += 1) {
        const x = box[0] + ((i + 0.5) / 7) * (box[2] - box[0]);
        const y = box[1] + ((j + 0.5) / 7) * (box[3] - box[1]);
        const el = document.elementFromPoint(x, y);
        if (root && el && root.contains(el)) inside += 1;
        else outside.push(desc(el));
      }
      const tally = {};
      for (const d of outside) tally[d] = (tally[d] ?? 0) + 1;
      return { inside, total: 49, tally };
    },
    { sel, box },
  );

/** The caption card's box (clipped to the viewport) and the box of `selector`. */
const domBoxes = (page, selector) =>
  page.evaluate((sel) => {
    const b = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return [r.left, r.top, r.right, r.bottom];
    };
    const cb = b(document.querySelector('[data-testid="neo-view-hud"]'));
    const clipped = cb ? [Math.max(0, cb[0]), Math.max(0, cb[1]), Math.min(innerWidth, cb[2]), Math.min(innerHeight, cb[3])] : null;
    return { card: clipped, el: b(document.querySelector(sel)), vw: innerWidth, vh: innerHeight };
  }, selector);

async function overlapCheck(page, sec, what, sel) {
  const b = await domBoxes(page, sel);
  if (!b.el) {
    check(sec, `the ${what} opens`, false, `nothing matches ${sel}`);
    return;
  }
  const x0 = b.card ? Math.max(b.card[0], b.el[0]) : 0;
  const y0 = b.card ? Math.max(b.card[1], b.el[1]) : 0;
  const x1 = b.card ? Math.min(b.card[2], b.el[2]) : 0;
  const y1 = b.card ? Math.min(b.card[3], b.el[3]) : 0;
  if (!b.card || x1 <= x0 || y1 <= y0) {
    info(sec, `${what}: no intersection with the caption card (card ${J(rb(b.card))}, ${what} ${J(rb(b.el))}); not a pass`);
    return;
  }
  const g = await gridHit(page, sel, [x0, y0, x1, y1]);
  check(sec, `${what} paints over the caption card: all 49 grid points in the overlap hit the ${what}`, g.inside === g.total, `${g.inside}/49 hit the ${what}; overlap ${J(rb([x0, y0, x1, y1]))}; elsewhere hit ${J(g.tally)}`);
}

async function overlayCase(size, fixture, mode) {
  const sec = `overlay ${size} ${fixture} ${mode}`;
  const { ctx, page } = await openPage({ size, fixture });
  try {
    if (mode === "beat4") {
      const ok = await toBeat4(page);
      check(sec, "the tour reaches beat 4 (rock)", ok);
      if (!ok) return;
    } else {
      await enterFree(page);
      await pick(page, `fx-${fixture}-${fixture === "far" ? 2 : 3}`);
    }
    await settleCamera(page);
    const pre = await domBoxes(page, "body");
    check(sec, "the caption card is on screen before anything opens", Boolean(pre.card) && pre.card[2] > pre.card[0] && pre.card[3] > pre.card[1], J(rb(pre.card)));
    // The list: the header button "Today's NEOs list".
    await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Today's NEOs list")?.click());
    await page.waitForSelector("#accessible-neo-list-drawer", { timeout: 30_000 }).catch(() => {});
    await page.waitForTimeout(800);
    await overlapCheck(page, sec, "list", "#accessible-neo-list-drawer");
    info(sec, `list shot ${await shot(page, `${fixture}-${size}-${mode}-list`)}`);
    // The panel: "Open panel" on the first NEO in the list; the list closes and the panel opens.
    await page.evaluate(() => document.querySelector('[data-testid^="list-open-panel-"]')?.click());
    await page.waitForSelector('[data-testid="neo-panel"]', { timeout: 30_000 }).catch(() => {});
    await page.waitForTimeout(800);
    const st = await tourState(page);
    info(sec, `after Open panel: view target ${st.target}, beat ${st.beat}`);
    await overlapCheck(page, sec, "panel", '[data-testid="neo-panel"]');
    info(sec, `panel shot ${await shot(page, `${fixture}-${size}-${mode}-panel`)}`);
  } finally {
    await ctx.close();
  }
}

// ---------------------------------------------------------------------------
// scroll: a caption card that overflows says so (neo-view-caption-more) and scrolls to its link.
async function scrollCase(size, fixture) {
  const sec = `scroll ${size} ${fixture}`;
  const { ctx, page } = await openPage({ size, fixture });
  try {
    const ok = await toBeat4(page);
    check(sec, "the tour reaches beat 4 (rock)", ok);
    if (!ok) return;
    await settleCamera(page);
    const read = () =>
      page.evaluate(() => {
        const card = document.querySelector('[data-testid="neo-view-hud"]');
        const link = document.querySelector('[data-testid="neo-view-nasa-link"]');
        const cue = document.querySelector('[data-testid="neo-view-caption-more"]');
        const rect = (el) => {
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return [r.left, r.top, r.right, r.bottom];
        };
        const cueBox = rect(cue);
        const cueVisible = Boolean(cue && cueBox && cueBox[2] > cueBox[0] && cueBox[3] > cueBox[1] && cue.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && cueBox[2] > 0 && cueBox[0] < innerWidth && cueBox[3] > 0 && cueBox[1] < innerHeight);
        const cr = rect(card);
        const clipped = cr ? [Math.max(0, cr[0]), Math.max(0, cr[1]), Math.min(innerWidth, cr[2]), Math.min(innerHeight, cr[3])] : null;
        return { scrollHeight: card?.scrollHeight, clientHeight: card?.clientHeight, scrollTop: card?.scrollTop, card: clipped, link: rect(link), linkText: link?.textContent?.trim() ?? null, cuePresent: Boolean(cue), cueVisible, vw: innerWidth, vh: innerHeight };
      });
    const m0 = await read();
    const overflow = m0.scrollHeight > m0.clientHeight;
    info(sec, `card scrollHeight ${m0.scrollHeight}, clientHeight ${m0.clientHeight}, scrollTop ${m0.scrollTop}; card box ${J(rb(m0.card))}; link box ${J(rb(m0.link))} ${J(m0.linkText)}; viewport ${m0.vw}x${m0.vh}; cue present ${m0.cuePresent}, visible ${m0.cueVisible}`);
    info(sec, `shot ${await shot(page, `${fixture}-${size}-scroll-top`)}`);
    if (overflow) check(sec, "the card overflows, so the cue neo-view-caption-more is visible", m0.cueVisible, `cue present ${m0.cuePresent}`);
    else info(sec, "the card does not overflow at this size; no cue required");
    await page.evaluate(() => {
      const card = document.querySelector('[data-testid="neo-view-hud"]');
      card.scrollTop = card.scrollHeight;
    });
    await page.waitForTimeout(800);
    const m1 = await read();
    info(sec, `after scrolling to the bottom: scrollTop ${m1.scrollTop}; card box ${J(rb(m1.card))}; link box ${J(rb(m1.link))}; cue present ${m1.cuePresent}, visible ${m1.cueVisible}`);
    info(sec, `shot ${await shot(page, `${fixture}-${size}-scroll-bottom`)}`);
    const inBox = (a, b, tol = 0.5) => a && b && a[0] >= b[0] - tol && a[1] >= b[1] - tol && a[2] <= b[2] + tol && a[3] <= b[3] + tol;
    check(sec, "at the bottom, the NASA link is fully inside the card's visible box", inBox(m1.link, m1.card), `link ${J(rb(m1.link))} card ${J(rb(m1.card))}`);
    check(sec, "at the bottom, the NASA link is fully inside the viewport", inBox(m1.link, [0, 0, m1.vw, m1.vh]), `link ${J(rb(m1.link))} viewport ${m1.vw}x${m1.vh}`);
    if (overflow) check(sec, "at the bottom, the cue (shown at the top) is hidden", m0.cueVisible && !m1.cueVisible, `cue before ${m0.cueVisible}, after ${m1.cueVisible}`);
    else check(sec, "at the bottom, the cue is hidden", !m1.cueVisible, `cue ${m1.cueVisible}`);
  } finally {
    await ctx.close();
  }
}

// ---------------------------------------------------------------------------
try {
  out(`# guided-tour 05 runtime check, label ${LABEL}, base ${BASE}, ${new Date().toISOString()}`);
  const days = args.fixture ? [args.fixture] : ["far", "close"];
  const combos = [["desktop", "far"], ["desktop", "close"], ["phone", "far"], ["phone", "close"]].filter(([, f]) => days.includes(f));
  const run = async (name, fn) => {
    try {
      await fn();
    } catch (e) {
      fail += 1;
      out(`FAIL [${name}] section threw | ${String(e?.message ?? e).slice(0, 400)}`);
    }
  };
  if (want("beat4")) for (const [s, f] of combos) await run(`beat4 ${s} ${f}`, () => beat4Section(s, f, `${f}-${s === "desktop" ? 1280 : 390}-beat4`));
  if (want("free")) for (const [s, f] of combos) await run(`free ${s} ${f}`, () => freeSection(s, f));
  if (want("cont")) for (const [s, f] of combos) await run(`cont ${s} ${f}`, () => contSection(s, f));
  if (want("drag")) for (const f of days) await run(`drag ${f}`, () => dragSection(f));
  if (want("wheel")) for (const f of days) await run(`wheel ${f}`, () => wheelSection(f));
  if (want("reduced")) for (const s of ["desktop", "phone"]) await run(`reduced ${s}`, () => reducedSection(s));
  if (want("aria")) await run("aria", ariaSection);
  if (ONLY && ONLY.has("probe")) {
    await run("probe", async () => {
      const { ctx, page } = await openPage({ size: "phone", fixture: "far" });
      try {
        await toBeat4(page);
        await page.waitForTimeout(8000);
        for (let k = 0; k < 6; k += 1) {
          await page.waitForTimeout(2000);
          const d = await page.evaluate(() => {
            const a = window.__cam;
            const l = a[a.length - 1];
            const p = a[a.length - 8] ?? a[0];
            return { frames: a.length, dt: l.t - p.t, d: Math.hypot(l.x - p.x, l.y - p.y, l.z - p.z), pos: [l.x, l.y, l.z] };
          });
          info("probe", J(d));
        }
      } finally {
        await ctx.close();
      }
    });
  }
  if (want("overlay")) {
    for (const [s_, f, mode] of [["desktop", "far", "beat4"], ["desktop", "close", "beat4"], ["phone", "far", "beat4"], ["phone", "far", "free"]]) await run(`overlay ${s_} ${f} ${mode}`, () => overlayCase(s_, f, mode));
  }
  if (want("scroll")) {
    for (const [s_, f] of [["phone", "far"], ["phone664", "far"], ["phone664", "close"]]) await run(`scroll ${s_} ${f}`, () => scrollCase(s_, f));
  }
  if (want("big")) await run("big", () => beat4Section("big", "far", "far-1877-beat4"));
  check("page", "no page errors", pageErrors.length === 0, pageErrors.slice(0, 5).join(" | "));
  out(`# ${pass} passed, ${fail} failed`);
} catch (e) {
  out(`ERROR ${String(e?.stack ?? e).slice(0, 1500)}`);
} finally {
  await browser.close();
}
