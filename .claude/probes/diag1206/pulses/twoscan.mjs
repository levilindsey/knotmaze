// diag1206 E (K1201): find a play state with a TWO-ENDED pulse arm (lit from both ends) whose ridge sits within
// 0.5 world of a joint. Walks forward moves (no backtrack; the choice index varies by a seeded hash) and reads
// __knotPulses() after each. Prints the move sequence for strips.mjs `seq:` mode.
//   node twoscan.mjs [query] [tries=6] [moves=30]
import puppeteer from "puppeteer-core";
import { join } from "node:path";
const [, , QUERY = "k111&am=instant&fw=0&snd=none&pr=8", TRIES = "6", MOVES = "30"] = process.argv;
const HOST = process.env.PD_HOST || "http://127.0.0.1:5920";
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false,
  userDataDir: process.env.PD_PROFILE || join(process.env.TEMP, "diagpulses-prof-today"),
  args: ["--use-angle=d3d11", "--no-first-run", "--window-position=2200,50", "--window-size=1200,800",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
try {
  const page = await browser.newPage();
  await page.evaluateOnNewDocument(() => { window.__knotLoopMode = "continuous"; });
  for (let tr = 0; tr < +TRIES; tr++) {
    await page.goto(`${HOST}/?${QUERY}`, { waitUntil: "load", timeout: 120000 });
    await page.waitForFunction(() => window.__knotFabric && window.__knotFabric() && window.__knotPulses, { timeout: 120000 });
    await new Promise((r) => setTimeout(r, 1500));
    const r = await page.evaluate(async (tr, nm) => {
      const fr = () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
      const k = window.__knotFabric();
      const seq = []; let last = -1; const found = [];
      for (let i = 0; i < nm; i++) {
        const ch = window.__knotFabric().choices.filter((c) => !c.farDeadEnd && c.edge !== last).sort((a, b) => a.cost - b.cost);
        if (!ch.length) break;
        const pick = ch[((i * 7 + tr * 3 + (i * i) % 5) % ch.length)];
        last = pick.edge; seq.push(pick.edge);
        window.__knotTurnMove(pick.edge);
        for (let w = 0; w < 40 && window.__knotFabric().animating; w++) await fr();
        await fr();
        for (const it of window.__knotPulses()) {
          if (!it.two) continue;
          const L = typeof it.span === "number" ? it.span : NaN;
          const x = (it.dB + L - it.dist0) / 2;
          const m = Math.min(x, L - x);
          found.push({ at: seq.length, edge: it.edge, near: it.near, far: it.far, L: +L.toFixed(2), d0: +it.dist0.toFixed(2), dB: +it.dB.toFixed(2), x: +x.toFixed(2), m: +m.toFixed(2), span: JSON.stringify(it.span).slice(0, 80), inw: it.inward, inwB: it.inwardB });
        }
        if (found.some((f) => f.at === seq.length && f.m < 0.3)) break;
      }
      return { seq, found: found.slice(-6), head: window.__knotFabric().head };
    }, tr, +MOVES);
    console.log(`try ${tr}: seq ${r.seq.join(",")} head ${r.head}`);
    for (const f of r.found) console.log("   " + JSON.stringify(f));
    if (r.found.some((f) => f.at === r.seq.length && f.m < 0.3)) break;
  }
} finally { await browser.close(); }
