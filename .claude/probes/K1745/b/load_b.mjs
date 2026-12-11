// K1745 b step 1: one cold load on a fresh profile (real time, headed, off-screen) with the MAIN thread's WebGL2 calls
// hooked: every program linked, texture allocated/uploaded and buffer allocated/uploaded, with its time from navigation
// start, its synchronous cost, its size and the src/ files on its stack (run it against `vite dev` for file names; a
// build's stacks are minified). Also gf's first pass, the load's show and the warm-up report (__knotWarmup).
//   node load_b.mjs <url> <freshProfileDir> <out.json> [capSecs=240]
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";
const [, , url, prof, out, capArg = "240"] = process.argv;
const cap = +capArg * 1000;
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const res = { url, errors: [] };
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => res.errors.push(String(e).slice(0, 300)));
  await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await p.evaluateOnNewDocument(() => {
    const now = () => performance.now();
    const K = (globalThis.__k = { pass1: -1, shown: -1, calls: {}, progs: [] });
    Error.stackTraceLimit = 40;
    const site = () => {
      const st = new Error().stack.split("\n").slice(3);
      const fs = [];
      for (const l of st) {
        const m = l.match(/\/(src\/[^?:]+)/) || l.match(/\/(node_modules\/\.vite\/deps\/[^?:]+)/);
        if (m && m[1].startsWith("src/") && !fs.includes(m[1])) fs.push(m[1]);
        if (fs.length >= 4) break;
      }
      return fs.join(" < ") || "(no src frame)";
    };
    const P = WebGL2RenderingContext.prototype;
    const srcOf = new WeakMap();
    const progSh = new WeakMap();
    const wrap = (name, info) => {
      const f = P[name];
      P[name] = function (...a) {
        const t = now();
        const r = f.apply(this, a);
        const d = now() - t;
        const s = site();
        const key = name + " | " + s;
        const c = (K.calls[key] ??= { n: 0, ms: 0, first: t, last: t, bytes: 0, dims: [] });
        c.n++; c.ms += d; c.last = t;
        const x = info ? info(a, this) : null;
        if (x?.bytes) c.bytes += x.bytes;
        if (x?.dim && c.dims.length < 6 && !c.dims.includes(x.dim)) c.dims.push(x.dim);
        if (name === "linkProgram") {
          const sh = progSh.get(a[0]) ?? [];
          const fr = sh.map((h) => srcOf.get(h) ?? "").find((s2) => /gl_FragColor|out\s+vec4|finalColor|fragColor/.test(s2)) ?? "";
          const m = fr.match(/uniform\s+\w+\s+(\w+)/g) ?? [];
          K.progs.push({ t, site: s, fragLen: fr.length, uniforms: m.slice(0, 6).map((u) => u.split(/\s+/).pop()).join(",") });
        }
        return r;
      };
    };
    const shSrc = P.shaderSource;
    P.shaderSource = function (sh, src) { srcOf.set(sh, src); return shSrc.call(this, sh, src); };
    const att = P.attachShader;
    P.attachShader = function (pr, sh) { const l = progSh.get(pr) ?? []; l.push(sh); progSh.set(pr, l); return att.call(this, pr, sh); };
    const bpp = (fmt, type) => (type === 0x1406 ? 4 : type === 0x140b || type === 0x8d61 ? 2 : 1) * (fmt === 0x1908 || fmt === 0x8814 || fmt === 0x881a || fmt === 0x8058 ? 4 : fmt === 0x1907 ? 3 : fmt === 0x8227 || fmt === 0x822b ? 2 : 1);
    wrap("linkProgram");
    wrap("compileShader");
    wrap("texImage2D", (a) => (typeof a[3] === "number" && typeof a[4] === "number" ? { dim: `${a[3]}x${a[4]}`, bytes: a[3] * a[4] * bpp(a[2], a[7]) } : { dim: `src:${a[5]?.width ?? "?"}x${a[5]?.height ?? "?"}` }));
    wrap("texStorage2D", (a) => ({ dim: `${a[3]}x${a[4]}`, bytes: a[3] * a[4] * 4 }));
    wrap("texSubImage2D", (a) => (typeof a[4] === "number" && typeof a[5] === "number" ? { dim: `${a[4]}x${a[5]}`, bytes: a[4] * a[5] * 4 } : {}));
    wrap("bufferData", (a) => ({ bytes: typeof a[1] === "number" ? a[1] : a[1]?.byteLength ?? 0 }));
    wrap("bufferSubData", (a) => ({ bytes: a[2]?.byteLength ?? 0 }));
    wrap("drawElements");
    wrap("drawArrays");
    wrap("drawElementsInstanced");
    wrap("drawArraysInstanced");
    setInterval(() => {
      const G = globalThis.__knotGf;
      if (K.pass1 < 0 && (G?.stats?.passes ?? 0) > 0) K.pass1 = now();
      const l = document.getElementById("knot-loading");
      if (l && l.style.opacity === "1") K.lup = 1;
      if (K.shown < 0 && K.lup && l && l.style.opacity === "0") K.shown = now();
    }, 20);
  });
  const t0 = Date.now();
  await p.goto(url, { waitUntil: "domcontentloaded", timeout: 120000 });
  for (;;) {
    const s = await p.evaluate(() => ({ pass1: globalThis.__k.pass1, now: performance.now() }));
    if (s.pass1 > 0 && s.now - s.pass1 > 3000) break;
    if (Date.now() - t0 > cap) { res.capped = true; break; }
    await new Promise((r) => setTimeout(r, 200));
  }
  const k = await p.evaluate(() => {
    const w = globalThis.__knotWarmup?.();
    return { pass1: globalThis.__k.pass1, shown: globalThis.__k.shown, calls: globalThis.__k.calls, progs: globalThis.__k.progs,
      warm: w ? { wave1: w.wave1, wave2: w.wave2, gateOpenAt: w.gateOpenAt, unregistered: w.unregistered } : null,
      stamp: document.body.innerText.match(/P\d[^\n]*/)?.[0] ?? "" };
  });
  Object.assign(res, k);
} finally {
  await b.close();
}
writeFileSync(out, JSON.stringify(res, null, 1));
const rows = Object.entries(res.calls ?? {}).filter(([k2]) => !k2.startsWith("draw")).sort((a, c) => a[1].first - c[1].first);
console.log(`pass1 ${(res.pass1 / 1000).toFixed(2)} s, shown ${(res.shown / 1000).toFixed(2)} s, errors ${res.errors.length}, capped ${!!res.capped}`);
for (const [k2, c] of rows) console.log(`${(c.first / 1000).toFixed(2)}-${(c.last / 1000).toFixed(2)}s n=${c.n} ${c.ms.toFixed(1)}ms ${(c.bytes / 1024).toFixed(0)}KB ${c.dims.join(" ")} :: ${k2}`);
