// K1456 S9 step 1: the CPU mirror (eval.ts GfEval) over every device pixel of a link's gf picture, counting per
// pixel the (configuration, surface) pairs whose cutJoin or vertex value is nonzero: what a pass that moves
// cutJoin and vtx out of pass A must carry. Runs on the DEV server (imports /src/render/gpu_field/eval.ts).
// Ungated: every surface of every configuration, cutJoin over the corners layers() would test, and vtx (a pass
// without the faces cannot know layers()'s `v < 1` gate). Gated: the calls layers() itself makes.
//   node count9.mjs <base> <profileDir> <out.json> <query> [stride=1] [dpr=1]
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";
const [, , base, prof, out, query, strideArg = "1", dprArg = "1"] = process.argv;
const stride = +strideArg, dpr = +dprArg;
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 3600000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1660,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const T0 = Date.now(); const T = () => ((Date.now() - T0) / 1000).toFixed(0) + "s";
try {
  const page = await b.newPage();
  page.on("pageerror", (e) => console.log(`pageerror ${e.message.slice(0, 200)}`));
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {} });
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: dpr });
  await page.goto(`${base}/?${query}`, { waitUntil: "load", timeout: 900000 });
  await page.bringToFront();
  await page.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: 900000, polling: 500 });
  console.log(T(), "gf passes > 0; settling 8 s");
  await new Promise((r) => setTimeout(r, 8000));
  const res = await page.evaluate(async (stride) => {
    const { GfEval } = await import("/src/render/gpu_field/eval.ts");
    const Tb = globalThis.__knotGf.tables; const r = window.__knotRenderer();
    const ev = new GfEval({ ...Tb, homeOn: globalThis.__knotGfHome === true }); ev.fadeLength = Math.max(0, r.fadeLength);
    const wt = r.root.worldTransform; const d = window.devicePixelRatio;
    const A = [wt.a * d, wt.b * d, wt.c * d, wt.d * d, wt.tx * d, wt.ty * d];
    const W = Math.round(window.innerWidth * d), H = Math.round(window.innerHeight * d);
    const oL = ev.layers, oCJ = ev.cutJoin, oV = ev.vtx;
    let inL = false, cfgN = 0, rec = [], gCalls = 0, gNz = 0, uCalls = 0;
    ev.cutJoin = function (...a) { const v = oCJ.apply(this, a); if (inL) { gCalls++; if (v > 0) gNz++; } else uCalls++; return v; };
    ev.vtx = function (...a) { const v = oV.apply(this, a); if (inL) { gCalls++; if (v > 0) gNz++; } else uCalls++; return v; };
    const T = Tb;
    ev.layers = function (x, y) {
      inL = true; oL.call(this, x, y); inL = false;
      for (let e = 0; e < this.ns; e++) {
        const S = this.sid[e]; let cj = 0;
        for (let i = 0; i < this.nk; i++) {
          const k = this.kk[i]; if (T.kG[k] !== S || T.kThru[k] || !(T.kR[k] > 0) || this.tight(k)) continue;
          const v = this.cutJoin(k, S, x, y); if (v > cj) cj = v;
        }
        const vx = this.vtx(S, x, y);
        rec.push([cfgN, S, cj, vx]);
      }
      cfgN++;
    };
    const hist = {}, histS = {}, histCfgs = {}; let px = 0, pxNz = 0, varies = 0, cjvx = 0, maxNs = 0, negS = 0, maxPair = 0, ex = [];
    for (let y = 0; y < H; y += stride) for (let x = 0; x < W; x += stride) {
      const wx = (x + 0.5 - A[4]) / A[0], wy = (y + 0.5 - A[5]) / A[3];
      rec = []; cfgN = 0;
      ev.eval(wx, wy); px++;
      let n = 0; const byS = new Map();
      for (const [c, S, cj, vx] of rec) {
        if (rec.length > maxNs) maxNs = rec.length;
        const M = Math.max(cj, vx); if (!(M > 0)) continue;
        n++; if (S < 0) negS++; if (cj > 0 && vx > 0) cjvx++;
        if (!byS.has(S)) byS.set(S, []); byS.get(S).push([c, M]);
      }
      hist[n] = (hist[n] ?? 0) + 1;
      histCfgs[cfgN] = (histCfgs[cfgN] ?? 0) + 1;
      if (n > 0) {
        pxNz++; histS[byS.size] = (histS[byS.size] ?? 0) + 1;
        for (const [, l] of byS) if (l.some(([, M]) => M !== l[0][1]) || (l.length !== cfgN)) varies++;
        if (n > maxPair) { maxPair = n; ex = [x, y, JSON.stringify(rec)]; }
      }
    }
    return { W, H, stride, px, pxNz, hist, histS, histCfgs, varies, cjvx, maxNs, negS, maxPair, ex, gCalls, gNz, uCalls };
  }, stride);
  console.log(T(), JSON.stringify(res).slice(0, 600));
  writeFileSync(out, JSON.stringify(res, null, 1));
} finally { await b.close(); }
