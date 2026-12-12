// K1773 s2: in-app exactness of the WASM build. Loads a link with &phw=0 (in-thread: the same state every load,
// probes.md K550) on each base, waits for the first sleep, and prints __knotPhysDump()'s sim time and hashes.
//   node exact_app.mjs <out.txt> <loads per base> <url base>... (e.g. http://localhost:5951/m/)
// Headed, off-screen Chrome; its profile is out/exprof_<pid>, removed after by exact name. Run under the perf lock.
import puppeteer from "puppeteer-core";
import { appendFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const [, , OUTFILE, LOADS, ...BASES] = process.argv;
const QUERY = "?4.FGH1HtvQeDjm6e4BII&am=instant&phw=0&snd=none&fw=0";
const here = dirname(fileURLToPath(import.meta.url));
const log = (s) => { console.log(s); appendFileSync(OUTFILE, s + "\n"); };
writeFileSync(OUTFILE, "");
const prof = join(here, "out", `exprof_${process.pid}`);
mkdirSync(prof, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, defaultViewport: null,
  args: ["--window-position=2200,50", "--window-size=1200,900", "--disable-features=CalculateNativeWinOcclusion",
    "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--no-first-run", "--no-default-browser-check"],
});
const seen = new Map();
let code = 0;
try {
  log(`${new Date().toISOString()} chrome ${await browser.version()} query ${QUERY}`);
  for (let r = 0; r < +LOADS; r++) {
    for (const base of BASES) {
      const page = await browser.newPage();
      const errs = [];
      page.on("pageerror", (e) => errs.push(String(e)));
      await page.goto(base + QUERY);
      const t0 = Date.now();
      let st = null;
      for (;;) {
        await new Promise((res) => setTimeout(res, 500));
        st = await page.evaluate(() => {
          const p = window.__knotPerf?.();
          return p ? { asleep: p.asleep, kind: p.kind } : null;
        }).catch(() => null);
        if (st?.asleep) break;
        if (Date.now() - t0 > 90000) break;
      }
      const d = await page.evaluate(async () => {
        const x = await window.__knotPhysDump();
        return { simTime: x.simTime, n: x.n, c: x.c, kind: x.kind, hashes: x.hashes };
      }).catch((e) => ({ error: String(e) }));
      const stamp = await page.evaluate(() => window.__knotBuild?.() ?? document.title).catch(() => "");
      const key = JSON.stringify({ simTime: d.simTime, hashes: d.hashes });
      const tag = base.split("/").filter(Boolean).pop();
      log(`load ${r} ${tag}: asleep ${st?.asleep} after ${((Date.now() - t0) / 1000).toFixed(1)} s, host ${d.kind}, n ${d.n}, ` +
        `sim ${d.simTime}, hashes ${JSON.stringify(d.hashes ?? d.error)}${errs.length ? `, pageerrors ${errs.length}: ${errs[0]}` : ""}`);
      seen.set(key, [...(seen.get(key) ?? []), `${tag}#${r}`]);
      if (!st?.asleep || d.error) code = 2;
      await page.close();
    }
  }
  log(seen.size === 1 ? `EQUAL: every load slept in one state (${[...seen.values()][0].join(", ")})` :
    `DIFFER: ${seen.size} states: ${[...seen.values()].map((v) => v.join(",")).join(" | ")}`);
  if (seen.size !== 1) code = code || 1;
} finally {
  await browser.close().catch(() => {});
  rmSync(prof, { recursive: true, force: true });
}
process.exit(code);
