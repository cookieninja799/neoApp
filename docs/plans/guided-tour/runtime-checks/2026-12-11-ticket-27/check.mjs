/**
 * Runtime check for guided-tour ticket 27 (a thin horizontal line across the opening Earth).
 *
 * Usage (dev server: `npx next dev -p 3048`):
 *   node check.mjs                  writes output.txt and shots/
 *   node check.mjs --label=before   output-before.txt and shots-before/: a run on other code
 *                                   leaves this folder's committed output alone
 *
 * Each case runs twice: on the GPU (ANGLE Metal) and on SwiftShader (software).
 * The line is read from the pixels, not from the code: with the HUD hidden, a screen row where
 * most of the pixels outside Earth's disc are lit is a line. Stars are single pixels and never
 * fill a row.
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
const BASE = args.base ?? "http://localhost:3048";
const LABEL = args.label ?? null;
const SHOTS = path.join(HERE, LABEL ? `shots-${LABEL}` : "shots");
const OUTPUT = path.join(HERE, LABEL ? `output-${LABEL}.txt` : "output.txt");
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
}

const RENDERERS = {
  metal: ["--use-gl=angle", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"],
  swiftshader: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
};
const SIZES = {
  desktop: { viewport: { width: 1280, height: 800 } },
  phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 },
};
const pageErrors = [];

async function openPage(browser, size, fixture) {
  const ctx = await browser.newContext(SIZES[size]);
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
  await page.waitForTimeout(1500);
  return { ctx, page };
}

const state = (page) =>
  page.evaluate(() => {
    const g = window.__scene.get();
    const t = window.__tour.getTour();
    const gl = g.gl.getContext();
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const rings = {};
    for (const name of ["moon-orbit-ring", "ruler-ring-10", "ruler-ring-100"]) {
      const o = g.scene.getObjectByName(name);
      let visible = Boolean(o);
      for (let p = o; p; p = p.parent) visible = visible && p.visible;
      rings[name] = visible ? Number(o.material.opacity.toFixed(3)) : 0;
    }
    return {
      beat: t.phase === "ended" ? "ended" : (t.beat?.id ?? "none"),
      distance: g.camera.position.length(),
      renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "unknown",
      rings,
      ringLabels: [...document.querySelectorAll('[data-testid^="ruler-ring-label-"]')]
        .filter((e) => {
          const cs = getComputedStyle(e);
          return cs.display !== "none" && cs.visibility !== "hidden" && Number(cs.opacity) > 0;
        })
        .map((e) => e.getAttribute("data-testid").replace("ruler-ring-label-", "")),
    };
  });

/** The longest-lit screen row outside Earth's disc, read from a shot with only the canvas shown. */
async function lineRow(page) {
  const style = await page.addStyleTag({
    content: "body * { visibility: hidden !important; } canvas { visibility: visible !important; }",
  });
  await page.waitForTimeout(300);
  const png = (await page.screenshot()).toString("base64");
  await style.evaluate((el) => el.remove());
  return page.evaluate(async (data) => {
    const img = new Image();
    img.src = `data:image/png;base64,${data}`;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0);
    const px = ctx.getImageData(0, 0, c.width, c.height).data;
    const g = window.__scene.get();
    const cam = g.camera;
    const d = cam.position.length();
    const fov = (cam.fov * Math.PI) / 180;
    const r = (g.size.height / 2) * (Math.tan(Math.asin(Math.min(1, 1 / d))) / Math.tan(fov / 2));
    const v = cam.position.clone().set(0, 0, 0).project(cam);
    const box = g.gl.domElement.getBoundingClientRect();
    const ex = box.left + ((v.x + 1) / 2) * g.size.width;
    const ey = box.top + ((1 - v.y) / 2) * g.size.height;
    let best = { y: -1, share: 0, lit: 0, of: 0 };
    for (let y = 0; y < c.height; y += 1) {
      let lit = 0;
      let of = 0;
      for (let x = 0; x < c.width; x += 1) {
        if (Math.hypot(x - ex, y - ey) < r * 1.12) continue;
        of += 1;
        const i = (y * c.width + x) * 4;
        // The Scene's background is #050814.
        if (Math.abs(px[i] - 5) + Math.abs(px[i + 1] - 8) + Math.abs(px[i + 2] - 20) > 24) lit += 1;
      }
      if (of >= 30 && lit / of > best.share) best = { y, share: lit / of, lit, of };
    }
    return best;
  }, png);
}

