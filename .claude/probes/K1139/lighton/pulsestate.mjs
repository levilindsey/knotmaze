// K1139 light-on: the pulse declaration at rest on one link, per build (no pixels). For the A_4 no-move diff.
//   node pulsestate.mjs <base> <query> <out.json>
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
const [, , BASE, Q, OUT] = process.argv;
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false,
  userDataDir: join(process.env.TEMP, `k1139lo-ps-${Date.now()}`),
  args: ["--use-angle=d3d11", "--no-first-run", "--window-position=2200,50", "--window-size=1400,900",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1700, height: 950, deviceScaleFactor: 1 });
  await page.goto(`${BASE}/?${Q}&fw=0&snd=none`, { waitUntil: "load", timeout: 120000 });
  await page.waitForFunction(() => { const s = window.__knotPerf?.()?.state; return s && s !== "loading"; }, { timeout: 300000, polling: 300 });
  const res = await page.evaluate(async () => {
    await window.__knotPhysFreeze(true);
    await window.__knotStepUntil(20);
    window.__knotPinClocks?.(100);
    await new Promise((r) => setTimeout(r, 500));
    const r = window.__knotRenderer();
    const ps = r.paintState ?? r.paint ?? {};
    const pick = (o) => o && Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v !== "object" || v === null));
    return {
      shift: ps.pulseShift, dot: ps.pulseDot, fadeBase: ps.pulseFadeBase, fadeEnd: ps.pulseFadeEnd,
      pulses: (r.paintPulses ?? ps.paintPulses ?? []).map(pick),
      head: window.__knotFabric?.().head,
    };
  });
  writeFileSync(OUT, JSON.stringify(res, null, 1));
  console.log(`shift ${res.shift} dot ${res.dot} fadeEnd ${res.fadeEnd} rows ${res.pulses.length} head ${res.head}`);
} finally { await browser.close(); }
