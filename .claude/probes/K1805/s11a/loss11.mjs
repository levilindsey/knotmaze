// K1805 s11a (loss11.mjs): s8's loss8.mjs under the query given (s11a: ?daily=1&gfb=auto&snd=none), plus the stored
// record and __knotGfWgRemembered at the end (line RECORD ...); the profile (k1805s11a-prof-loss-<case>) is KEPT for
// the next load, which loss11.ps1 runs (cold11.mjs, PRE=6000) and then deletes it.
// K1805 s8 (loss8.mjs): a WebGPU loss AFTER gf's first picture, forced twice on one daily under gfb=wgpu: the
// first must recover on WebGPU (a new device), the second fall back to WebGL; the walk, the attempt and the clock
// survive both, and a move works after each. Cases:
//   destroy     __knotGfWgDevice.destroy() (device.lost, reason "destroyed")
//   uncaptured  a render pipeline with a missing entry point on the live device (no error scope: an uncaptured
//               validation error)
// It waits out the daily's intro, makes two moves, then per round: forces the case, records the cover
// (#km-gl-lost), __knotContext().gpu, the backend and gf's passes / composites every 20 ms until the episode ends
// (gpu.restores rises) or the cap, shoots the end state, compares the walk with the one before, and moves once more.
// One fresh profile (k1805s8-prof-loss-<case>, deleted by exact name after). Shots and the record go to <outDir>.
//   node loss8.mjs <base, e.g. http://localhost:5983/s/> <outDir> <destroy|uncaptured> [query=?daily=1&gfb=wgpu&snd=none]
import puppeteer from "puppeteer-core";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [, , base, outDir, kind = "destroy", query = "?daily=1&gfb=wgpu&snd=none"] = process.argv;
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const prof = join(tmpdir(), `k1805s11a-prof-loss-${kind}`);
const rep = { url: base + query, kind, steps: [], rounds: [], checks: [], errors: [] };
const check = (name, ok, info) => { rep.checks.push({ name, ok: !!ok, info }); console.log(`${ok ? "PASS" : "FAIL"} ${name}${info !== undefined ? " " + JSON.stringify(info) : ""}`); };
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
    if (m.type() === "error" || /K1805/.test(t)) rep.steps.push({ at: Date.now(), console: `${m.type()}: ${t.slice(0, 300)}` });
  });
  await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await p.evaluateOnNewDocument(() => {
    // the timeline: cover, gpu model, backend, gf's counters, the WebGPU backend object's identity
    const T = (globalThis.__l = { on: false, rows: [], wgIds: new WeakMap(), nextId: 1 });
    setInterval(() => {
      if (!T.on) return;
      const c = document.getElementById("km-gl-lost");
      const ctx = globalThis.__knotContext?.() ?? null;
      const st = globalThis.__knotGf?.stats ?? {};
      const W = globalThis.__knotGfWg ?? null;
      let wid = 0;
      if (W) { wid = T.wgIds.get(W) ?? 0; if (!wid) { wid = T.nextId++; T.wgIds.set(W, wid); } }
      const row = [Math.round(performance.now()), c ? (c.textContent?.includes("Graphics paused") ? "msg" : "cover") : "-",
        ctx ? `${ctx.gpu.lost ? 1 : 0}/${ctx.gpu.losses}/${ctx.gpu.restores}` : "?", globalThis.__knotGfBackend ?? null,
        st.passes ?? -1, st.composites ?? -1, wid, ctx?.suspended ? 1 : 0];
      const last = T.rows[T.rows.length - 1];
      if (!last || last.slice(1, 4).join() !== row.slice(1, 4).join() || last[6] !== row[6] || last[7] !== row[7]) T.rows.push(row);
      else T.last = row;
    }, 20);
  });
  const t0 = Date.now();
  await p.goto(base + query, { waitUntil: "load", timeout: 120000 });
  // the intro's end, as probe_daily's waitReady, plus gf's first WebGPU picture
  for (let i = 0; ; i++) {
    const s = await p.evaluate(() => {
      const f = window.__knotFabric?.();
      const r = window.__knotReveal?.();
      const perf = window.__knotPerf?.(1);
      return { f: !!f, revealDone: r === null || (r && r.done), state: perf?.state ?? null, passes: window.__knotGf?.stats?.passes ?? 0,
        backend: window.__knotGfBackend ?? null };
    }).catch(() => null);
    if (s && s.f && s.revealDone && s.state !== "loading" && s.passes > 0) { rep.steps.push({ ready: Date.now() - t0, ...s }); break; }
    if (Date.now() - t0 > 180000) throw new Error(`never ready: ${JSON.stringify(s)}`);
    await sleep(100);
  }
  await sleep(600);
  await p.evaluate(() => window.__knotLoop?.({ continuous: true }));
  check("starts on WebGPU", (await p.evaluate(() => window.__knotGfBackend)) === "wgpu");

  const walk = () => p.evaluate(() => {
    const f = window.__knotFabric();
    const d = window.__knotDaily();
    return { head: f.head, pathLength: f.pathLength, walked: f.walked, taps: d.taps, moves: d.moves, path: d.path,
      startedAt: d.attemptStartedAt, clock: d.clock.state, saved: d.saved ? JSON.stringify(d.saved.taps ?? d.saved) : null };
  });
  const move = async (label) => {
    const before = await walk();
    const e = await p.evaluate(() => {
      const cm = window.__knotFabric().choiceMoves;
      cm.sort((a, b) => a.moves - b.moves);
      return cm.length ? cm[0].edge : -1;
    });
    const ok = await p.evaluate((x) => window.__knotTurnMove(x), e);
    for (let i = 0; i < 60; i++) { if (!(await p.evaluate(() => window.__knotFabric().animating))) break; await sleep(100); }
    await sleep(300);
    const after = await walk();
    rep.steps.push({ move: label, edge: e, ok, from: before.head, to: after.head, taps: after.taps.length });
    return { ok, before, after };
  };
  await move("pre 1");
  await move("pre 2");
  await sleep(1200); // the attempt's periodic save
  await p.screenshot({ path: join(outDir, `${kind}_0_before.png`) });

  for (let round = 1; round <= 2; round++) {
    const w0 = await walk();
    await p.evaluate(() => { window.__l.on = true; window.__l.rows = []; });
    const forced = await p.evaluate((k) => {
      try {
        if (k === "destroy") {
          const d = window.__knotGfWgDevice;
          if (!d) return "no device";
          d.destroy();
          return "destroyed";
        }
        const d = window.__knotGfWgDevice;
        if (!d) return "no device";
        const m = d.createShaderModule({ code: "@vertex fn vs() -> @builtin(position) vec4f { return vec4f(0.0); }" });
        d.createRenderPipeline({ layout: "auto", vertex: { module: m, entryPoint: "nope" } });
        return "pipeline asked";
      } catch (e) { return "threw: " + String(e).slice(0, 200); }
    }, kind);
    const tf = Date.now();
    // the episode ends when gpu.restores reaches the round; then the page must keep drawing
    let end = null;
    for (;;) {
      const s = await p.evaluate(() => ({ gpu: window.__knotContext().gpu, backend: window.__knotGfBackend, comp: window.__knotGf?.stats?.composites ?? -1,
        cover: !!document.getElementById("km-gl-lost") }));
      if (s.gpu.restores >= 1 && s.gpu.restores >= round && !s.gpu.lost && !s.cover) { end = s; break; }
      if (Date.now() - tf > 150000) { end = { ...s, capped: true }; break; }
      await sleep(100);
    }
    const ms = Date.now() - tf;
    const c0 = await p.evaluate(() => window.__knotGf?.stats?.composites ?? -1);
    await sleep(1500);
    const c1 = await p.evaluate(() => window.__knotGf?.stats?.composites ?? -1);
    const tl = await p.evaluate(() => { window.__l.on = false; return { rows: window.__l.rows, last: window.__l.last ?? null }; });
    await p.screenshot({ path: join(outDir, `${kind}_${round}_after.png`) });
    const w1 = await walk();
    const keep = ["head", "pathLength", "walked", "moves", "startedAt"].every((k) => w0[k] === w1[k]) &&
      JSON.stringify(w0.taps) === JSON.stringify(w1.taps) && JSON.stringify(w0.path) === JSON.stringify(w1.path);
    const mv = await move(`post ${round}`);
    const r = { round, forced, ms, end, drawing: c1 > c0, comp: [c0, c1], keep, w0, w1, moved: mv.ok && mv.after.head !== mv.before.head,
      timeline: tl.rows, tlLast: tl.last };
    rep.rounds.push(r);
    const want = round === 1 ? "wgpu" : "gl";
    check(`round ${round} (${forced}): the episode ends in ${ms} ms`, !end.capped, end);
    check(`round ${round}: on ${want}`, end.backend === want, end.backend);
    check(`round ${round}: gf draws after`, c1 > c0, [c0, c1]);
    check(`round ${round}: the walk and the attempt are kept`, keep, keep ? undefined : { w0, w1 });
    check(`round ${round}: a move after works`, r.moved, { from: mv.before.head, to: mv.after.head });
    check(`round ${round}: the loop never suspended`, !tl.rows.some((x) => x[7] === 1));
    await sleep(800);
  }
  await p.screenshot({ path: join(outDir, `${kind}_3_end.png`) });
  rep.final = await p.evaluate(() => ({ ctx: window.__knotContext(), backend: window.__knotGfBackend, why: window.__knotGfBackendWhy,
    note: window.__knotGfBackendNote, wg: window.__knotGfWg ? { fail: window.__knotGfWg.fail ?? null } : null,
    clock: window.__knotDaily().clock, saved: window.__knotDaily().saved,
    record: (() => { try { return localStorage.getItem("knotmaze.gfWgpu"); } catch { return "unreadable"; } })(), remembered: globalThis.__knotGfWgRemembered ?? null }));
  console.log(`RECORD ${rep.final.record ?? "none"} | remembered ${JSON.stringify(rep.final.remembered)}`);
  check("clock running at the end", rep.final.clock.state === "running", rep.final.clock);
} catch (e) { rep.errors.push(String(e).slice(0, 400)); console.log("ERROR " + String(e).slice(0, 300)); }
await b.close();
// s11a: the profile stays for the next load (next11 in loss11.ps1), which deletes it.
check("no page errors", rep.errors.length === 0, rep.errors.slice(0, 3));
writeFileSync(join(outDir, `${kind}.json`), JSON.stringify(rep, null, 1));
const failed = rep.checks.filter((c) => !c.ok).length;
console.log(`CHECK ${rep.checks.length - failed}/${rep.checks.length} passed`);
