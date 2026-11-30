// K1648 s1: K1538's pluckshot.mjs plus GFOPTS (window.__knotGfOpts, JSON) and MOVE (after the last phase, flowTime +=
// MOVE, update(), shot p<T>_mv, then flowTime back): a moved geometry while the pluck is live.
// K1538 s1: a deterministic pluck under rp=gf. One frozen rest state (K1482 cap.mjs's recipe: align the freeze
// parity, __knotStepUntil(SIMT), __knotPinClocks), then a pluck on CHAIN at CTRL with Math.random seeded around
// the call and the pluck clock held (PluckOverlay.tick runs at dt 0; each active pluck's t is set to a phase).
// Shots, each after a gf redraw and a bit-still view:
//   rest.png                 no pluck
//   p<T>.png                 the pluck at phase T (seconds), for each T in PHASES
//   p<T>_ov.png              the same frame with every root child but the pluck layer hidden (the overlay alone
//                            over the background: its footprint)
//   p<T>_nogf.png            (NOGF=1) the frame with gf's composite hidden (what lies under it)
//   end.png                  the pluck cleared (plucks.clear()), gf redrawn: back to rest
// meta.json: hash, view, h (device px), the pluck's state, and the chain's samples in device px.
//   node .claude/probes/K1538/pluckshot.mjs <base> <outDir> <profileDir> [query]
//     env CHAIN CTRL SIDE=1 GAIN=1 PHASES=0.08/0.35 SIMT=20 DSF=2 GF=1 (0: today's renderer) NOGF=0 PRESET=<json>
//     (PRESET: {name: value} set on window.__knotRenderer().plucks before the pluck, e.g. {"sheen":0})
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { waitViewStill } from "../view_still.mjs";
import { alignFreezeParity } from "../freeze_parity.mjs";

const [, , base, baseDir0, profileDir, query = "3.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1"] = process.argv;
let outDir = baseDir0;
const SIMT = +(process.env.SIMT ?? 20), DSF = +(process.env.DSF ?? 2);
// PLUCKS="chain:ctrl,chain:ctrl" (one load, one subdir c<chain>k<ctrl> per pluck); else CHAIN, CTRL.
const PLUCKS = (process.env.PLUCKS ?? `${process.env.CHAIN ?? 0}:${process.env.CTRL ?? 10}`).split(",").map((s) => s.split(":").map(Number));
// PATCHP=<json file [[find, replace], ...]>: rewrites the pluck program's source (the one holding "strokeSpan").
const PATCHP = process.env.PATCHP ? JSON.parse((await import("node:fs")).readFileSync(process.env.PATCHP, "utf8")) : [];
const SIDE = +(process.env.SIDE ?? 1), GAIN = +(process.env.GAIN ?? 1);
const PHASES = (process.env.PHASES ?? "0.08/0.35").split("/").map(Number);
const GF = process.env.GF !== "0";
const GFOPTS = process.env.GFOPTS ? JSON.parse(process.env.GFOPTS) : null;
const MOVE = +(process.env.MOVE ?? 0);
// MOVEFLOW=<strength>: the moved shots turn the flow on at that strength first (a link at flowStrength 0 does not
// move with flowTime), and shoot every phase moved (p<T>_mv, p<T>_mv_ov), with the pluck still live; the frame
// loop's flow redraws then run update() too. Both are put back before end.png.
const MOVEFLOW = process.env.MOVEFLOW === undefined ? null : +process.env.MOVEFLOW;
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const T = () => ((Date.now() - T0) / 1000).toFixed(0) + "s";

const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: false,
  userDataDir: profileDir,
  protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50",
    "--window-size=1660,1060", "--disable-features=CalculateNativeWinOcclusion",
    "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const metaAll = { query, simT: SIMT, plucks: PLUCKS, side: SIDE, gain: GAIN, phases: PHASES, gf: GF, patchP: PATCHP };
