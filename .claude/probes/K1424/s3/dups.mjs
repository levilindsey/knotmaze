// K1424 s2: per routed arm, the raw sample index the route band computes (arc0 / arcPer) against the
// kept-sample index the look tables use (exact repeats of the last kept sample dropped, gf_look.ts positions()).
//   node dups.mjs <origin> <out.json> "<link query>" "ch:slot,ch:slot,..."
import puppeteer from "puppeteer-core";
import { join } from "node:path";
import { writeFileSync } from "node:fs";
const [origin, out, q, armsArg] = process.argv.slice(2);
const arms = armsArg.split(",").map((s) => s.split(":").map(Number));
const browser = await puppeteer.launch({
  protocolTimeout: 300000,
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  headless: false,
  userDataDir: join(process.env.TEMP, `k1424s3-prof-dups`),
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50",
    "--window-size=1240,960", "--disable-gpu-watchdog", "--disable-features=CalculateNativeWinOcclusion",
    "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 800, deviceScaleFactor: 1 });
  await page.goto(`${origin}/?${q}`, { waitUntil: "load" });
  await page.waitForFunction(() => { const p = window.__knotPerf?.(); return !!(p && p.state !== "loading" && p.asleep === true); }, { timeout: 180000, polling: 500 });
  const res = await page.evaluate((arms) => {
    const r = window.__knotRenderer();
    return arms.map(([ch, slot]) => {
      const S = r.chainSamples[ch];
      if (!S) return { ch, slot, none: true };
      const xy = S.positions; const n = S.count;
      const arcPer = S.totalLength / (S.closed ? n : Math.max(1, n - 1));
      const arc0 = S.controlArcLengths[slot];
      const raw = arc0 / arcPer;
      const kept = new Int32Array(n); let kv = 0, l = -1; const dupAt = [];
      for (let k = 0; k < n; k++) {
        if (l >= 0 && xy[2 * k] === xy[2 * l] && xy[2 * k + 1] === xy[2 * l + 1]) { kept[k] = kv - 1; dupAt.push(k); continue; }
        kept[k] = kv++; l = k;
      }
      const k0 = Math.min(n - 1, Math.floor(raw));
      return { ch, slot, n, closed: S.closed, arcPer, raw, keptAtRaw: kept[k0] + (raw - k0), dropsBefore: dupAt.filter((k) => k <= raw).length, dropsTotal: dupAt.length, firstDrops: dupAt.slice(0, 12) };
    });
  }, arms);
  writeFileSync(out, JSON.stringify(res, null, 1));
  for (const x of res) console.log(JSON.stringify(x));
} finally {
  await browser.close();
}
