// K1456 S12: S11's t11.mjs (one cold or warm rp=gf load: gf's first pass, the loader's hide, the compile worker's
// links) plus the warm-up's report (__knotWarmup: wave 1, wave 2 and S12's deferred group, page clock), every rAF
// gap over 100 ms (a freeze check: the longest after the loader's hide), and an optional dropped hold (DROPAT=<ms>:
// click the loader's "Show it with the old renderer" once it is up and the page clock passed it).
//   node t12.mjs <url> <profileDir> <out.json> [capSecs=300]
// env: WAITALL=1 also waits for the worker's "all" and every warm-up group; NOGF=1 waits for the shown maze;
// TAIL=<s> (default 1.5) after the shown maze on NOGF, a fallback or a drop. Without WAITALL a gf run waits up to
// 15 s past pass1 for the deferred group to finish (its time is part of the record, not of pass1).
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";
const [, , url, prof, out, capArg = "300"] = process.argv;
const cap = +capArg * 1000;
const nogf = process.env.NOGF === "1";
const waitAll = process.env.WAITALL === "1";
const dropAt = process.env.DROPAT ? +process.env.DROPAT : null;
const tail = (process.env.TAIL ? +process.env.TAIL : 1.5) * 1000;
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const res = { url, dropAt, errors: [] };
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => res.errors.push(String(e).slice(0, 300)));
  await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await p.evaluateOnNewDocument(() => {
    const now = () => performance.now();
    const K = (globalThis.__k = { pass1: -1, shown: -1, gfAt: -1, drop: -1, lt: [], rdy: [], fg: [], nf: 0, wk: { created: -1, done: [] } });
    try {
      new PerformanceObserver((l) => { for (const e of l.getEntries()) K.lt.push([Math.round(e.startTime), Math.round(e.duration)]); })
        .observe({ type: "longtask", buffered: true });
    } catch { /* none */ }
    let last = -1;
    const raf = (t) => { K.nf++; if (last >= 0 && t - last > 100) K.fg.push([Math.round(last), Math.round(t - last)]); last = t; requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    const W0 = globalThis.Worker;
    globalThis.Worker = class extends W0 {
      constructor(u, o) {
        super(u, o);
        if (o?.name === "knot-gf-compile") {
          K.wk.created = now();
          this.addEventListener("message", (e) => K.wk.done.push({ t: now(), idx: e.data?.idx, all: !!e.data?.all, error: e.data?.error }));
        }
      }
    };
    setInterval(() => {
      const G = globalThis.__knotGf;
      if (K.pass1 < 0 && (G?.stats?.passes ?? 0) > 0) K.pass1 = now();
      if (K.gfAt < 0 && G) K.gfAt = now();
      const rd = G?.stats?.compileReady;
      if (rd != null && rd !== K.rdyLast) { K.rdyLast = rd; K.rdy.push([Math.round(now()), rd]); }
      const l = document.getElementById("knot-loading");
      if (l && l.style.opacity === "1") K.lup = 1;
      if (K.shown < 0 && K.lup && l && l.style.opacity === "0") K.shown = now();
      if (K.dropAt != null && K.drop < 0 && now() >= K.dropAt) {
        const btn = document.querySelector("#gf-hold-note button");
        if (btn) { btn.click(); K.drop = now(); }
      }
    }, 20);
  });
  if (dropAt != null) await p.evaluateOnNewDocument((d) => { globalThis.__k.dropAt = d; }, dropAt);
  const t0 = Date.now();
  await p.goto(url, { waitUntil: "domcontentloaded", timeout: 120000 });
  const warmDone = () => {
    const w = globalThis.__knotWarmup?.();
    if (!w) return true;
    const ok = (v) => !v || v.doneAt != null || v.timedOut;
    return ok(w.wave1) && ok(w.deferred) && (w.deferHeld?.length ?? 0) === 0 && (!globalThis.__k.wantW2 || ok(w.wave2));
  };
  for (;;) {
    const s = await p.evaluate((wd) => ({ pass1: globalThis.__k.pass1, shown: globalThis.__k.shown, now: performance.now(), fb: globalThis.__knotGf?.stats?.fallback,
      all: (globalThis.__k.wk.done.find((d) => d.all) ?? { t: -1 }).t, drop: globalThis.__k.drop, wd: (0, eval)(`(${wd})`)() }), warmDone.toString());
    if (s.fb && !res.fallback) res.fallback = s.fb;
    const after = (t) => s.now - t;
    if (!nogf && !res.fallback && s.drop < 0 && s.pass1 > 0 && after(s.pass1) > 1000) {
      if (waitAll ? s.all > 0 && s.wd : s.wd || after(s.pass1) > 15000) break;
    }
    if (nogf && s.shown > 0 && after(s.shown) > tail) break;
    if ((res.fallback || s.drop > 0) && s.shown > 0 && after(s.shown) > tail && (!waitAll || s.wd)) break;
    if (Date.now() - t0 > cap) { res.capped = true; break; }
    await new Promise((r) => setTimeout(r, 200));
  }
  Object.assign(res, await p.evaluate(() => {
    const K = globalThis.__k; const G = globalThis.__knotGf?.stats;
    const w = globalThis.__knotWarmup?.();
    const wv = (v) => (v ? { n: v.names.length, sub: Math.round(v.submitAt), done: v.doneAt == null ? null : Math.round(v.doneAt), to: v.timedOut } : null);
    return {
      k: K, gf: G ? { worker: G.compileWorker, issued: G.compileIssued, ready: G.compileReady, passes: G.passes, fallback: G.fallback } : null,
      warm: w ? { par: w.parallel, late: w.lateEnabled, ab: w.aborted, gate: w.gateOpenAt == null ? null : Math.round(w.gateOpenAt), w1: wv(w.wave1), w2: wv(w.wave2),
        def: wv(w.deferred), defNames: w.deferred?.names ?? [], held: w.deferHeld ?? [], own: w.deferOwnContext ?? false, dfail: (w.deferFailures ?? []).map((f) => f.name), fail: (w.failures ?? []).map((f) => f.name) } : null,
    };
  }));
} catch (e) { res.errors.push(String(e).slice(0, 300)); }
await b.close();
writeFileSync(out, JSON.stringify(res, null, 1));
const K = res.k ?? { wk: { done: [] }, fg: [] };
const s = (x) => (x == null || x < 0 ? "-" : (x / 1000).toFixed(2));
const all = (K.wk.done.find((d) => d.all) ?? { t: -1 }).t;
const W = res.warm;
const gapAfter = K.shown > 0 ? K.fg.filter(([t]) => t >= K.shown).reduce((a, [, g]) => Math.max(a, g), 0) : null;
console.log(`pass1 ${s(K.pass1)} shown ${s(K.shown)} all ${s(all)} w1 ${s(W?.w1?.done)} w2 ${s(W?.w2?.done)} def ${W?.def ? `${W.def.n}:${s(W.def.sub)}-${s(W.def.done)}` : "-"}` +
  `${W?.held?.length ? ` held ${W.held.length}` : ""} own ${W?.own ? 1 : 0}${W?.dfail?.length ? ` dfail ${W.dfail.join("+")}` : ""}${W?.fail?.length ? ` fail ${W.fail.join("+")}` : ""}` +
  ` | gapAfterShown ${gapAfter ?? "-"}ms maxGap ${K.fg.reduce((a, [, g]) => Math.max(a, g), 0)}ms${K.drop > 0 ? ` drop ${s(K.drop)}` : ""}` +
  `${res.fallback ? " fb " + String(res.fallback).slice(0, 40) : ""}${res.capped ? " CAPPED" : ""}${res.errors.length ? " err " + res.errors[0].slice(0, 80) : ""}`);
