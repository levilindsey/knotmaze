// K1139 light-on: 8 real-time frames across one move, x3 crops (DSF 3) around the junction the move leaves.
// Stands: the diag stand `?k111&am=instant&fw=0&snd=none&pr=8`; fork3 = 2 first-choice moves, then the 3rd (its
// last) is shot; x4 = the walk to one run before node_378, then its last run is shot (diag1206 strips.mjs's rules).
//   node strips.mjs <outDir> <base> <today|gf> <fork3|x4> <tag>      env PD_PROFILE (gf: a warm one)
// Writes <outDir>/<stand>_<rp>_<tag>/f0..f7.png + meta.json (each frame's ms from the tap and paint clock).
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
const [, , OUTARG, BASE, RP, STAND, TAG] = process.argv;
const OUT = resolve(OUTARG, `${STAND}_${RP}_${TAG}`);
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T_MS = [-100, 0, 80, 160, 260, 400, 620, 1000];
const CW = 240, CH = 160;
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, protocolTimeout: 600000,
  userDataDir: process.env.PD_PROFILE || join(process.env.TEMP, `k1139lo-strips-${RP}`),
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1760,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const meta = { base: BASE, rp: RP, stand: STAND, tag: TAG, frames: [] };
const frames = (page, n) => page.evaluate((n) => new Promise((res) => { let k = 0; const f = () => (++k >= n ? res() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
const stamp = (page) => page.evaluate(() => [...document.querySelectorAll("div")].map((d) => d.textContent || "").find((t) => /sim .* wall/.test(t)) || "");
const asleep = async (page) => { for (let n = 0, s0 = Date.now(); Date.now() - s0 < 60000; await sleep(300)) { if (/asleep/.test(await stamp(page))) { if (++n >= 3) break; } else n = 0; } };
const settleMove = async (page) => { for (let s0 = Date.now(); Date.now() - s0 < 15000; await sleep(100)) if (!(await page.evaluate(() => window.__knotFabric().animating))) break; };
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log(`pageerror ${e.message.slice(0, 200)}`));
  await page.setViewport({ width: 1700, height: 950, deviceScaleFactor: 3 });
  await page.evaluateOnNewDocument(() => { window.__knotLoopMode = "continuous"; try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {} });
  await page.goto(`${BASE}/?k111&am=instant&fw=0&snd=none&pr=8${RP === "gf" ? "&rp=gf&gfh=1" : ""}`, { waitUntil: "load", timeout: 120000 });
  await page.mouse.move(2, 2);
  await page.waitForFunction(() => window.__knotRenderer && window.__knotRenderer() && window.__knotFabric && window.__knotFabric(), { timeout: 120000 });
  if (RP === "gf") await page.waitForFunction(() => window.__knotGf?.stats?.passes > 0, { timeout: 300000, polling: 500 });
  await asleep(page);
  let shotEdge = null;
  if (STAND === "x4" || STAND === "x4flip") {
    const plan = await page.evaluate((tgt) => {
      const k = window.__knotFabric(), es = k.near(0, 0, 1e6).edges, adj = {};
      for (const e of es) { (adj[e.va] ||= []).push([e.edge, e.vb]); (adj[e.vb] ||= []).push([e.edge, e.va]); }
      const prev = { [k.head]: null }, q = [k.head];
      while (q.length) { const u = q.shift(); if (u === tgt) break; for (const [eid, w] of adj[u] || []) if (!(w in prev)) { prev[w] = [u, eid]; q.push(w); } }
      if (!(tgt in prev)) return null;
      const path = []; for (let v = tgt; prev[v]; v = prev[v][0]) path.unshift(prev[v][1]);
      return path;
    }, "node_378");
    meta.plan = plan;
    if (STAND === "x4flip") {
      // x4flip: walk the whole plan to node_378, then shoot its lowest-id choice (edge 120 -> mnode_26: 8 XF rows,
      // the side branches' direction flips; flipscan.mjs)
      for (const eid of plan) { await page.evaluate((e) => window.__knotTurnMove(e), eid); await settleMove(page); }
      shotEdge = await page.evaluate(() => window.__knotFabric().choices.map((c) => c.edge).sort((a, b) => a - b)[0]);
    } else {
      for (const eid of plan.slice(0, -1)) { await page.evaluate((e) => window.__knotTurnMove(e), eid); await settleMove(page); }
      shotEdge = plan[plan.length - 1];
    }
  } else {
    let last = -1;
    for (let i = 0; i < 3; i++) {
      const e = await page.evaluate((le) => window.__knotFabric().choices.filter((c) => !c.farDeadEnd && c.edge !== le).sort((a, b) => a.cost - b.cost).map((c) => c.edge)[0], last);
      last = e;
      if (i === 2) { shotEdge = e; break; }
      await page.evaluate((x) => window.__knotTurnMove(x), e); await settleMove(page);
    }
  }
  await asleep(page);
  for (let n = 0, last = "", s0 = Date.now(); Date.now() - s0 < 20000;) {
    await frames(page, 2);
    const v = await page.evaluate(() => JSON.stringify(window.__knotView()));
    n = v === last ? n + 1 : 0; last = v; if (n >= 10) break;
  }
  const site = await page.evaluate((e) => { const k = window.__knotFabric(); const p = k.vertexScreen(k.head); const q = k.runPoint(e, 0.5); return { head: k.head, p, q }; }, shotEdge);
  meta.shotEdge = shotEdge; meta.site = site;
  // the crop: centred between the head junction and the shot run's middle, kept inside the viewport
  const cx = Math.min(1700 - CW / 2, Math.max(CW / 2, (site.p.x * 2 + site.q.x) / 3));
  const cy = Math.min(950 - CH / 2, Math.max(CH / 2, (site.p.y * 2 + site.q.y) / 3));
  const clip = { x: Math.round(cx - CW / 2), y: Math.round(cy - CH / 2), width: CW, height: CH };
  meta.clip = clip;
  await page.evaluate(() => { window.__tTap = 0; });
  const t0 = await page.evaluate(() => performance.now());
  for (let i = 0; i < T_MS.length; i++) {
    const tgt = T_MS[i];
    if (i === 1) await page.evaluate((e) => { window.__tTap = performance.now(); window.__knotTurnMove(e); }, shotEdge);
    // wait for the target time (frames advance meanwhile)
    for (;;) {
      const dt = await page.evaluate((t0) => (window.__tTap ? performance.now() - window.__tTap : performance.now() - t0 - 100), t0);
      if (dt >= tgt) break;
      await sleep(Math.min(20, tgt - dt));
    }
    const info = await page.evaluate((t0) => { const r = window.__knotRenderer(); return { ms: window.__tTap ? performance.now() - window.__tTap : performance.now() - t0 - 100, clock: r.paintClock, view: window.__knotView(), xf: ((r.paintState && r.paintState.paintPulses) || []).filter((p) => (p.fx ?? 0) & 32).length }; }, t0);
    const png = await page.screenshot({ type: "png", clip });
    writeFileSync(join(OUT, `f${i}.png`), png);
    meta.frames.push({ target: tgt, ms: +info.ms.toFixed(1), clock: +info.clock.toFixed(4), view: info.view, xf: info.xf });
  }
  meta.stamp = await stamp(page);
  meta.build = await page.evaluate(() => [...document.querySelectorAll("div,span")].map((e) => e.textContent).find((t) => /^P\d/.test(t ?? ""))?.slice(0, 60));
  console.log(`${STAND} ${RP} ${TAG}: edge ${shotEdge} clip ${JSON.stringify(clip)} ms ${meta.frames.map((f) => f.ms.toFixed(0)).join(",")} stamp ${meta.stamp.slice(0, 60)}`);
} finally {
  writeFileSync(join(OUT, "meta.json"), JSON.stringify(meta, null, 1));
  await browser.close();
}
