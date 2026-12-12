// K1456 S28 step 3: which of pass B's scene flags a link's scene sets, read from the uniform writes themselves.
// One load per link (fresh profile, deleted after), headed off-screen on the real GPU; it records every value the
// page writes to the named uniforms (getUniformLocation tags each location with its name) until gf's first pass + 3 s,
// and prints per link: each uniform's distinct values, __knotGf.gw (gi, texels) and the passes count.
//   node fl28.mjs <baseUrl> <profPrefix> <query>... (env NAMES=uGi,uGwLive,uExLive,uGapSh)
import puppeteer from "puppeteer-core";
import { rmSync } from "node:fs";
const [, , base, profPrefix, ...qs] = process.argv;
const names = (process.env.NAMES || "uGi,uGwLive,uExLive,uGapSh").split(",");
let n = 0;
for (const q of qs) {
  const prof = `${profPrefix}-${n++}`;
  const b = await puppeteer.launch({
    executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 600000,
    args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
      "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
  });
  const res = { q };
  try {
    const p = await b.newPage();
    await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
    await p.evaluateOnNewDocument((nm) => {
      const want = new Set(nm); const seen = (globalThis.__fl = {}); const tag = Symbol("n");
      for (const P of [globalThis.WebGL2RenderingContext?.prototype, globalThis.WebGLRenderingContext?.prototype]) {
        if (!P) continue;
        const gl0 = P.getUniformLocation;
        P.getUniformLocation = function (prog, name) { const l = gl0.call(this, prog, name); if (l && want.has(name)) l[tag] = name; return l; };
        for (const f of ["uniform1f", "uniform1i"]) {
          const f0 = P[f];
          P[f] = function (loc, v) { const k = loc && loc[tag]; if (k) { const s = (seen[k] ??= []); if (!s.includes(v) && s.length < 8) s.push(v); } return f0.call(this, loc, v); };
        }
      }
    }, names);
    await p.goto(base + q, { waitUntil: "load", timeout: 120000 });
    const t0 = Date.now();
    while (Date.now() - t0 < 150000) { const ps = await p.evaluate(() => globalThis.__knotGf?.stats?.passes ?? 0).catch(() => 0); if (ps > 0) break; await new Promise((r) => setTimeout(r, 500)); }
    await new Promise((r) => setTimeout(r, 3000));
    Object.assign(res, await p.evaluate(() => { const g = globalThis.__knotGf; const w = g?.gw; return { uni: globalThis.__fl, gw: w ? { gi: w.gi, texels: w.texels, nPos: w.nPos } : null, passes: g?.stats?.passes ?? 0 }; }));
  } catch (e) { res.err = String(e).slice(0, 200); }
  await b.close();
  try { if (prof.includes("k1456s28-prof-")) rmSync(prof, { recursive: true, force: true }); } catch { /* left */ }
  console.log(JSON.stringify(res));
}
