/**
 * `master`, for comparison with this branch's phone Skip from beat 4: a phone leaves a NEO view
 * on the far fixture day. Run against a `master` dev server started with
 * `./wf baseline -- npx next dev --webpack -p 3042`:
 *
 *   BASE_URL=http://localhost:3042 node master-phone-leave.mjs
 *
 * Writes master-phone-leave.txt and shots/master-phone-far-leave-neo-view-*.png.
 */
import fs from "node:fs";
import path from "node:path";
import { HERE, PHONE, chromium, click, largestJump, launch, layoutR, scene, settle, sleep, startSampling } from "./lib.mjs";

void chromium;
const lines = [];
const say = (line) => {
  lines.push(line);
  console.log(line);
  fs.writeFileSync(path.join(HERE, "master-phone-leave.txt"), `${lines.join("\n")}\n`);
};
const SHOTS = path.join(HERE, "shots");
const browser = await launch();
try {
  const ctx = await browser.newContext({ viewport: PHONE, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await page.goto(`${process.env.BASE_URL}/?fixture=far`, { waitUntil: "domcontentloaded" });
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await page.waitForFunction(() => Boolean(window.__scene), null, { timeout: 90000 });
  say(`INFO  master has a tour: ${await page.evaluate(() => Boolean(document.querySelector('[data-testid="tour-hud"]')))}`);
  // Free exploration first (Skip, if this `master` has the tour), then a NEO's view from its panel.
  const skip = page.locator('[data-testid="tour-skip"]');
  if (await skip.count()) {
    await skip.click({ timeout: 10000 });
    say("INFO  pressed master's Skip to reach free exploration");
  }
  await sleep(8000);
  const opened = (await settle(page)).state;
  say(`INFO  master phone-far at the opening's end: camera ${opened.dist}; layout ${layoutR(opened)}`);
  await page.locator('[data-testid="neo-label-fx-far-1"]').click({ timeout: 15000 });
  await click(page, "neo-view-from-here");
  await page.waitForSelector('[data-testid="neo-view-hud"]', { timeout: 15000 });
  const inView = (await settle(page)).state;
  say(`INFO  master phone-far in the NEO view: camera ${inView.dist}; layout ${layoutR(inView)}`);
  await page.screenshot({ path: path.join(SHOTS, "master-phone-far-leave-neo-view-0-before.png") });
  const stop = await startSampling(page);
  await sleep(300);
  const back = page.locator('[data-testid="neo-view-back"]:visible, [data-testid="neo-view-back-top"]:visible').first();
  await back.click({ timeout: 10000 });
  let waited = 0;
  for (const ms of [400, 900, 1600, 2400]) {
    await sleep(ms - waited);
    waited = ms;
    await page.screenshot({ path: path.join(SHOTS, `master-phone-far-leave-neo-view-${ms}ms.png`) });
  }
  await sleep(2500);
  const samples = await stop();
  say(`INFO  master phone-far leaving a NEO view, layout every 100 ms: ${samples.map((s) => `${s.t}:${s.layoutR}`).join(" ")}`);
  say(`INFO  master phone-far leaving a NEO view, camera every 100 ms: ${samples.map((s) => `${s.t}:${s.dist}`).join(" ")}`);
  const layout = largestJump(samples, "layoutR");
  const camera = largestJump(samples, "dist", { log: true });
  say(`INFO  master phone-far largest change between two samples: layout ${layout.jump} of ${layout.range} (${Math.round(layout.share * 100)}%); camera, in log10(distance), ${camera.jump} of ${camera.range} (${Math.round(camera.share * 100)}%)`);
  const end = (await settle(page)).state;
  await page.screenshot({ path: path.join(SHOTS, "master-phone-far-leave-neo-view-end.png") });
  say(`INFO  master phone-far after leaving: camera ${end.dist}; layout ${layoutR(end)}; target ${JSON.stringify(end.target)}`);
} finally {
  await browser.close();
}
