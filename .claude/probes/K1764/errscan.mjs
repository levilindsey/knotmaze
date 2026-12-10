// K1764 s2: which GL call raises the INVALID_OPERATION (1282) that the Pixel's fd marks found pending before some
// programs' first draws. Desktop, KHR_parallel_shader_compile HIDDEN (getSupportedExtensions filtered, getExtension
// null), so both builds take the phone's path. Every WebGL call is followed by a real getError; the first errors are
// kept with the call's name, its first args and a short stack. One headed off-screen Chrome, one fresh profile per run.
//   node errscan.mjs <outJson> <profileDir> <url> [tag]
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";

const [, , outJson, profileDir, url, tag = ""] = process.argv;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir, protocolTimeout: 600000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1260,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
let res;
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 800, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => {
    const E = (globalThis.__k1764err = { n: 0, calls: 0, first: [], byFn: {} });
    const KHR = "KHR_parallel_shader_compile";
    for (const C of [globalThis.WebGL2RenderingContext, globalThis.WebGLRenderingContext]) {
      if (!C) continue;
      const P = C.prototype, ge = P.getError;
      for (const k of Object.getOwnPropertyNames(P)) {
        const d = Object.getOwnPropertyDescriptor(P, k);
        if (!d || typeof d.value !== "function" || k === "getError" || k === "constructor") continue;
        const f = d.value;
        P[k] = function (...a) {
          let v;
          if (k === "getSupportedExtensions") v = (f.apply(this, a) ?? []).filter((x) => x !== KHR);
          else if (k === "getExtension" && a[0] === KHR) v = null;
          else v = f.apply(this, a);
          E.calls++;
          const e = ge.call(this);
          if (e) {
            E.n++;
            E.byFn[`${k}:${e}`] = (E.byFn[`${k}:${e}`] ?? 0) + 1;
            if (E.first.length < 12) {
              const st = (new Error().stack ?? "").split("\n").slice(2, 6).map((s) => s.trim().replace(/https?:\/\/[^/]+\//, "")).join(" < ");
              E.first.push({ t: Math.round(performance.now()), fn: k, err: e, args: a.slice(0, 4).map((x) => (typeof x === "number" ? x : typeof x)), st });
            }
          }
          return v;
        };
      }
    }
  });
  const t0 = Date.now();
  await page.goto(url, { waitUntil: "domcontentloaded" });
  let f;
  for (;;) {
    f = await page.evaluate(() => {
      const G = globalThis.__knotGf, l = document.getElementById("knot-loading");
      return { passes: G?.stats?.passes ?? 0, loader: l ? l.style.opacity : "none", noKhr: G?.compileLog?.noKhr ?? null, pending: !!G?.compileLog?.pending };
    });
    if (f.passes > 0 && f.loader === "0" && !f.pending) break;
    if (Date.now() - t0 > 150000) { f.timeout = true; break; }
    await sleep(250);
  }
  await sleep(3000);
  const E = await page.evaluate(() => globalThis.__k1764err);
  res = { tag, url, readyS: (Date.now() - t0) / 1000, ...f, ...E };
} finally {
  await browser.close();
}
writeFileSync(outJson, JSON.stringify(res, null, 1));
console.log(`${tag}: ready ${res.readyS}s passes ${res.passes} noKhr ${res.noKhr}${res.timeout ? " TIMEOUT" : ""} calls ${res.calls} errors ${res.n} ${JSON.stringify(res.byFn)}`);
for (const x of res.first.slice(0, 6)) console.log(`  ${x.t}ms ${x.fn} err ${x.err} args ${JSON.stringify(x.args)} @ ${x.st.slice(0, 220)}`);