const meta = metaAll;
try {
  const page = await browser.newPage();
  const logs = [];
  page.on("console", (m) => logs.push(`[${m.type()}] ${m.text().slice(0, 300)}`));
  page.on("pageerror", (e) => logs.push(`pageerror ${e.message.slice(0, 300)}`));
  if (PATCHP.length) await page.evaluateOnNewDocument((PT) => {
    const ss = WebGL2RenderingContext.prototype.shaderSource;
    window.__k1538hits = {};
    WebGL2RenderingContext.prototype.shaderSource = function (sh, src) {
      if (typeof src === "string" && src.includes("strokeSpan")) {
        for (const [a, b] of PT) {
          const n = src.split(a).length - 1;
          window.__k1538hits[a.slice(0, 40)] = (window.__k1538hits[a.slice(0, 40)] ?? 0) + n;
          src = src.split(a).join(b);
        }
      }
      return ss.call(this, sh, src);
    };
  }, PATCHP);
  await page.evaluateOnNewDocument((o) => {
    if (o) window.__knotGfOpts = o;
    window.__knotLoopMode = "continuous";
    try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {}
  }, GFOPTS);
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: DSF });
  // K104: over Remote Desktop Chrome reports reduced motion, and a pluck would be a still one.
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "no-preference" }]);
  let q = `${query}&phw=0&snd=none&prp=off`;
  if (GF) q += "&rp=gf"; else q = q.replace(/&gfh=1/, "");
  meta.url = `${base}/?${q}`;
  await page.goto(meta.url, { waitUntil: "load", timeout: 900000 });
  await page.bringToFront();
  await page.waitForFunction(() => { const s = window.__knotPerf?.()?.state; return s && s !== "loading"; }, { timeout: 900000, polling: 300 });
  if (GF) {
    try {
      await page.waitForFunction(() => (globalThis.__knotGf?.stats?.switchedMs ?? -1) > 0 && (globalThis.__knotGf?.stats?.composites ?? 0) > 0, { timeout: 300000, polling: 300 });
    } catch (e) {
      const st = await page.evaluate(() => { const g = globalThis.__knotGf; return g ? JSON.stringify({ switchedMs: g.stats?.switchedMs, composites: g.stats?.composites, passes: g.stats?.passes, fallback: g.stats?.fallback, cw: g.stats?.compileWorker }) : "no __knotGf"; });
      console.log(T(), "gf never composited", st, logs.slice(-15).join("\n"));
      throw e;
    }
    console.log(T(), "gf up");
  }
  const f0 = await page.evaluate(() => window.__knotLoop().frames);
  await page.waitForFunction((f) => window.__knotLoop().frames > f + 20, { timeout: 240000, polling: 300 }, f0);
  await alignFreezeParity(page, SIMT);
  meta.hash = await page.evaluate(async (t) => {
    await window.__knotPhysFreeze(true);
    await window.__knotStepUntil(t);
    window.__knotPinClocks(100);
    window.__knotLoop?.({ continuous: true });
    // The pluck clock: tick at dt 0 from now on (a pluck's phase is set by hand).
    const P = window.__knotRenderer().plucks;
    const tick = P.tick.bind(P);
    P.tick = () => tick(0);
    const d = await window.__knotPhysDump();
    const h = d?.hashes ?? d; return String(h?.all ?? JSON.stringify(h).slice(0, 80));
  }, SIMT);
  console.log(T(), "hash", meta.hash);
  await page.addStyleTag({ content: "body * { visibility: hidden !important; } canvas { visibility: visible !important; }" });
  await page.mouse.move(2, 2);
  await sleep(1000);

  // gfShown false: gf's composite is hidden (ov / nogf), so its count does not rise; wait for frames instead.
  const redraw = async (gfShown = true) => {
    if (GF && gfShown) {
      const c0 = await page.evaluate(() => { globalThis.__knotGf.redraw(); return globalThis.__knotGf.stats.composites; });
      await page.waitForFunction((c) => (globalThis.__knotGf?.stats?.composites ?? 0) > c + 2, { timeout: 240000, polling: 200 }, c0);
    } else {
      const f = await page.evaluate(() => window.__knotLoop().frames);
      await page.waitForFunction((x) => window.__knotLoop().frames > x + 6, { timeout: 240000, polling: 200 }, f);
    }
    await sleep(600);
    await waitViewStill(page);
  };
  const shot = async (name, m) => { await page.screenshot({ path: join(outDir, `${name}.png`) }); m.shots.push(name); console.log(T(), "shot", outDir, name); };
  // Show only the pluck layer (ov) / hide gf's composite (nogf) / hide the pluck layer (nopl) / everything back (all).
  const layers = (mode) => page.evaluate((m) => {
    const R = window.__knotRenderer();
    const pl = R.plucks.layer;
    const kids = R.root.children;
    window.__k1538vis ??= kids.map((c) => c.visible);
    kids.forEach((c, i) => {
      if (m === "all") c.visible = window.__k1538vis[i];
      else if (m === "ov") c.visible = c === pl;
      else if (m === "nogf") c.visible = c.renderPipeId === "customRender" ? false : window.__k1538vis[i];
      else if (m === "nopl") c.visible = c === pl ? false : window.__k1538vis[i];
    });
    if (m === "all") delete window.__k1538vis;
    // The fabric overlay (markers, trail) sits outside the ribbon root; hide it for ov.
    const F = window.__knotFabricRenderer?.();
    const fl = F?.layer ?? F?.container ?? null;
    if (fl && "visible" in fl) { window.__k1538fl ??= fl.visible; fl.visible = m === "ov" ? false : window.__k1538fl; }
    return kids.map((c) => `${c.constructor?.name}:${c.visible ? 1 : 0}`).join(" ");
  }, mode);

  const baseDir = outDir;
  for (const [CHAIN, CTRL] of PLUCKS) {
  outDir = join(baseDir, `c${CHAIN}k${CTRL}`);
  mkdirSync(outDir, { recursive: true });
  const meta = { ...metaAll, chain: CHAIN, ctrl: CTRL, shots: [] };
  await redraw();
  await shot("rest", meta);
  meta.view = await page.evaluate((chain) => {
    const R = window.__knotRenderer();
    const wt = R.root.worldTransform; const dpr = window.devicePixelRatio;
    const s = R.chainSamples[chain];
    const pts = [];
    // SplineSamples are uniformly spaced along arc (spline_generator.ts): arc_i = i * total / segments. An open
    // chain's end samples sit clamped on its end point, so the chord sum is shorter than the arc the lobes use.
    const step = s ? s.totalLength / Math.max(1, s.closed ? s.count : s.count - 1) : 0;
    if (s) for (let i = 0; i < s.count; i++) {
      const x = s.positions[2 * i], y = s.positions[2 * i + 1];
      pts.push([(wt.a * x + wt.c * y + wt.tx) * dpr, (wt.b * x + wt.d * y + wt.ty) * dpr, i * step]);
    }
    return { A: [wt.a * dpr, wt.b * dpr, wt.c * dpr, wt.d * dpr, wt.tx * dpr, wt.ty * dpr], h: R.style.threadWidth / 2, hDev: R.style.threadWidth / 2 * Math.hypot(wt.a, wt.b) * dpr, closed: s?.closed ?? null, total: s?.totalLength ?? null, pts, kids: R.root.children.map((c) => c.constructor?.name) };
  }, CHAIN);

  const preset = process.env.PRESET ? JSON.parse(process.env.PRESET) : null;
  meta.pluckOk = await page.evaluate((c, k, side, gain, preset) => {
    const R = window.__knotRenderer();
    if (preset) for (const [n, v] of Object.entries(preset)) R.plucks[n] = v;
    const rnd = Math.random; let s = 12345;
    Math.random = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x80000000; };
    try { return window.__knotPluck(c, k, { side, gain }); } finally { Math.random = rnd; }
  }, CHAIN, CTRL, SIDE, GAIN, preset);
  console.log(T(), "pluck", CHAIN, CTRL, meta.pluckOk);
  meta.states = [];
  for (const ph of PHASES) {
    await page.evaluate((t) => { for (const p of window.__knotRenderer().plucks.active) p.t = t; }, ph);
    await redraw();
    meta.states.push(await page.evaluate(() => window.__knotPluckState()));
    await shot(`p${ph}`, meta);
    console.log(T(), "layers ov", await layers("ov"));
    await sleep(500);
    await redraw(false);
    await shot(`p${ph}_ov`, meta);
    await layers("all");
    if (process.env.NOGF === "1" && GF) {
      console.log(T(), "layers nogf", await layers("nogf"));
      await sleep(500); await redraw(false); await shot(`p${ph}_nogf`, meta);
      await layers("all");
    }
    if (process.env.NOPL === "1") {
      console.log(T(), "layers nopl", await layers("nopl"));
      await sleep(500); await redraw(); await shot(`p${ph}_nopl`, meta);
      await layers("all");
    }
  }
  if (MOVE && MOVEFLOW !== null) {
    meta.moved = await page.evaluate((m, fl) => {
      const R = window.__knotRenderer(); const g0 = R.geomRev; const u0 = R.updateCount;
      // flowTime is SET to MOVE, not advanced: the flow clock ran with real dt until the pin, so its value is
      // load-dependent (a relative move differed master against master by ~100k px).
      window.__k1648f0 = R.flowStrength; window.__k1648t0 = R.flowTime;
      R.flowStrength = fl; R.flowTime = m; R.update();
      return { geomRev: [g0, R.geomRev], updates: [u0, R.updateCount], flowStrength: R.flowStrength, f0: window.__k1648f0, t0: window.__k1648t0 };
    }, MOVE, MOVEFLOW);
    for (const ph of PHASES) {
      await page.evaluate((t) => { for (const p of window.__knotRenderer().plucks.active) p.t = t; }, ph);
      await redraw();
      await shot(`p${ph}_mv`, meta);
      await layers("ov");
      await sleep(500);
      await redraw(false);
      await shot(`p${ph}_mv_ov`, meta);
      await layers("all");
    }
    // DATACHECK=1: what a pluck reads from the renderer (per plucked chain: the host's nodes, i.e. the
    // over/under footprints, its gap ids and the under windows) after the moved updates, against the same
    // state after one forced FULL update. A lean update that keeps them must read equal.
    if (process.env.DATACHECK) {
      meta.datacheck = await page.evaluate(() => {
        const R = window.__knotRenderer(); const H = R.plucks.host;
        const chains = [...new Set(R.plucks.active.map((p) => p.chain))];
        const grab = () => chains.map((c) => ({
          n: (H.nodes(c) ?? []).map((x) => JSON.stringify(x)),
          i: JSON.stringify(Array.from(H.gapIds(c) ?? [])),
          w: JSON.stringify(R.underWindows.get(c) ?? null),
        }));
        // Explicit order: a full update here, then the flow clock moves (the geometry with it), one update at
        // gf's lean setting (a = what a pluck then reads), one full update at that same state (b).
        const was = R.lean; const leanBefore = R.leanNow;
        R.lean = false; R.update();
        R.flowTime += 0.5;
        R.lean = true; R.update(); const leanNow = R.leanStale; const a = grab();
        R.lean = false; R.update(); const b = grab();
        R.flowTime -= 0.5; R.lean = was; R.update();
        return {
          chains, leanBefore, leanWas: was, leanNow,
          per: a.map((x, k) => ({
            nodes: x.n.length,
            nodesDiff: x.n.filter((s, j) => s !== b[k].n[j]).length + Math.abs(x.n.length - b[k].n.length),
            idsEqual: x.i === b[k].i,
            winEqual: x.w === b[k].w,
            firstDiff: x.n.map((s, j) => s === b[k].n[j] ? null : [s, b[k].n[j]]).find((v) => v) ?? null,
          })),
        };
      });
      console.log("datacheck " + JSON.stringify(meta.datacheck).slice(0, 600));
    }
    meta.movedAfter = await page.evaluate((m) => {
      const R = window.__knotRenderer(); const u = R.updateCount;
      R.flowTime = window.__k1648t0; R.flowStrength = window.__k1648f0; R.update();
      return { updatesWhileMoved: u, flowStrength: R.flowStrength, flowTime: R.flowTime };
    }, MOVE);
    await redraw();
  } else if (MOVE) {
    meta.moved = await page.evaluate((m) => {
      const R = window.__knotRenderer(); const g0 = R.geomRev; const u0 = R.updateCount;
      R.flowTime += m; R.update();
      return { geomRev: [g0, R.geomRev], updates: [u0, R.updateCount], flowStrength: R.flowStrength };
    }, MOVE);
    await redraw();
    await shot(`p${PHASES[PHASES.length - 1]}_mv`, meta);
    await page.evaluate((m) => { const R = window.__knotRenderer(); R.flowTime -= m; R.update(); }, MOVE);
    await redraw();
  }
  await page.evaluate(() => window.__knotRenderer().plucks.clear());
  await sleep(500);
  await redraw();
  await shot("end", meta);
  meta.logs = logs.slice(-30);
  meta.patchHits = await page.evaluate(() => window.__k1538hits ?? null);
  meta.gfStats = GF ? await page.evaluate(() => ({ composites: globalThis.__knotGf.stats.composites, passes: globalThis.__knotGf.stats.passes, fallback: globalThis.__knotGf.stats.fallback })) : null;
  meta.stamp = await page.evaluate(() => [...document.querySelectorAll("div")].map((d) => d.textContent ?? "").find((t) => /^P\d/.test(t))?.slice(0, 100) ?? "STAMP MISSING");
  console.log(T(), "stamp", meta.stamp, "patch hits", JSON.stringify(meta.patchHits));
  writeFileSync(join(outDir, "meta.json"), JSON.stringify(meta, null, 1));
  }
} finally {
  writeFileSync(join(baseDir0, "meta_all.json"), JSON.stringify(metaAll, null, 1));
  await browser.close();
}
console.log(T(), "done");
