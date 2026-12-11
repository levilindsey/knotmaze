// K1774 s3: a slice worker's spawn cost: on <base>/<tag>/credits.html (same origin), spawn N module workers of the
// build's gf_slice_worker asset, time each until its hello, terminate; REPS rounds in a fresh profile (round 1 cold).
//   node sp74.mjs <baseUrl> <tag> <slice asset file name> [N=8] [REPS=6]   -> one line: tag, asset, bytes, round ms (max over N)
import puppeteer from "puppeteer-core";
import { rmSync } from "node:fs";
import { join } from "node:path";
const [, , base, tag, slice, nArg, repArg] = process.argv; const N = +(nArg ?? 8), REPS = +(repArg ?? 6);
const prof = join(process.env.TEMP, `k1774s3_sp_${Date.now()}`);
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof,
  args: ["--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--disable-renderer-backgrounding"] });
try {
  const page = await browser.newPage();
  await page.goto(`${base}/${tag}/credits.html`, { waitUntil: "load" });
  const bytes = (await (await fetch(`${base}/${tag}/assets/${slice}`)).arrayBuffer()).byteLength;
  const rounds = await page.evaluate(async (url, N, REPS) => {
    const out = [];
    for (let r = 0; r < REPS; r++) {
      const t0 = performance.now();
      const ws = []; const ts = await Promise.all(Array.from({ length: N }, () => new Promise((res) => {
        const w = new Worker(url, { type: "module" }); ws.push(w); w.onmessage = () => res(performance.now() - t0); w.onerror = () => res(-1);
      })));
      out.push(Math.max(...ts)); for (const w of ws) w.terminate(); await new Promise((r) => setTimeout(r, 300));
    }
    return out;
  }, `${base}/${tag}/assets/${slice}`, N, REPS);
  console.log(tag, slice, bytes, rounds.map((x) => x.toFixed(1)).join(" "));
} finally { await browser.close(); try { rmSync(prof, { recursive: true, force: true }); } catch { /* locked */ } }
