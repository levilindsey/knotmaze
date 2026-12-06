// diag1206 lane E (pulses): one settled state of a fabric maze, every clock pinned, NF frames over ONE pulse
// period (spacing / 1.6 world/s), full-viewport shots; sites (the head, a 2/3/4-lit-arm junction, a crossing on
// a lit arm) picked from the live pulse declaration (__knotPulses). Also one frame with the pulses faded out
// (pulseBorn = paintClock: fadeIn 0) as the baseline, and each site's path samples (screen points along parent
// arm -> junction -> each child arm) for the kymograph (kymo.py).
//   node strips.mjs <outDir> <today|gf> [query] [moves=2] [nf=16]
//   env PD_HOST (default http://127.0.0.1:5920), PD_PROFILE (a throwaway Chrome profile dir; gf: keep one warm)
// Writes <outDir>/f<k>.png (k = 0..nf-1), base.png, meta.json.
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const [, , OUTARG, RP = "today", QUERY = "k111&am=instant&fw=0&snd=none&pr=8", MOVES = "2", NF = "16"] = process.argv;
const HOST = process.env.PD_HOST || "http://127.0.0.1:5920";
const OUT = resolve(OUTARG);
mkdirSync(OUT, { recursive: true });
const nf = +NF;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const prof = process.env.PD_PROFILE || join(process.env.TEMP, `diagpulses-prof-${RP}`);
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 600000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1760,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const log = [];
const meta = { rp: RP, query: QUERY };
const t0 = Date.now(); const T = () => ((Date.now() - t0) / 1000).toFixed(1) + "s";
const frames = (page, n) => page.evaluate((n) => new Promise((res) => { let k = 0; const f = () => (++k >= n ? res() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
const stamp = (page) => page.evaluate(() => [...document.querySelectorAll("div")].map((d) => d.textContent || "").find((t) => /sim .* wall/.test(t)) || "");
try {
  const page = await browser.newPage();
  page.on("console", (m) => log.push(`[${m.type()}] ${m.text().slice(0, 300)}`));
  page.on("pageerror", (e) => log.push(`[pageerror] ${e.message.slice(0, 300)}`));
  await page.setViewport({ width: 1700, height: 950, deviceScaleFactor: 2 });
  await page.evaluateOnNewDocument(() => { window.__knotLoopMode = "continuous"; });
  const q = QUERY + (RP === "gf" ? "&rp=gf&gfh=1" : "");
  await page.goto(`${HOST}/?${q}`, { waitUntil: "load", timeout: 120000 });
  await page.bringToFront();
  await page.mouse.move(2, 2);
  await page.waitForFunction(() => window.__knotRenderer && window.__knotRenderer() && window.__knotFabric && window.__knotFabric(), { timeout: 120000 });
  if (RP === "gf") {
    await page.waitForFunction(() => window.__knotGf && window.__knotGf.stats && window.__knotGf.stats.passes > 0, { timeout: 300000, polling: 500 });
    log.push(`gf first pass at ${T()}`);
  }
  // asleep
  for (let n = 0, s0 = Date.now(); Date.now() - s0 < 60000; await sleep(300)) { if (/asleep/.test(await stamp(page))) { if (++n >= 3) break; } else n = 0; }
  // moves: the first choice each time (an arrival arm behind the head)
  let lastEdge = -1;
  if (/^to:/.test(MOVES)) {
    // walk the shortest run path from the start to one run before vertex <id> (e.g. to:node_378)
    const plan = await page.evaluate((tgt) => {
      const k = window.__knotFabric();
      const es = k.near(0, 0, 1e6).edges;
      const adj = {};
      for (const e of es) { (adj[e.va] ||= []).push([e.edge, e.vb]); (adj[e.vb] ||= []).push([e.edge, e.va]); }
      const prev = { [k.head]: null }; const q = [k.head];
      while (q.length) { const u = q.shift(); if (u === tgt) break; for (const [eid, w] of adj[u] || []) if (!(w in prev)) { prev[w] = [u, eid]; q.push(w); } }
      if (!(tgt in prev)) return null;
      const path = []; for (let v = tgt; prev[v]; v = prev[v][0]) path.unshift(prev[v][1]);
      return path;
    }, MOVES.slice(3));
    log.push(`plan to ${MOVES.slice(3)}: ${JSON.stringify(plan)}`);
    for (const eid of (plan || []).slice(0, -1)) {
      const ok = await page.evaluate((e) => window.__knotTurnMove(e), eid);
      if (!ok) log.push(`  moveAlong(${eid}) refused`);
      for (let s0 = Date.now(); Date.now() - s0 < 15000; await sleep(100)) if (!(await page.evaluate(() => window.__knotFabric().animating))) break;
    }
  }
  if (/^seq:/.test(MOVES)) {
    // play these runs in order (twoscan.mjs prints a sequence that reaches a two-ended arm's ridge by a joint)
    for (const eid of MOVES.slice(4).split(",").map(Number)) {
      const ok = await page.evaluate((e) => window.__knotTurnMove(e), eid);
      log.push(`  seq moveAlong(${eid}) -> ${ok}`);
      for (let s0 = Date.now(); Date.now() - s0 < 15000; await sleep(100)) if (!(await page.evaluate(() => window.__knotFabric().animating))) break;
    }
  }
  for (let i = 0; i < (/^(to|seq):/.test(MOVES) ? 0 : +MOVES); i++) {
    const ch = await page.evaluate((le) => window.__knotFabric().choices.filter((c) => !c.farDeadEnd && c.edge !== le).sort((a, b) => a.cost - b.cost).map((c) => c.edge), lastEdge);
    lastEdge = ch[0];
    log.push(`move ${i}: head ${await page.evaluate(() => window.__knotFabric().head)} choices ${JSON.stringify(ch)}`);
    if (!ch.length) break;
    const ok = await page.evaluate((e) => window.__knotTurnMove(e), ch[0]);
    log.push(`  moveAlong(${ch[0]}) -> ${ok}`);
    for (let s0 = Date.now(); Date.now() - s0 < 15000; await sleep(100)) if (!(await page.evaluate(() => window.__knotFabric().animating))) break;
  }
  for (let n = 0, s0 = Date.now(); Date.now() - s0 < 60000; await sleep(300)) { if (/asleep/.test(await stamp(page))) { if (++n >= 3) break; } else n = 0; }
  // view still (bit-exact)
  for (let n = 0, last = "", s0 = Date.now(); Date.now() - s0 < 20000;) {
    await frames(page, 2);
    const v = await page.evaluate(() => JSON.stringify(window.__knotView()));
    n = v === last ? n + 1 : 0; last = v; if (n >= 10) break;
  }
  await page.evaluate(() => window.__knotPinClocks(100));
  // env PD_DEBUG=5: today's renderer's debug view 5 (R = gold p, G = the pulse band's strength v, B = glow/rim)
  if (process.env.PD_DEBUG) { await page.evaluate((d) => { window.__knotRenderer().paintDebug = d; }, +process.env.PD_DEBUG); meta.paintDebug = +process.env.PD_DEBUG; }
  await frames(page, 3);
  const scene = await page.evaluate(() => {
    const k = window.__knotFabric();
    const items = window.__knotPulses();
    const head = k.head;
    const P = (eid, f) => k.runPoint(eid, f);
    // every walk edge's polyline (screen), for crossings
    const polys = [];
    for (let eid = 0; eid < 4000; eid++) {
      const a = P(eid, 0); if (!a) { if (eid > 50 && !P(eid + 1, 0) && !P(eid + 2, 0)) break; continue; }
      const pts = []; for (let i = 0; i <= 48; i++) { const p = P(eid, i / 48); pts.push([p.x, p.y]); }
      polys.push({ eid, pts });
    }
    const vs = {};
    for (const it of items) for (const v of [it.near, it.far]) if (!vs[v]) vs[v] = k.vertexScreen(v);
    const pxPerWorld = (() => { const c = k.vertexScreen(head); const a = k.toWorld(c.x, c.y), b = k.toWorld(c.x + 100, c.y); return 100 / Math.hypot(b.x - a.x, b.y - a.y); })();
    const r = window.__knotRenderer();
    return { head, items, polys, vs, pxPerWorld, view: window.__knotView(), uKPulse: Array.from(r.paintModel?.uniforms?.uKPulse ?? []), pathEdges: k.pathEdges };
  });
  meta.scene = { head: scene.head, items: scene.items, vs: scene.vs, pxPerWorld: scene.pxPerWorld, view: scene.view, pathEdges: scene.pathEdges };
  meta.polys = scene.polys;
  meta.stamp = await stamp(page);
  const params = await page.evaluate(() => { const p = window.__knotParams(); return { pulseSpacing: p.pulseSpacing, pulseReach: p.pulseReach, pulseWidth: p.pulseWidth }; });
  meta.params = params;
  const period = params.pulseSpacing / 1.6;
  meta.period = period; meta.nf = nf;
  // baseline: pulses faded out
  await page.evaluate(() => { const r = window.__knotRenderer(); r.paintClock = 100; r.pulseBorn = 100; });
  await frames(page, 4);
  await page.screenshot({ path: join(OUT, "base.png") });
  await page.evaluate(() => { window.__knotRenderer().pulseBorn = 0; });
  for (let k = 0; k < nf; k++) {
    await page.evaluate((t) => { window.__knotRenderer().paintClock = t; }, 100 + (k * period) / nf);
    await frames(page, 4);
    await page.screenshot({ path: join(OUT, `f${k}.png`) });
  }
  meta.gf = RP === "gf" ? await page.evaluate(() => ({ passes: window.__knotGf.stats.passes })) : null;
  meta.viewAfter = await page.evaluate(() => window.__knotView());
  meta.timeS = (Date.now() - t0) / 1000;
} catch (e) {
  log.push("ERROR " + (e && e.stack || e));
  console.log("ERROR", e && e.message);
} finally {
  meta.log = log.slice(-60);
  writeFileSync(join(OUT, "meta.json"), JSON.stringify(meta));
  await browser.close();
  console.log(`done ${T()} -> ${OUT}`);
}
