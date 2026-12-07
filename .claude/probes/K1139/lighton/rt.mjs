// K1139 light-on: the pulse light across a move, per arm, in real time and
// across the tap. Extends diag1206/pulses/rt.mjs.
//   node rt.mjs <out.json> <base> [today|gf] [moves=5]   env PD_PROFILE
// Pass "fade" (real time, no pins): per rAF, every declared pulse row's
// fade, as the shader's kPulseCrest computes its `whole` (born on the uKHead.y
// clock, XF 1, OUT 1 - f, else f) times the global uKPulse.w; N forward
// moves 1.5 s apart (diag1206's choice rule). Per move: the arms lit before
// (100 ms before the tap) and after (1 s after), minus WALK rows, and their
// lowest fade over [-100 ms, +1 s] (a missing row reads 0).
// Pass "crest" (a fresh load, the same moves): per move the paint clock is
// held (advanceClocks a no-op) for the tap only; each one-ended row's crest
// train is laid out in world units from the live uniforms (raw = 0 mod s,
// main train and an XF row's ghost) before and 4 frames after the tap.
// Per arm lit before and after: the largest distance from a crest before to
// the nearest crest after (main to main; an XF row's old main to its ghost).
// A crest within 0.1 of a run end is skipped (it may cross the end).
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
const [, , OUTF, BASE, RP = "today", MOVES = "5"] = process.argv;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false,
  userDataDir: process.env.PD_PROFILE || join(process.env.TEMP, `k1139lo-rt-${RP}`),
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1760,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const res = { rp: RP, base: BASE, fade: { moves: [] }, crest: { moves: [] } };
const URL = `${BASE}/?k111&am=instant&fw=0&snd=none&pr=8${RP === "gf" ? "&rp=gf&gfh=1" : ""}`;
async function open() {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log(`pageerror ${e.message}`));
  await page.setViewport({ width: 1700, height: 950, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { window.__knotLoopMode = "continuous"; });
  await page.goto(URL, { waitUntil: "load", timeout: 120000 });
  await page.mouse.move(2, 2);
  await page.waitForFunction(() => window.__knotFabric && window.__knotFabric() && window.__knotRenderer(), { timeout: 120000 });
  if (RP === "gf") await page.waitForFunction(() => window.__knotGf?.stats?.passes > 0, { timeout: 300000, polling: 500 });
  const stamp = () => page.evaluate(() => [...document.querySelectorAll("div")].map((d) => d.textContent || "").find((t) => /sim .* wall/.test(t)) || "");
  for (let n = 0, s0 = Date.now(); Date.now() - s0 < 90000; await sleep(300)) { if (/asleep/.test(await stamp())) { if (++n >= 3) break; } else n = 0; }
  res.stamp = await stamp();
  await page.evaluate(() => {
    window.__lo = {
      sm: (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); },
      key: (p) => `${p.chain}:${Math.min(p.cJunction, p.cFar).toFixed(2)}:${Math.max(p.cJunction, p.cFar).toFixed(2)}`,
      frames: (n) => new Promise((res) => { let k = 0; const f = () => (++k >= n ? res() : requestAnimationFrame(f)); requestAnimationFrame(f); }),
    };
  });
  return page;
}
const pick = (page, last) => page.evaluate((le) => window.__knotFabric().choices.filter((c) => !c.farDeadEnd && c.edge !== le).sort((a, b) => a.cost - b.cost).map((c) => c.edge)[0], last);
try {
  // ---- pass 1: fade, real time
  let page = await open();
  await page.evaluate(() => {
    window.__rt = [];
    const r = window.__knotRenderer(), S = r.paintState, L = window.__lo;
    const f = () => {
      const k = window.__knotFabric();
      const fi = L.sm((r.paintClock - r.pulseBorn) / 0.45);
      const rel = (S.pulseFadeEnd ?? 0) > 0 ? S.paintClock - S.pulseFadeBase + 1 : 0;
      const rows = (S.paintPulses || []).map((p) => {
        const born = p.born ?? 0, fx = p.fx ?? 0;
        let w = 1;
        if (born > 0.5) { const q = L.sm((rel - born) / 0.45); w = fx & 32 ? 1 : fx & 256 ? 1 - q : q; }
        return [L.key(p), +(w * fi).toFixed(4), fx];
      });
      window.__rt.push([performance.now(), r.paintClock, +fi.toFixed(4), k.head, k.animating ? 1 : 0, rows]);
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  await sleep(500);
  const edges = [];
  let last = -1;
  for (let i = 0; i < +MOVES; i++) {
    const e = await pick(page, last); last = e; edges.push(e);
    const t = await page.evaluate((ed) => { const t = performance.now(); window.__knotTurnMove(ed); return t; }, e);
    res.fade.moves.push({ edge: e, t });
    await sleep(1500);
  }
  const rows = await page.evaluate(() => window.__rt);
  await page.close();
  for (const m of res.fade.moves) {
    const win = rows.filter((r) => r[0] >= m.t - 100 && r[0] <= m.t + 1000);
    const pre = rows.filter((r) => r[0] <= m.t - 100).pop() ?? win[0];
    const post = rows.filter((r) => r[0] <= m.t + 1000).pop();
    const walk = new Set();
    for (const r of win) for (const q of r[5]) if (q[2] & 512) walk.add(q[0]);
    const keysPre = new Set(pre[5].map((q) => q[0])), keysPost = new Set(post[5].map((q) => q[0]));
    const both = [...keysPre].filter((k) => keysPost.has(k) && !walk.has(k));
    const minBy = {};
    for (const k of both) minBy[k] = 1;
    let minGlobal = 1;
    for (const r of win) {
      minGlobal = Math.min(minGlobal, r[2]);
      const have = new Map(r[5].map((q) => [q[0], q[1]]));
      for (const k of both) minBy[k] = Math.min(minBy[k], have.has(k) ? have.get(k) : 0);
    }
    const vals = Object.values(minBy);
    m.frames = win.length; m.armsBoth = both.length; m.walk = [...walk];
    m.minFade = vals.length ? Math.min(...vals) : null;
    m.below = Object.entries(minBy).filter(([, v]) => v < 0.95);
    m.minGlobalFi = minGlobal;
    m.joined = [...keysPost].filter((k) => !keysPre.has(k)).length; m.left = [...keysPre].filter((k) => !keysPost.has(k)).length;
    console.log(`FADE e${m.edge}: frames ${m.frames}, arms lit before+after ${m.armsBoth} (walk ${m.walk.length}, joined ${m.joined}, left ${m.left}), min fade ${m.minFade?.toFixed(3)}, below 0.95: ${m.below.length} ${JSON.stringify(m.below.slice(0, 4))}, global fi min ${minGlobal}`);
  }
  // ---- pass 2: crests across the tap, clock held for the tap only
  page = await open();
  for (const e of edges) {
    const out = await page.evaluate(async (ed) => {
      const r = window.__knotRenderer(), S = r.paintState, L = window.__lo;
      const crests = () => {
        const U = r.paintMirror().uniforms.uKPulse;
        const s = U[2], c0 = U[0], c1 = U[1];
        const o = {};
        for (const p of S.paintPulses || []) {
          const fx = p.fx ?? 0;
          if (fx & 8) continue;
          const cs = r.chainSamples[p.chain], total = cs.totalLength, closed = cs.closed;
          const wrap = (x) => x - total * Math.floor(x / total);
          const aJ = r.arcForCtrl(p.chain, p.cJunction), aF = r.arcForCtrl(p.chain, p.cFar);
          let dirPos, span;
          if (closed) { dirPos = p.cFar > p.cJunction; span = dirPos ? wrap(aF - aJ) : wrap(aJ - aF); if (span < 1e-6) span = total; }
          else { dirPos = aF >= aJ; span = Math.abs(aF - aJ); }
          const n = cs.count, ds = closed ? total / n : total / (n - 1), P = cs.positions;
          const pos = (a) => {
            if (closed) a = wrap(a); else a = Math.min(total, Math.max(0, a));
            let i = Math.floor(a / ds), t = a / ds - i;
            if (!closed && i >= n - 1) { i = n - 2; t = 1; }
            const j = closed ? (i + 1) % n : i + 1;
            return [P[2 * i] + (P[2 * j] - P[2 * i]) * t, P[2 * i + 1] + (P[2 * j + 1] - P[2 * i + 1]) * t];
          };
          const train = (off) => {
            const pts = [];
            const k0 = Math.ceil(off / s), k1 = Math.floor((span + off) / s);
            for (let k = k0; k <= k1; k++) { const d = k * s - off; if (d >= 0.1 && d <= span - 0.1) pts.push([...pos(dirPos ? aJ + d : aJ - d), d]); }
            return pts;
          };
          const d0 = p.dist0 ?? 0, psi = p.psi ?? 0;
          let main, xr = span, wideA = true;
          if (p.two) {
            // Side A (from the junction end) up to the ridge gA = gB, side B
            // (gB = dB + span - d) past it; an OUT row shifts dist0/dB, no psi.
            const dB = p.dB ?? 0;
            xr = Math.min(span, Math.max(0, (dB + span - d0) / 2));
            wideA = xr >= span / 2;
            const offA = p.inward ? d0 + c0 : d0 - c1;
            const offB = p.inwardB ? dB + c0 : dB - c1;
            const ptsB = [];
            const k0 = Math.ceil((offB) / s), k1 = Math.floor((span + offB) / s);
            for (let k = k0; k <= k1; k++) { const d = span + offB - k * s; if (d >= 0.1 && d <= span - 0.1 && d > xr) ptsB.push([...pos(dirPos ? aJ + d : aJ - d), d, "B"]); }
            main = train(offA).filter((q) => q[2] <= xr).map((q) => [...q, "A"]).concat(ptsB);
          } else main = train(p.inward ? d0 + c0 + (fx & 256 ? psi : 0) : d0 - c1 + (fx & 256 ? psi : 0)).map((q) => [...q, "A"]);
          // The ghost is one linear train along gA (a two-ended row's too).
          const ghost = fx & 64 ? train(d0 + (fx & 128 ? c0 : -c1) + psi) : null;
          o[L.key(p)] = { fx, born: p.born ?? 0, span, main, ghost, two: !!p.two, wideA };
        }
        return { clock: r.paintClock, shift: S.pulseShift, U: [...U], rows: o };
      };
      r.advanceClocks = () => {};
      await L.frames(3);
      const A = crests();
      window.__knotTurnMove(ed);
      await L.frames(4);
      const B = crests();
      delete r.advanceClocks;
      return { A, B };
    }, e);
    const near = (pts, q) => Math.min(...pts.map((p) => Math.hypot(p[0] - q[0], p[1] - q[1])));
    const per = [];
    let xf = 0, xfWorst = 0, xfUncarried = 0;
    const xfList = [];
    for (const [k, a] of Object.entries(out.A.rows)) {
      const b = out.B.rows[k];
      if (!b || (a.fx & 512) || (b.fx & 512)) continue;
      if (b.fx & 32) {
        xf++;
        // A two-ended old row hands its larger side to the ghost; the other
        // side's crests are not carried (a known residual, counted apart).
        const side = a.two ? (a.wideA ? "A" : "B") : "A";
        const held = a.main.filter((q) => q[3] === side);
        xfUncarried += a.main.length - held.length;
        const g = b.ghost && b.ghost.length ? Math.max(0, ...held.map((q) => near(b.ghost, q))) : Infinity;
        const gv = held.length ? g : 0;
        xfWorst = Math.max(xfWorst, gv);
        xfList.push([k, a.two ? "two" : "one", b.two ? "two" : "one", +gv.toFixed(4), held.length, a.main.length - held.length]);
        continue;
      }
      if (!a.main.length) continue;
      const mv = b.main.length ? Math.max(...a.main.map((q) => near(b.main, q))) : Infinity;
      per.push([k, +mv.toFixed(4), a.main.length, b.main.length]);
    }
    per.sort((x, y) => y[1] - x[1]);
    const m = { edge: e, clockA: out.A.clock, clockB: out.B.clock, shiftA: out.A.shift, shiftB: out.B.shift, arms: per.length, worst: per[0] ?? null, over: per.filter((p) => p[1] > 0.05), xf, xfGhostWorst: xfWorst, xfUncarried, xfList, raw: out };
    res.crest.moves.push(m);
    console.log(`CREST e${e}: clock ${out.A.clock.toFixed(3)} -> ${out.B.clock.toFixed(3)}, shift ${out.A.shift?.toFixed?.(3)} -> ${out.B.shift?.toFixed?.(3)}, kept arms ${per.length}, worst ${JSON.stringify(per[0])}, over 0.05: ${m.over.length} ${JSON.stringify(m.over.slice(0, 3))}, XF arms ${xf} (old crests to ghost worst ${xfWorst.toFixed(4)}, other-side crests not carried ${xfUncarried}) ${JSON.stringify(xfList)}`);
    await sleep(1500);
  }
  await page.close();
} finally {
  writeFileSync(OUTF, JSON.stringify(res));
  await browser.close();
}
