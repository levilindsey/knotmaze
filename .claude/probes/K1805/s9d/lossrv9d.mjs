// K1805 s9d (lossrv9d.mjs): a WebGPU device lost DURING the daily's intro reveal, the case s8's loss8 never reached
// (it waits the intro out). s8's recovery rebuilt the new device's first pipelines for the route of an instant
// (no-reveal) start, so mid-reveal the reveal set was built only once a frame asked for it; s9d's recovery names the
// route the frame is on (firstRoute(pass, !gfRevealing(r))).
// It loads <base><query> on a fresh profile (k1805s9d-prof-lossrv, deleted by exact name after), waits for WebGPU's
// first picture with the reveal still running, destroys __knotGfWgDevice, then records every 20 ms until the new
// backend object has drawn (or the cap): the new object's jobs (pipeline kinds, from table or worker, ready times),
// its first draw, and whether the reveal was still running then. One line to stdout, the record to <out.json>.
// Env CASE=webgl loses Pixi's WebGL context instead (WEBGL_lose_context, restored 300 ms later): the restore makes
// gf's pass again, with no route of its own, and s8's makePass asked for the plain set's pipelines first.
//   node lossrv9d.mjs <base, e.g. http://localhost:5992/s/> <out.json> [query=?daily=1&gfb=wgpu&snd=none] [capSecs=40]
import puppeteer from "puppeteer-core";
import { rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [, , base, out, query = "?daily=1&gfb=wgpu&snd=none", capArg = "40"] = process.argv;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const prof = join(tmpdir(), "k1805s9d-prof-lossrv");
const rep = { url: base + query, errors: [], log: [] };
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 600000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => rep.errors.push(String(e).slice(0, 300)));
  p.on("console", (m) => {
    const t = m.text();
    if (m.type() === "error") rep.errors.push(("console: " + t).slice(0, 300));
    if (/K1805/.test(t)) rep.log.push(t.slice(0, 240));
  });
  await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  const t0 = Date.now();
  await p.goto(base + query, { waitUntil: "domcontentloaded", timeout: 120000 });
  const state = () => p.evaluate(() => {
    const W = window.__knotGfWg ?? null;
    const r = window.__knotReveal?.() ?? null;
    return { now: performance.now(), backend: window.__knotGfBackend ?? null, W: !!W, first: W?.firstDrawAt ?? -1, draws: W?.draws ?? 0,
      reveal: r === null ? "none" : r.done ? "done" : "running", dev: !!window.__knotGfWgDevice };
  }).catch(() => null);
  for (;;) {
    const s = await state();
    if (s && s.W && s.first > 0) { rep.before = s; break; }
    if (Date.now() - t0 > 90000) { rep.before = s; rep.never = true; break; }
    await sleep(20);
  }
  if (!rep.never) {
    rep.forced = await p.evaluate((how) => {
      window.__lrOld = window.__knotGfWg;
      window.__lrAt = performance.now();
      if (how === "webgl") {
        // Pixi's canvas (the WebGPU canvas answers null for webgl2): lose its context, restore it 300 ms later
        for (const c of document.querySelectorAll("canvas")) {
          let gl = null;
          try { gl = c.getContext("webgl2"); } catch { continue; } // the loader's canvas went offscreen
          const x = gl?.getExtension("WEBGL_lose_context");
          if (!x) continue;
          x.loseContext();
          setTimeout(() => x.restoreContext(), 300);
          return "webgl lost";
        }
        return "no webgl canvas";
      }
      const d = window.__knotGfWgDevice;
      if (!d) return "no device";
      d.destroy();
      return "destroyed";
    }, process.env.CASE ?? "device");
    const cap = +capArg * 1000;
    const tf = Date.now();
    for (;;) {
      const s = await p.evaluate(() => {
        const W = window.__knotGfWg ?? null;
        const r = window.__knotReveal?.() ?? null;
        const fresh = !!W && W !== window.__lrOld;
        return { t: performance.now() - window.__lrAt, fresh, backend: window.__knotGfBackend ?? null, first: fresh ? W.firstDrawAt : -1,
          reveal: r === null ? "none" : r.done ? "done" : "running" };
      });
      if (!rep.firstState) rep.firstState = s;
      if (s.fresh && s.first > 0) { rep.after = s; break; }
      if (s.backend === "gl") { rep.after = s; break; }
      if (Date.now() - tf > cap) { rep.after = { ...s, capped: true }; break; }
      await sleep(20);
    }
    rep.wg = await p.evaluate(() => {
      const W = window.__knotGfWg;
      const at = window.__lrAt;
      const rel = (x) => (x > 0 ? Math.round(x - at) : -1);
      return W ? { fresh: W !== window.__lrOld, startAt: rel(W.startAt), deviceAt: rel(W.deviceAt), firstDrawAt: rel(W.firstDrawAt), draws: W.draws,
        fail: W.fail, misses: W.misses, jobs: W.jobs.map((j) => ({ kind: j.kind, from: j.from, at: rel(j.at), readyAt: rel(j.readyAt) })) } : null;
    });
  }
} catch (e) { rep.errors.push(String(e).slice(0, 300)); }
await b.close();
rmSync(prof, { recursive: true, force: true });
writeFileSync(out, JSON.stringify(rep, null, 1));
const W = rep.wg;
const pre = W ? W.jobs.filter((j) => j.readyAt >= 0 && (W.firstDrawAt < 0 || j.readyAt <= W.firstDrawAt)) : [];
console.log(`${rep.forced ?? "-"} at ${rep.before ? (rep.before.now / 1000).toFixed(2) : "-"} s (reveal ${rep.before?.reveal ?? "-"})` +
  ` | new device first draw +${W?.firstDrawAt ?? "-"} ms (reveal ${rep.after?.reveal ?? "-"}, backend ${rep.after?.backend ?? "-"}${rep.after?.capped ? ", CAPPED" : ""})` +
  ` | jobs ${W?.jobs.length ?? "-"} (${pre.length} ready by the first draw: ${pre.map((j) => j.kind).join(" ")}) | misses ${W?.misses?.length ?? "-"}` +
  `${rep.never ? " | NEVER DREW" : ""}${rep.errors.length ? " | err " + rep.errors[0].slice(0, 120) : ""}`);
