// K1749 s2: who adds and removes html.km-intro (the chrome gate), when, with a short stack; and the loader's
// show/hide calls. One load in a fresh profile, until __knotPerf().state leaves "loading" + 1 s (or the cap).
//   node ki.mjs <url> <freshProfileDir> [capSecs=40]
import puppeteer from "puppeteer-core";

const [, , url, prof, capArg = "40"] = process.argv;
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
try {
  const p = await b.newPage();
  await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await p.evaluateOnNewDocument(() => {
    const L = (globalThis.__ki = []);
    const t = () => (performance.now() / 1000).toFixed(3);
    const stack = () => (new Error().stack ?? "").split("\n").slice(2, 5).map((s) => s.trim().replace(/https?:\/\/[^/]+\//, "")).join(" < ");
    for (const m of ["add", "remove", "toggle"]) {
      const o = DOMTokenList.prototype[m];
      DOMTokenList.prototype[m] = function (...a) {
        if (a.includes("km-intro")) L.push(`${t()} ${m} ${stack()}`);
        return o.apply(this, a);
      };
    }
    let lastSt = null;
    const iv = setInterval(() => {
      let st = null; try { st = globalThis.__knotPerf?.()?.state ?? null; } catch { /* not yet */ }
      if (st !== lastSt) { L.push(`${t()} state ${st}`); lastSt = st; }
      const l = document.getElementById("knot-loading");
      const op = l ? l.style.opacity : "none";
      if (op !== globalThis.__kiOp) { L.push(`${t()} loader opacity ${op}`); globalThis.__kiOp = op; }
    }, 10);
    void iv;
  });
  await p.goto(url, { waitUntil: "domcontentloaded" });
  const t0 = Date.now();
  let liveAt = -1;
  while (Date.now() - t0 < +capArg * 1000) {
    await new Promise((r) => setTimeout(r, 200));
    const st = await p.evaluate(() => globalThis.__knotPerf?.()?.state ?? null).catch(() => null);
    if (st && st !== "loading" && liveAt < 0 && Date.now() - t0 > 1500) liveAt = Date.now();
    if (liveAt > 0 && Date.now() - liveAt > 1000) break;
  }
  const L = await p.evaluate(() => globalThis.__ki);
  for (const s of L) console.log(s.slice(0, 260));
} finally {
  await b.close();
}
