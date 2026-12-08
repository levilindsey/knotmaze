// K1709 s2b: one page load's sim clock against wall, sampled every second: simTime, asleep, mv, the
// stamp's tail, the settle phase and the view. Launch as gshot.mjs (headed, off-screen, real time).
//   node .claude/probes/K1709/simtrace.mjs <url> <seconds=50> > out.txt
import puppeteer from "puppeteer-core";
import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [, , url, secA] = process.argv;
const secs = +(secA ?? 50);
const profileDir = join(tmpdir(), `k1709-simtrace-profile-${process.pid}`);
const browser = await puppeteer.launch({
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  headless: false,
  userDataDir: profileDir,
  args: [
    "--use-angle=d3d11", "--no-first-run", "--no-default-browser-check",
    "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion",
    "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding",
  ],
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1.5 });
  page.on("pageerror", (e) => console.log("pageerror " + e.message));
  page.on("console", (m) => { const t = m.text(); if (/warn|error|rebuild|wake/i.test(t)) console.log("console " + t.slice(0, 200)); });
  const t0 = Date.now();
  await page.goto(url, { waitUntil: "load", timeout: 30000 });
  await page.bringToFront();
  while (Date.now() - t0 < secs * 1000) {
    const s = await page.evaluate(() => {
      const ps = window.__knotPS?.();
      const p = window.__knotPerf?.(1) ?? {};
      const st = window.__knotSettle?.() ?? {};
      const divs = [...document.querySelectorAll("div")].map((d) => d.textContent ?? "");
      const stamp = divs.find((t) => /^P\d/.test(t)) ?? "";
      const v = window.__knotView?.();
      return { sim: ps ? +ps.simTime.toFixed(3) : null, n: ps?.particleCount ?? null, mv: ps?.maxMove ?? null, riders: ps?.ridersPending ?? null,
        asleep: p.asleep, state: p.state, phase: st.phase, lag: st.lag, stamp: stamp.split("|").slice(1, 3).join("|"), view: v ? `${v.x.toFixed(2)},${v.y.toFixed(2)},${v.s.toFixed(3)}` : "" };
    });
    console.log(JSON.stringify({ wall: +((Date.now() - t0) / 1000).toFixed(1), ...s }));
    await sleep(1000);
  }
} finally {
  await browser.close();
  try { rmSync(profileDir, { recursive: true, force: true }); } catch { /* locked a moment */ }
}
