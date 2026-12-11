// K1777 s1: a drag started during the late compiles (K1456 S22's drag22.mjs, cut down). One load of <url> (a
// gfx=nokhr link) on a fresh profile (cold), ANGLE from env ANGLE (default vulkan), env SALT=1 salts every fragment
// shader as k1777.mjs does: once the loader is gone, a real mouse press on the thread sample nearest the centre, then
// slow arcs until gf has nothing pending plus 2 s, then release. Records the grabbed sample's screen position (press,
// 1 s in, end of the hold, after release), gf's passes and programs done at press / end, the longest frame gap while
// held, page errors, context losses and gf's fallback; a shot mid-drag (<tag>_mid.png) in <outDir>.
//   node drag77.mjs <url> <freshProfileDir> <outDir> <tag>
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const [, , url, prof, outDir, tag = "drag"] = process.argv;
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const vp = { width: 1600, height: 900 };
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 1800000,
  args: [`--use-angle=${process.env.ANGLE ?? "vulkan"}`, "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const res = { url, errors: [] };
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => res.errors.push(String(e).slice(0, 300)));
  p.on("console", (m) => { if (m.type() === "error") res.errors.push(("console: " + m.text()).slice(0, 300)); });
  await p.setViewport({ ...vp, deviceScaleFactor: 1 });
  if (process.env.SALT === "1") await p.evaluateOnNewDocument(() => { globalThis.__k1777salt = true; });
  await p.evaluateOnNewDocument(() => {
    globalThis.__lost = 0; addEventListener("webglcontextlost", () => { globalThis.__lost++; }, true);
    const fr = (globalThis.__fr = []); const raf = (t) => { if (fr.length < 40000) fr.push(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf);
    if (globalThis.__k1777salt && globalThis.WebGL2RenderingContext) {
      const P = WebGL2RenderingContext.prototype; const ss = P.shaderSource;
      const salt = (-(1e7 + Math.floor(Math.random() * 1e6))).toFixed(1);
      P.shaderSource = function (sh, src) {
        if (!/gl_Position/.test(src)) src = src.replace(/void\s+main\s*\(\s*(void)?\s*\)\s*\{/, (m) => `${m} if (gl_FragCoord.x < ${salt}) { discard; }`);
        return ss.call(this, sh, src); };
    }
  });
  await p.goto(url, { waitUntil: "domcontentloaded", timeout: 120000 });
  // the loader gone: it went up, then to opacity 0
  await p.waitForFunction(() => { const l = document.getElementById("knot-loading"); if (l && l.style.opacity === "1") globalThis.__lup = 1;
    return !!globalThis.__lup && l && l.style.opacity === "0"; }, { timeout: 300000, polling: 20 });
  const st = () => p.evaluate(() => { const G = globalThis.__knotGf; const pass = G?.compileLog?.pass ?? [];
    return { t: Math.round(performance.now()), passes: G?.stats?.passes, done: pass.filter((e) => (e.done ?? -1) >= 0).length, issued: pass.length,
      pending: !!G?.compileLog?.pending, fb: G?.stats?.fallback, lost: globalThis.__lost }; });
  const where = (c, i) => p.evaluate((c, i) => {
    const R = window.__knotRenderer(); const wt = R.root.worldTransform; const s = R.chainSamples[c];
    if (!s || i >= s.count) return null;
    return { x: wt.a * s.positions[2 * i] + wt.c * s.positions[2 * i + 1] + wt.tx, y: wt.b * s.positions[2 * i] + wt.d * s.positions[2 * i + 1] + wt.ty };
  }, c, i);
  res.shown = await st();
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
  res.press = { ...pt, ...(await st()) };
  await p.mouse.move(pt.x, pt.y); await p.mouse.down();
  const t0 = Date.now(); let k = 0; let quietAt = -1;
  for (;;) {
    k++;
    const u = (k % 100) / 100; const dir = Math.floor(k / 100) % 2 ? -1 : 1;
    await p.mouse.move(pt.x + dir * 120 * Math.sin(u * Math.PI), pt.y + 70 * Math.sin(u * Math.PI * 2));
    await sleep(40);
    if (k === 25) { res.mid = { ...(await st()), at: await where(pt.c, pt.i) }; writeFileSync(join(outDir, `${tag}_mid.png`), await p.screenshot({ type: "png" })); }
    if (k % 10 === 0) {
      const s = await st();
      if (!s.pending) { if (quietAt < 0) quietAt = Date.now(); if (Date.now() - quietAt > 2000) break; } else quietAt = -1;
    }
    if (Date.now() - t0 > 120000) { res.capped = true; break; }
  }
  res.held = { ...(await st()), at: await where(pt.c, pt.i), heldMs: Date.now() - t0 };
  await p.mouse.up();
  await sleep(1500);
  res.end = { ...(await st()), at: await where(pt.c, pt.i) };
  const fr = await p.evaluate(() => globalThis.__fr);
  let mx = 0, at = -1;
  for (let i = 1; i < fr.length; i++) { if (fr[i] < res.press.t || fr[i - 1] > res.held.t) continue; const g = fr[i] - fr[i - 1]; if (g > mx) { mx = g; at = fr[i - 1]; } }
  res.heldGap = { ms: Math.round(mx), at: Math.round(at) };
} catch (e) { res.errors.push(String(e).slice(0, 300)); }
await b.close();
writeFileSync(join(outDir, `${tag}.json`), JSON.stringify(res, null, 1));
const d = (a) => (a && res.press ? Math.hypot(a.x - res.press.x, a.y - res.press.y).toFixed(0) : "-");
console.log(`${tag}: shown ${(res.shown?.t / 1000).toFixed(2)}s progs ${res.press?.done}/${res.press?.issued} pending ${res.press?.pending} | 1s in moved ${d(res.mid?.at)}px` +
  ` | held ${res.held?.heldMs}ms moved ${d(res.held?.at)}px progs ${res.held?.done}/${res.held?.issued} passes ${res.press?.passes}->${res.held?.passes}` +
  ` | longest gap held ${res.heldGap?.ms}ms@${(res.heldGap?.at / 1000).toFixed(2)} | end fb "${res.end?.fb ?? ""}" lost ${res.end?.lost} errors ${res.errors.length}` +
  `${res.errors.length ? " " + res.errors[0].slice(0, 120) : ""}${res.capped ? " CAPPED" : ""}`);
