// K1139 light-on stage 2: find a move at x4 (node_378) whose declaration flips a side branch (XF rows).
//   node flipscan.mjs <base> <out.json> [choiceIndex]
// Walks strips.mjs's x4 plan (BFS to node_378) with __knotTurnMove and records, after every move, the rows in
// force (__knotRenderer().paintState.paintPulses) with fx & XF (32): count, chains, inward. With choiceIndex it then takes
// node_378's choice of that index (choices sorted by edge id) and records it too. Today's renderer: the
// declaration is the renderer's paint state, the same under rp=gf.
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
const [, , BASE, OUTF, CI] = process.argv;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, protocolTimeout: 600000,
  userDataDir: process.env.PD_PROFILE || join(process.env.TEMP, "k1139lo-flipscan"),
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1760,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const stamp = (page) => page.evaluate(() => [...document.querySelectorAll("div")].map((d) => d.textContent || "").find((t) => /sim .* wall/.test(t)) || "");
const asleep = async (page) => { for (let n = 0, s0 = Date.now(); Date.now() - s0 < 60000; await sleep(300)) { if (/asleep/.test(await stamp(page))) { if (++n >= 3) break; } else n = 0; } };
const settleMove = async (page) => { for (let s0 = Date.now(); Date.now() - s0 < 15000; await sleep(100)) if (!(await page.evaluate(() => window.__knotFabric().animating))) break; };
const rows = (page) => page.evaluate(() => {
  const r = window.__knotRenderer(), k = window.__knotFabric();
  const all = ((r.paintState && r.paintState.paintPulses) || []).map((p) => ({ chain: p.chain, inward: p.inward, two: !!p.two, fx: p.fx ?? 0, born: p.born ?? 0 }));
  return { head: k.head, n: all.length, xf: all.filter((p) => p.fx & 32), choices: k.choices.map((c) => c.edge).sort((a, b) => a - b) };
});
const out = { base: BASE, moves: [] };
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1700, height: 950, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { window.__knotLoopMode = "continuous"; try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {} });
  await page.goto(`${BASE}/?k111&am=instant&fw=0&snd=none&pr=8`, { waitUntil: "load", timeout: 120000 });
  await page.mouse.move(2, 2);
  await page.waitForFunction(() => window.__knotRenderer && window.__knotRenderer() && window.__knotFabric && window.__knotFabric(), { timeout: 120000 });
  await asleep(page);
  const plan = await page.evaluate((tgt) => {
    const k = window.__knotFabric(), es = k.near(0, 0, 1e6).edges, adj = {};
    for (const e of es) { (adj[e.va] ||= []).push([e.edge, e.vb]); (adj[e.vb] ||= []).push([e.edge, e.va]); }
    const prev = { [k.head]: null }, q = [k.head];
    while (q.length) { const u = q.shift(); if (u === tgt) break; for (const [eid, w] of adj[u] || []) if (!(w in prev)) { prev[w] = [u, eid]; q.push(w); } }
    if (!(tgt in prev)) return null;
    const path = []; for (let v = tgt; prev[v]; v = prev[v][0]) path.unshift(prev[v][1]);
    return path;
  }, "node_378");
  out.plan = plan;
  const steps = [...plan];
  if (CI !== undefined) steps.push("choice");
  for (const st of steps) {
    let eid = st;
    if (st === "choice") { const c = (await rows(page)).choices; eid = c[+CI]; if (eid === undefined) break; }
    await page.evaluate((e) => window.__knotTurnMove(e), eid);
    await sleep(50);
    const at = await rows(page);
    await settleMove(page);
    out.moves.push({ edge: eid, ...at, xfN: at.xf.length });
    console.log(`edge ${eid} -> ${at.head}: rows ${at.n}, XF ${at.xf.length} ${JSON.stringify(at.xf.map((p) => [p.chain, p.inward ? "in" : "out", p.two ? 2 : 1]))} choices ${at.choices.join(",")}`);
  }
} finally {
  writeFileSync(OUTF, JSON.stringify(out, null, 1));
  await browser.close();
}