for (const [renderer, launchArgs] of Object.entries(RENDERERS)) {
  const browser = await chromium.launch({ headless: true, args: launchArgs });
  for (const size of Object.keys(SIZES)) {
    for (const fixture of ["far", "close"]) {
      const S = `${renderer} ${size} ${fixture}`;
      const { ctx, page } = await openPage(browser, size, fixture);
      try {
        await page.screenshot({ path: path.join(SHOTS, `${renderer}-${size}-${fixture}-beat1.png`) });
        const s = await state(page);
        const row = await lineRow(page);
        out(`INFO [${S}] renderer: ${s.renderer}; camera ${s.distance.toFixed(2)} Earth radii; rings ${JSON.stringify(s.rings)}`);
        check(S, "the page is at beat 1", s.beat === "intro", s.beat);
        check(
          S,
          "no horizontal line: no screen row is more than half lit outside Earth's disc",
          row.share < 0.5,
          `most lit row y=${row.y}: ${row.lit} of ${row.of} px (${(row.share * 100).toFixed(0)}%)`,
        );
        check(
          S,
          "none of the three rings is drawn at beat 1",
          Object.values(s.rings).every((o) => o === 0),
          JSON.stringify(s.rings),
        );

        // The ruler still has its rings where the camera is far: beat 3, light.
        if (renderer === "metal") {
          for (let i = 0; i < 2; i += 1) {
            await page.click('[data-testid="tour-next"]');
            await page.waitForTimeout(i === 0 ? 800 : 4000);
          }
          const light = await state(page);
          await page.screenshot({ path: path.join(SHOTS, `${renderer}-${size}-${fixture}-beat-light.png`) });
          check(
            S,
            "at the light beat the 10 and 100 rings are drawn at 0.28",
            light.beat === "light" && light.rings["ruler-ring-10"] === 0.28 && light.rings["ruler-ring-100"] === 0.28,
            `beat ${light.beat}, ${JSON.stringify(light.rings)}, labels ${light.ringLabels.join(",") || "none"}`,
          );

          // Free exploration at the Earth stop: as close as the opening.
          await page.click('[data-testid="tour-skip"]');
          await page.waitForFunction(() => window.__tour.getTour().phase === "ended", null, { timeout: 30_000 });
          await page.waitForTimeout(1500);
          await page.click('[data-testid="stop-earth"]');
          await page.waitForFunction(() => window.__scene.get().camera.position.length() < 8, null, { timeout: 45_000 });
          await page.waitForTimeout(2000);
          const earth = await state(page);
          const earthRow = await lineRow(page);
          await page.screenshot({ path: path.join(SHOTS, `${renderer}-${size}-${fixture}-earth-stop.png`) });
          check(S, "at the Earth stop: no horizontal line", earthRow.share < 0.5, `${(earthRow.share * 100).toFixed(0)}% at y=${earthRow.y}`);
          check(
            S,
            "at the Earth stop no label for a ring that is not drawn (10, 100)",
            !earth.ringLabels.includes("10") && !earth.ringLabels.includes("100"),
            `labels ${earth.ringLabels.join(",") || "none"}`,
          );
        }
      } catch (error) {
        check(S, "the section ran", false, String(error).slice(0, 300));
      } finally {
        await ctx.close();
      }
    }
  }
  await browser.close();
}

check("all", "no page errors", pageErrors.length === 0, pageErrors.join("; "));
out(`\n${passCount} passed, ${failCount} failed`);
fs.writeFileSync(OUTPUT, `${lines.join("\n")}\n`);
process.exit(failCount ? 1 : 0);
