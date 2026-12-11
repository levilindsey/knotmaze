// K1456 S22: a drag started during the quick tier, held through the swap. One cold load (fresh profile) of <url>
// (a gfx=quick link): once the quick tier has drawn, a real mouse press on the thread sample nearest the centre, then
// slow back-and-forth arcs until the full programs have swapped in (compileLog.quick.full) plus 3 s, then release.
// Records the grabbed sample's screen position (press, before the swap, end), gf's passes before / at the swap / end,
// page errors, context losses and gf's fallback; shots in <outDir> (<tag>_quick.png mid-drag before the swap,
// <tag>_full.png mid-drag after it).
//   node drag22.mjs <url> <freshProfileDir> <outDir> <tag>
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const [, , url, prof, outDir, tag = "drag"] = process.argv;
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const vp = { width: 1600, height: 900 };
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 1800000,
  args: [...((process.env.XARGS ?? "").includes("--use-angle") ? [] : ["--use-angle=d3d11"]), "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding",
    ...(process.env.XARGS ? process.env.XARGS.split(" ") : [])],
});
const res = { url, errors: [], lost: 0 };
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => res.errors.push(String(e).slice(0, 300)));
  p.on("console", (m) => { if (m.type() === "error") res.errors.push(("console: " + m.text()).slice(0, 300)); });
  await p.setViewport({ ...vp, deviceScaleFactor: 1 });
  await p.evaluateOnNewDocument(() => { globalThis.__lost = 0; addEventListener("webglcontextlost", () => { globalThis.__lost++; }, true); });
  await p.goto(url, { waitUntil: "domcontentloaded", timeout: 120000 });
  await p.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: 300000, polling: 50 });
  const q0 = await p.evaluate(() => ({ q: globalThis.__knotGf.compileLog.quick, passes: globalThis.__knotGf.stats.passes, t: performance.now() }));
  res.atPass1 = q0;
  // the grabbed sample, by chain and index, in screen pixels now
  const where = (c, i) => p.evaluate((c, i) => {
    const R = window.__knotRenderer(); const wt = R.root.worldTransform; const s = R.chainSamples[c];
    if (!s || i >= s.count) return null;
    return { x: wt.a * s.positions[2 * i] + wt.c * s.positions[2 * i + 1] + wt.tx, y: wt.b * s.positions[2 * i] + wt.d * s.positions[2 * i + 1] + wt.ty };
  }, c, i);
  await sleep(1500);
  const pt = await p.evaluate((cx, cy) => {
    const R = window.__knotRenderer(); const wt = R.root.worldTransform;
    let best = null, bd = 1e18;
    for (let c = 0; c < R.chainSamples.length; c++) {
      const s = R.chainSamples[c]; if (!s) continue;
      for (let i = 2; i < s.count - 2; i += 3) {
        const x = wt.a * s.positions[2 * i] + wt.c * s.positions[2 * i + 1] + wt.tx, y = wt.b * s.positions[2 * i] + wt.d * s.positions[2 * i + 1] + wt.ty;
        const d = (x - cx) ** 2 + (y - cy) ** 2; if (d < bd) { bd = d; best = { x, y, c, i }; }
      }
    }
    return best;
  }, vp.width / 2, vp.height / 2);
  res.press = { ...pt, q: await p.evaluate(() => globalThis.__knotGf.compileLog.quick), passes: await p.evaluate(() => globalThis.__knotGf.stats.passes) };
  await p.mouse.move(pt.x, pt.y); await p.mouse.down();
  const t0 = Date.now(); let swapT = -1; let shotQ = false; let k = 0;
  for (;;) {
    k++;
    const u = (k % 100) / 100; const dir = Math.floor(k / 100) % 2 ? -1 : 1;
    await p.mouse.move(pt.x + dir * 120 * Math.sin(u * Math.PI), pt.y + 70 * Math.sin(u * Math.PI * 2));
    await sleep(40);
    const s = await p.evaluate(() => ({ q: globalThis.__knotGf.compileLog.quick, passes: globalThis.__knotGf.stats.passes, fb: globalThis.__knotGf.stats.fallback }));
    if (!shotQ && k === 25) {
      shotQ = true; res.midQuick = { ...s, at: await where(pt.c, pt.i) };
      writeFileSync(join(outDir, `${tag}_quick.png`), await p.screenshot({ type: "png" }));
    }
    if (swapT < 0 && s.q && s.q.full >= 0) { swapT = Date.now(); res.atSwap = { ...s, at: await where(pt.c, pt.i), heldMs: swapT - t0 }; }
    if (swapT > 0 && Date.now() - swapT > 3000) { res.midFull = { ...s, at: await where(pt.c, pt.i) }; writeFileSync(join(outDir, `${tag}_full.png`), await p.screenshot({ type: "png" })); break; }
    if (s.q && s.q.shown < 0 && k > 50) { res.noQuick = s; break; }
    if (Date.now() - t0 > 240000) { res.capped = true; break; }
  }
  await p.mouse.up();
  await sleep(2000);
  res.end = await p.evaluate(() => ({ q: globalThis.__knotGf.compileLog.quick, passes: globalThis.__knotGf.stats.passes, fb: globalThis.__knotGf.stats.fallback, lost: globalThis.__lost }));
  res.endAt = await where(pt.c, pt.i);
} catch (e) { res.errors.push(String(e).slice(0, 300)); }
await b.close();
writeFileSync(join(outDir, `${tag}.json`), JSON.stringify(res, null, 1));
const d = (a) => (a && res.press ? Math.hypot(a.x - res.press.x, a.y - res.press.y).toFixed(0) : "-");
console.log(`${tag}: press q.shown ${res.press?.q?.shown?.toFixed?.(0)} full ${res.press?.q?.full?.toFixed?.(0)} passes ${res.press?.passes} | midQuick moved ${d(res.midQuick?.at)}px q.full ${res.midQuick?.q?.full?.toFixed?.(0)} passes ${res.midQuick?.passes}` +
  ` | swap after ${res.atSwap?.heldMs ?? "-"}ms held, moved ${d(res.atSwap?.at)}px passes ${res.atSwap?.passes} | +3s moved ${d(res.midFull?.at)}px passes ${res.midFull?.passes}` +
  ` | end passes ${res.end?.passes} fb "${res.end?.fb ?? ""}" lost ${res.end?.lost} errors ${res.errors.length}${res.errors.length ? " " + res.errors[0].slice(0, 120) : ""}${res.capped ? " CAPPED" : ""}${res.noQuick ? " NOQUICK" : ""}`);
