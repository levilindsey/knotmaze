// K1139 flip gap, step 1: the pulse light on a flipping branch, per frame through one move (page-side numbers).
//   node measure.mjs <out.json> <base> [today|gf] [move=x4flip|plan:<i>|choice:<i>]      env PD_PROFILE
// Stand: ?k111&am=instant&fw=0&snd=none&pr=8 (strips.mjs). x4flip = walk the plan to node_378, then its lowest-id
// choice (edge 120); plan:<i> = walk the plan's first i moves, measure move i; choice:<i> = at node_378, the choice of
// that index (sorted by edge id).
// Per rAF from -150 ms to +1400 ms of the tap: the rows in force (paintState.paintPulses) and the pulse uniforms,
// and, at sample points every STEP world along every row's run (the union over the move), the shader's pulse value
// v (paintMirror().paintState = kPaintAt, the CPU twin of the ribbon shader) three ways: as drawn, with the fade clock
// at each row's birth (f = 0: OLD weight 1 - an XF row's ghost alone, an OUT row whole, a new row dark) and with it
// at +inf (f = 1: NEW weight 1). The region = the XF rows' runs (first frame after the tap). Per frame, over the
// region: mean v (drawn / old / new), lit share (v > PULSE_MIN_V), and per XF row the same plus f.
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
const [, , OUTF, BASE, RP = "today", MOVE = "x4flip"] = process.argv;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, protocolTimeout: 600000,
  userDataDir: process.env.PD_PROFILE || join(process.env.TEMP, `k1139flip-measure-${RP}`),
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1760,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const stamp = (page) => page.evaluate(() => [...document.querySelectorAll("div")].map((d) => d.textContent || "").find((t) => /sim .* wall/.test(t)) || "");
const asleep = async (page) => { for (let n = 0, s0 = Date.now(); Date.now() - s0 < 60000; await sleep(300)) { if (/asleep/.test(await stamp(page))) { if (++n >= 3) break; } else n = 0; } };
const settleMove = async (page) => { for (let s0 = Date.now(); Date.now() - s0 < 15000; await sleep(100)) if (!(await page.evaluate(() => window.__knotFabric().animating))) break; };
const res = { base: BASE, rp: RP, move: MOVE };
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log(`pageerror ${e.message.slice(0, 200)}`));
  await page.setViewport({ width: 1700, height: 950, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { window.__knotLoopMode = "continuous"; try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {} });
  await page.goto(`${BASE}/?k111&am=instant&fw=0&snd=none&pr=8${RP === "gf" ? "&rp=gf&gfh=1" : ""}`, { waitUntil: "load", timeout: 120000 });
  await page.mouse.move(2, 2);
  await page.waitForFunction(() => window.__knotRenderer && window.__knotRenderer() && window.__knotFabric && window.__knotFabric(), { timeout: 120000 });
  if (RP === "gf") await page.waitForFunction(() => window.__knotGf?.stats?.passes > 0, { timeout: 300000, polling: 500 });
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
  res.plan = plan;
  let shot;
  if (MOVE === "fork3") {
    // lighton strips.mjs's fork3 stand: 2 cheapest non-dead-end moves (never straight back), the 3rd is measured
    let last = -1;
    for (let i = 0; i < 3; i++) {
      const e = await page.evaluate((le) => window.__knotFabric().choices.filter((c) => !c.farDeadEnd && c.edge !== le).sort((a, b) => a.cost - b.cost).map((c) => c.edge)[0], last);
      last = e;
      if (i === 2) { shot = e; break; }
      await page.evaluate((x) => window.__knotTurnMove(x), e); await settleMove(page);
    }
  } else if (MOVE.startsWith("plan:")) {
    const i = +MOVE.slice(5);
    for (const eid of plan.slice(0, i)) { await page.evaluate((e) => window.__knotTurnMove(e), eid); await settleMove(page); }
    shot = plan[i];
  } else {
    for (const eid of plan) { await page.evaluate((e) => window.__knotTurnMove(e), eid); await settleMove(page); }
    const ci = MOVE.startsWith("choice:") ? +MOVE.slice(7) : 0;
    shot = await page.evaluate((ci) => window.__knotFabric().choices.map((c) => c.edge).sort((a, b) => a - b)[ci], ci);
  }
  res.shot = shot;
  await asleep(page);
  res.head0 = await page.evaluate(() => window.__knotFabric().head);
  // The recorder: one rAF chain, registered now (it runs after the app's tick in each frame once the order settles).
  await page.evaluate((STEP) => {
    const r = window.__knotRenderer(), ps = r.paintState;
    const sm = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
    const R = (window.__flip = { frames: [], samples: new Map(), STEP, tap: 0, stop: false });
    // A chain's arc of a ctrl by bisection on the mirror's ctrlOfArc (monotone on [0, total)).
    const arcOf = (M, ch, x) => {
      const c = M.chain(ch); let lo = 0, hi = c.total;
      const xn = c.closed ? x - c.nCtrl * Math.floor(x / c.nCtrl) : x;
      for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2; if (M.ctrlOfArc(ch, mid) < xn) lo = mid; else hi = mid; }
      return (lo + hi) / 2;
    };
    const key = (p) => `${p.chain}:${p.cJunction.toFixed(2)}:${p.cFar.toFixed(2)}`;
    const addRow = (M, p) => {
      const c = M.chain(p.chain);
      let a0 = arcOf(M, p.chain, Math.min(p.cJunction, p.cFar)), a1 = arcOf(M, p.chain, Math.max(p.cJunction, p.cFar));
      if (c.closed && Math.abs(p.cFar - p.cJunction) >= c.nCtrl - 1e-6) { a0 = 0; a1 = c.total; }
      else if (c.closed && a1 < a0) a1 += c.total;
      const ids = [], dgs = [];
      // The row's drawn distance at each sample (dG): from its junction end, or its far end's if two-ended.
      const aJ = p.cJunction <= p.cFar ? a0 : a1, aF = p.cJunction <= p.cFar ? a1 : a0;
      for (let a = Math.ceil(a0 / STEP) * STEP; a <= a1; a += STEP) {
        const an = c.closed ? a - c.total * Math.floor(a / c.total) : a;
        const sk = `${p.chain}:${Math.round(an / STEP)}`;
        if (!R.samples.has(sk)) R.samples.set(sk, { ch: p.chain, arc: an, i: R.samples.size });
        ids.push(R.samples.get(sk).i);
        let dg = (p.dist0 ?? 0) + Math.abs(a - aJ);
        if (p.two) dg = Math.min(dg, (p.dB ?? 0) + Math.abs(aF - a));
        dgs.push(dg);
      }
      R.rowDG.set(key(p), dgs);
      return ids;
    };
    R.rowIds = new Map(); R.rowDG = new Map();
    const tick = () => {
      if (R.stop) return;
      const M = r.paintMirror(), U = M.uniforms;
      const t = R.tap ? performance.now() - R.tap : -1;
      const rows = (ps.paintPulses || []).map((p) => ({ key: key(p), chain: p.chain, cJ: p.cJunction, cF: p.cFar, d0: p.dist0 ?? 0, dB: p.dB ?? 0, two: !!p.two, inw: p.inward, inwB: !!p.inwardB, cont: !!p.cont, fx: p.fx ?? 0, born: p.born ?? 0, psi: p.psi ?? 0, walk: !!p.walk, gc: p.gc, ga: p.ga }));
      for (const p of ps.paintPulses || []) { const k = key(p); if (!R.rowIds.has(k)) R.rowIds.set(k, addRow(M, p)); }
      const n = R.samples.size, arr = [...R.samples.values()];
      const vD = new Float32Array(n), vO = new Float32Array(n), vN = new Float32Array(n);
      const h1 = U.uKHead[1];
      for (const s of arr) vD[s.i] = M.paintState(s.ch, s.arc).v;
      const borns = rows.filter((p) => p.born > 0.5).map((p) => p.born);
      // OLD: the fade clock at the latest birth (every row born then has f = 0); NEW: far ahead (f = 1).
      U.uKHead[1] = borns.length ? Math.max(...borns) : h1;
      for (const s of arr) vO[s.i] = M.paintState(s.ch, s.arc).v;
      U.uKHead[1] = 1e6;
      for (const s of arr) vN[s.i] = M.paintState(s.ch, s.arc).v;
      U.uKHead[1] = h1;
      R.frames.push({ t, clock: r.paintClock, U: { pIn: U.uKPulse[0], pOut: U.uKPulse[1], s: U.uKPulse[2], fi: U.uKPulse[3], head: U.uKHead[0], fc: h1, dot: U.uKHead[2], reach: U.uKReach[0], rf: U.uKReach[1] },
        rows: rows.map((p) => ({ ...p, f: p.born > 0.5 ? sm((h1 - p.born) / 0.45) : 1 })), vD, vO, vN, n });
      if (R.tap && t > 2600) { R.stop = true; return; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, 0.05);
  await sleep(1200);
  await page.evaluate((e) => { window.__flip.tap = performance.now(); window.__knotTurnMove(e); }, shot);
  await page.waitForFunction(() => window.__flip.stop, { timeout: 30000, polling: 100 });
  res.stamp = await stamp(page);
  // Aggregate in the page: the region = the XF rows' samples (first frame after the tap that has XF rows).
  const agg = await page.evaluate(() => {
    const R = window.__flip, MIN = 0.02;
    const fx0 = R.frames.find((f) => f.t >= 0 && f.rows.some((p) => p.fx & 32));
    const xfRows = fx0 ? fx0.rows.filter((p) => p.fx & 32) : [];
    const region = new Set(xfRows.flatMap((p) => R.rowIds.get(p.key)));
    // FAR: dG >= 2.2 and the old distance xO = gc + ga dG >= 2.2 (past the floor glow before and after: crests
    // only); NEAR: the rest (the floor, which follows the moving dot as on every other row). No gc: xO unknown -> near.
    const far = new Set(), near = new Set();
    for (const p of xfRows) {
      const ids = R.rowIds.get(p.key), dgs = R.rowDG.get(p.key) || [];
      ids.forEach((id, j) => {
        const dG = dgs[j], xO = p.gc !== undefined ? p.gc + p.ga * dG : NaN;
        if (dG >= 2.2 && xO >= 2.2) far.add(id); else near.add(id);
      });
    }
    for (const id of far) if (near.has(id)) far.delete(id);
    const stat = (f, ids) => {
      let d = 0, o = 0, nn = 0, lit = 0, max = 0, cnt = 0;
      for (const i of ids) { if (i >= f.n) continue; cnt++; d += f.vD[i]; o += f.vO[i]; nn += f.vN[i]; if (f.vD[i] > MIN) lit++; max = Math.max(max, f.vD[i]); }
      return cnt ? { d: d / cnt, o: o / cnt, n: nn / cnt, lit: lit / cnt, max, cnt } : null;
    };
    const frames = R.frames.map((f) => ({ t: +f.t.toFixed(1), U: f.U, nRows: f.rows.length, nXf: f.rows.filter((p) => p.fx & 32).length,
      region: stat(f, region), far: stat(f, far), near: stat(f, near), perRow: xfRows.map((x) => { const row = f.rows.find((p) => p.key === x.key); return { key: x.key, f: row ? +row.f.toFixed(3) : null, fx: row ? row.fx : null, ...stat(f, R.rowIds.get(x.key)) }; }) }));
    const samples = [...R.samples.values()];
    return { xfRows, regionSize: region.size, farSize: far.size, nearSize: near.size, frames, samples: samples.map((s) => [s.ch, +s.arc.toFixed(3)]),
      dump: R.frames.map((f) => ({ t: f.t, vD: Array.from(f.vD, (x) => +x.toFixed(3)) })) };
  });
  Object.assign(res, agg);
  const pad = (x, w = 6) => String(x).padStart(w);
  const lines = [`${RP} ${MOVE} shot ${shot} head0 ${res.head0} xfRows ${agg.xfRows.length} region ${agg.regionSize} far ${agg.farSize} near ${agg.nearSize} stamp ${res.stamp.slice(0, 50)}`];
  for (const f of agg.frames) {
    if (f.t < -100 && f !== agg.frames[0]) continue;
    const g = f.region || { d: 0, o: 0, n: 0, lit: 0, max: 0 };
    lines.push(`${pad(f.t.toFixed(0))} dot ${f.U.dot.toFixed(2)} xf ${f.nXf} | mean d ${g.d.toFixed(3)} old ${g.o.toFixed(3)} new ${g.n.toFixed(3)} lit ${g.lit.toFixed(2)} max ${g.max.toFixed(2)} | far ${(f.far?.d ?? 0).toFixed(3)} o ${(f.far?.o ?? 0).toFixed(3)} n ${(f.far?.n ?? 0).toFixed(3)} near ${(f.near?.d ?? 0).toFixed(3)} | f ${f.perRow.map((r) => r.f ?? "-").join(",")}`);
  }
  // THE BAR, per class: the per-frame mean of the drawn light during the move (tap .. dot 0 and no XF row) never
  // below the lower of the before and after frames' minimum, and never above the higher of their maximum (no flash).
  const phase = (f) => (f.t < 0 ? "B" : f.U.dot > 0 || f.nXf > 0 ? "D" : "A");
  const summ = [];
  for (const cls of ["region", "far", "near"]) {
    const s = { B: [], D: [], A: [] };
    for (const f of agg.frames) if (f[cls]) s[phase(f)].push(f[cls].d);
    const mn = (a) => (a.length ? Math.min(...a) : NaN), mx = (a) => (a.length ? Math.max(...a) : NaN), av = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
    const lo = Math.min(mn(s.B), mn(s.A)), hi = Math.max(mx(s.B), mx(s.A));
    const ok = mn(s.D) >= lo - 0.005 && mx(s.D) <= hi + 0.005;
    summ.push(`BAR ${cls} ${ok ? "HOLDS" : "FAILS"} | before n ${s.B.length} min ${mn(s.B).toFixed(3)} mean ${av(s.B).toFixed(3)} max ${mx(s.B).toFixed(3)} | during n ${s.D.length} min ${mn(s.D).toFixed(3)} mean ${av(s.D).toFixed(3)} max ${mx(s.D).toFixed(3)} | after n ${s.A.length} min ${mn(s.A).toFixed(3)} mean ${av(s.A).toFixed(3)} max ${mx(s.A).toFixed(3)}`);
  }
  res.bar = summ;
  lines.splice(1, 0, ...summ);
  writeFileSync(OUTF.replace(/\.json$/, ".txt"), lines.join("\n") + "\n");
  console.log(lines.slice(0, 4).join("\n"));
} finally {
  writeFileSync(OUTF, JSON.stringify(res));
  await browser.close();
}
