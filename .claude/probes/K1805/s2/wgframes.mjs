// K1805 s2 (wgframes.mjs): frame time at rest and in a drag, WebGL against WebGPU on one build, interleaved in one
// browser (a profile the caller names; the first load of each kind warms it and is not counted). Per load of A_4 (or env
// LINK): wait for gf's first pass, 6 s to settle, then REST: 5 s of rAF intervals in continuous loop mode; DRAG: a real
// mouse press on the thread sample nearest the centre, 6 s of slow arcs (K1777's drag77 path), rAF intervals while held,
// then release. Reports per load: rest and drag rAF median / p95 / fps, gf passes a second in the drag (the picture's
// update rate), on WebGPU its draws and composites a second, the physics' sim/wall over the drag.
//   node wgframes.mjs <base> <profileDir> <out.json> [rounds=3]      env LINK (a query, default A_4's)
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";

const [, , base, prof, out, roundsArg = "3"] = process.argv;
const LINK = process.env.LINK ?? "4.FGH1HtvQeDjm6e4BII&snd=none";
const vp = { width: 1600, height: 900 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const stat = (xs) => {
  if (!xs.length) return { n: 0 };
  const s = [...xs].sort((a, c) => a - c); const q = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
  const mean = xs.reduce((a, c) => a + c, 0) / xs.length;
  return { n: xs.length, med: +q(0.5).toFixed(2), p95: +q(0.95).toFixed(2), max: +s[s.length - 1].toFixed(1), fps: +(1000 / mean).toFixed(1) };
};
async function one(kind, counted) {
  const p = await b.newPage();
  const res = { kind, errors: [] };
  p.on("pageerror", (e) => res.errors.push(String(e).slice(0, 300)));
  p.on("console", (m) => { if (m.type() === "error" || /K1805/.test(m.text())) res.errors.push((m.type() + ": " + m.text()).slice(0, 300)); });
  await p.setViewport({ ...vp, deviceScaleFactor: 1 });
  await p.evaluateOnNewDocument(() => {
    window.__knotLoopMode = "continuous"; try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {}
    globalThis.__lost = 0; addEventListener("webglcontextlost", () => { globalThis.__lost++; }, true);
    const fr = (globalThis.__fr = []); const raf = (t) => { if (fr.length < 60000) fr.push(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf);
  });
  const url = `${base}/?${LINK}${kind === "wg" ? "&gfb=wgpu" : ""}`;
  await p.goto(url, { waitUntil: "load", timeout: 300000 });
  await p.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: 300000, polling: 200 });
  await sleep(6000);
  const snap = () => p.evaluate(() => { const G = globalThis.__knotGf; const W = globalThis.__knotGfWg; const P = window.__knotPerf?.() ?? {};
    return { t: performance.now(), passes: G?.stats?.passes ?? 0, comps: G?.stats?.composites ?? 0, wgDraws: W?.draws ?? 0, wgComps: W?.comps ?? 0,
      sim: P.simTime ?? P.sim ?? null, backend: globalThis.__knotGfBackend, fb: G?.stats?.fallback ?? null, lost: globalThis.__lost }; });
  const gaps = (a, z) => p.evaluate((a, z) => { const fr = globalThis.__fr; const g = []; for (let i = 1; i < fr.length; i++) if (fr[i - 1] >= a && fr[i] <= z) g.push(fr[i] - fr[i - 1]); return g; }, a, z);
  const r0 = await snap(); await sleep(5000); const r1 = await snap();
  res.rest = { ...stat(await gaps(r0.t, r1.t)), passesPerS: +((r1.passes - r0.passes) / ((r1.t - r0.t) / 1000)).toFixed(1) };
  const pt = await p.evaluate((cx, cy) => {
    const R = window.__knotRenderer(); const wt = R.root.worldTransform; let best = null, bd = 1e18;
    for (let c = 0; c < R.chainSamples.length; c++) {
      const s = R.chainSamples[c]; if (!s) continue;
      for (let i = 2; i < s.count - 2; i += 3) {
        const x = wt.a * s.positions[2 * i] + wt.c * s.positions[2 * i + 1] + wt.tx, y = wt.b * s.positions[2 * i] + wt.d * s.positions[2 * i + 1] + wt.ty;
        const d = (x - cx) ** 2 + (y - cy) ** 2; if (d < bd) { bd = d; best = { x, y }; }
      }
    }
    return best;
  }, vp.width / 2, vp.height / 2);
  await p.mouse.move(pt.x, pt.y); await p.mouse.down();
  await sleep(300);
  const d0 = await snap();
  for (let k = 1; k <= 150; k++) {
    const u = (k % 100) / 100; const dir = Math.floor(k / 100) % 2 ? -1 : 1;
    await p.mouse.move(pt.x + dir * 120 * Math.sin(u * Math.PI), pt.y + 70 * Math.sin(u * Math.PI * 2));
    await sleep(40);
  }
  const d1 = await snap();
  await p.mouse.up();
  const sec = (d1.t - d0.t) / 1000;
  res.drag = { ...stat(await gaps(d0.t, d1.t)), secs: +sec.toFixed(2), passesPerS: +((d1.passes - d0.passes) / sec).toFixed(1), compsPerS: +((d1.comps - d0.comps) / sec).toFixed(1),
    wgDrawsPerS: +((d1.wgDraws - d0.wgDraws) / sec).toFixed(1), simWall: d1.sim != null && d0.sim != null ? +((d1.sim - d0.sim) / sec).toFixed(3) : null };
  res.backend = d1.backend; res.fb = d1.fb; res.lost = d1.lost; res.counted = counted;
  await p.close();
  console.log(`${kind}${counted ? "" : " (warm-up)"} backend ${res.backend} | rest med ${res.rest.med} p95 ${res.rest.p95} fps ${res.rest.fps} | drag med ${res.drag.med} p95 ${res.drag.p95} max ${res.drag.max} fps ${res.drag.fps} passes/s ${res.drag.passesPerS} wgDraws/s ${res.drag.wgDrawsPerS} sim/wall ${res.drag.simWall} | lost ${res.lost}${res.fb ? " fb " + res.fb : ""}${res.errors.length ? " err " + res.errors[0].slice(0, 120) : ""}`);
  return res;
}
const all = [];
try {
  all.push(await one("gl", false)); all.push(await one("wg", false));
  for (let r = 0; r < +roundsArg; r++) for (const k of r % 2 ? ["wg", "gl"] : ["gl", "wg"]) all.push(await one(k, true));
} finally { await b.close(); writeFileSync(out, JSON.stringify(all, null, 1)); }
