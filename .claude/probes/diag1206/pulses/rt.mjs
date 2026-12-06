// diag1206 E: what the pulses' fade does at each move, in real time (no pinned clocks). Per rAF it records
// paintClock, pulseBorn, the fade (smoothstep of (clock - born) / 0.45, as paint_state.ts computes uKPulse.w), the
// head and whether the move animates; then plays N forward moves, 1.5 s apart. Timing numbers are "under load"
// unless run under the perf lock. node rt.mjs <out.json> [today|gf] [moves=3]
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
const [, , OUTF, RP = "today", MOVES = "3"] = process.argv;
const HOST = process.env.PD_HOST || "http://127.0.0.1:5920";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false,
  userDataDir: process.env.PD_PROFILE || join(process.env.TEMP, `diagpulses-prof-${RP}`),
  args: ["--use-angle=d3d11", "--no-first-run", "--window-position=2200,50", "--window-size=1760,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const res = { rp: RP, moves: [] };
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1700, height: 950, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { window.__knotLoopMode = "continuous"; });
  await page.goto(`${HOST}/?k111&am=instant&fw=0&snd=none${RP === "gf" ? "&rp=gf&gfh=1" : ""}`, { waitUntil: "load", timeout: 120000 });
  await page.mouse.move(2, 2);
  await page.waitForFunction(() => window.__knotFabric && window.__knotFabric() && window.__knotRenderer(), { timeout: 120000 });
  if (RP === "gf") await page.waitForFunction(() => window.__knotGf?.stats?.passes > 0, { timeout: 300000, polling: 500 });
  const stamp = () => page.evaluate(() => [...document.querySelectorAll("div")].map((d) => d.textContent || "").find((t) => /sim .* wall/.test(t)) || "");
  for (let n = 0, s0 = Date.now(); Date.now() - s0 < 90000; await sleep(300)) { if (/asleep/.test(await stamp())) { if (++n >= 3) break; } else n = 0; }
  res.stamp = await stamp();
  await page.evaluate(() => {
    window.__rt = [];
    const r = window.__knotRenderer();
    const f = () => {
      const k = window.__knotFabric();
      const fi = Math.min(1, Math.max(0, (r.paintClock - r.pulseBorn) / 0.45));
      window.__rt.push([performance.now(), r.paintClock, r.pulseBorn, fi * fi * (3 - 2 * fi), k.head, k.animating ? 1 : 0, window.__knotPulses().length]);
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  let last = -1;
  for (let i = 0; i < +MOVES; i++) {
    const ch = await page.evaluate((le) => window.__knotFabric().choices.filter((c) => !c.farDeadEnd && c.edge !== le).sort((a, b) => a.cost - b.cost).map((c) => c.edge), last);
    last = ch[0];
    const t = await page.evaluate((e) => { const t = performance.now(); window.__knotTurnMove(e); return t; }, ch[0]);
    res.moves.push({ edge: ch[0], t });
    await sleep(1500);
  }
  res.rows = await page.evaluate(() => window.__rt);
} finally {
  writeFileSync(OUTF, JSON.stringify(res));
  await browser.close();
}
// reduce: per move, frames from the tap: the fade, and when the move's animation ends
for (const m of res.moves) {
  const rows = (res.rows || []).filter((r) => r[0] >= m.t - 40 && r[0] <= m.t + 1400);
  const pre = rows.filter((r) => r[0] < m.t).pop();
  const post = rows.filter((r) => r[0] >= m.t);
  const fade = post.slice(0, 40).map((r) => +r[3].toFixed(2));
  const animEnd = post.find((r, i) => i > 0 && r[5] === 0);
  const f90 = post.find((r) => r[3] >= 0.9);
  console.log(`move e${m.edge}: fade before ${pre ? pre[3].toFixed(2) : "?"}, first frames after ${JSON.stringify(fade.slice(0, 8))}, ` +
    `fade>=0.9 at ${f90 ? (f90[0] - m.t).toFixed(0) : "?"} ms, move anim ends ${animEnd ? (animEnd[0] - m.t).toFixed(0) : "?"} ms, ` +
    `head ${pre ? pre[4] : "?"} -> ${post[0] ? post[0][4] : "?"}, frames ${post.length}`);
}
