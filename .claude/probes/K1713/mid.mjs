// K1713 s1 follow-up: does the border look's junction cut track the knot mid-settle with a pulse lit? Loads A_4
// border on a port, waits WAITMS past gf's first pass (the knot still settling), then freezes the physics and pins the
// paint clock in one evaluate and shoots at once (A: the cut as baked so far), waits 800 ms (a layout held still
// re-bakes) and shoots again (B: the cut baked for this exact state). A against B is what the cut's lag shows.
// Usage: node mid.mjs <port> <tag>   (env WAITMS, default 6000). Writes out/mid_<tag>_{A,B}.png and prints the state.
import puppeteer from "puppeteer-core";
import { join, dirname } from "node:path";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const [port, tag] = process.argv.slice(2);
const WAITMS = +(process.env.WAITMS ?? 6000);
const out = join(dirname(fileURLToPath(import.meta.url)), "out");
mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false,
  userDataDir: join(process.env.TEMP, "k1713-prof-q"),
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1660,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  const page = await browser.newPage();
  let lost = 0;
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {} });
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 2 });
  await page.goto(`http://localhost:${port}/?4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&tlk=border&rp=gf&phw=0&snd=none&prp=off`, { waitUntil: "load", timeout: 300000 });
  page.on("console", (m) => { if (/context lost/i.test(m.text())) lost++; });
  const t0 = Date.now();
  while (Date.now() - t0 < 240000) { if ((await page.evaluate(() => globalThis.__knotGf?.stats?.passes ?? 0)) > 0) break; await sleep(100); }
  await sleep(WAITMS);
  const st = () => page.evaluate(() => {
    const s = globalThis.__knotGf?.stats ?? {};
    return { builds: (s.tablesMs ?? []).length, fx: s.fxMs?.length ?? -1, jn: s.jnMs?.length ?? -1, pulses: globalThis.__knotRenderer?.()?.paintState?.paintPulses?.length ?? -1, asleep: !!window.__knotPerf?.()?.asleep, stamp: document.body.innerText.match(/P\d[^\n]*/)?.[0]?.slice(0, 40) };
  });
  const s0 = await page.evaluate(async () => {
    await window.__knotPhysFreeze(true);
    window.__knotPinClocks?.(100);
    return 1;
  });
  const sA = await st();
  await page.screenshot({ path: join(out, `mid_${tag}_A.png`) });
  await sleep(800);
  const sB = await st();
  await page.screenshot({ path: join(out, `mid_${tag}_B.png`) });
  console.log(JSON.stringify({ tag, WAITMS, s0, A: sA, B: sB, lost }));
} finally { await browser.close(); }
