// K1456 S21 check: modes entered right after gf's first picture on a cold profile. One fresh-profile load per case of
// A_4 (`&snd=none`); at the first pass (passes > 0) the case's action runs at once through the panel's own <select>
// (explore: Exploration -> threads; fire: Game mode -> burn; minotaur: Game mode -> minotaur) or __knotPluck (pluck);
// then for 8 s every 250 ms: gf's passes, fallback, the failure card (#gf-hold-note), the loader, context losses,
// page errors, gf's pending compiles; shots at +0.5, +2, +8 s with the share of non-background pixels in the canvas.
// A case FAILS on a fallback, the card, a loss, a page error, or a shot whose thread share drops under 25% of the
// pre-action shot's. Exit = failed cases.
//   node modes21.mjs <base url ending in /> <outDir> [cases=explore,fire,minotaur,pluck] [extraQuery]
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
const [, , base, outDir, casesS = "explore,fire,minotaur,pluck", xq = ""] = process.argv;
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SEL = { explore: ["threads", "fog"], fire: ["burn", "classic"], minotaur: ["minotaur", "classic"] };
const VAL = { explore: "threads", fire: "burn", minotaur: "minotaur" };
let failed = 0;
for (const name of casesS.split(",")) {
  const prof = join(process.env.TEMP, `k1456s21-prof-modes-${name}-${Date.now()}`);
  const b = await puppeteer.launch({
    executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 600000,
    args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1460,1000",
      "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding",
      ...(process.env.XARGS ? process.env.XARGS.split(" ") : [])],
  });
  const r = { name, errors: [], samples: [], shots: [] };
  try {
    const p = await b.newPage();
    p.on("pageerror", (e) => r.errors.push(String(e).slice(0, 200)));
    await p.setViewport({ width: 1400, height: 900, deviceScaleFactor: 1 });
    await p.evaluateOnNewDocument(() => { globalThis.__lost = 0; addEventListener("webglcontextlost", (e) => { if (e.target?.isConnected) globalThis.__lost++; }, true); });
    await p.goto(`${base}?4.FGH1HtvQeDjm6e4BII&snd=none${xq}`, { waitUntil: "domcontentloaded" });
    const t0 = Date.now();
    for (;;) { const n = await p.evaluate(() => globalThis.__knotGf?.stats?.passes ?? 0); if (n > 0) break; if (Date.now() - t0 > 150000) { r.errors.push("no first pass in 150 s"); break; } await sleep(100); }
    r.firstPassS = (Date.now() - t0) / 1000;
    const share = async (tag) => {
      const png = await p.screenshot({ type: "png" });
      writeFileSync(join(outDir, `${name}_${tag}.png`), png);
      // share of pixels that differ from the corner pixel (the backdrop) by more than 24 levels
      const v = await p.evaluate(async (b64) => {
        const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
        const c = new OffscreenCanvas(img.width, img.height); const x = c.getContext("2d"); x.drawImage(img, 0, 0);
        const d = x.getImageData(0, 0, img.width, img.height).data; const bg = [d[0], d[1], d[2]]; let n = 0;
        for (let i = 0; i < d.length; i += 16) if (Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) > 24) n++;
        return n / (d.length / 16);
      }, png.toString("base64"));
      r.shots.push({ tag, share: +v.toFixed(4) });
      return v;
    };
    const pre = await share("pre");
    // the action, at once
    if (name === "pluck") {
      r.action = await p.evaluate(() => { try { const f = globalThis.__knotPluck; if (!f) return "no __knotPluck"; f({}); return "plucked"; } catch (e) { return "err " + e; } });
    } else {
      r.action = await p.evaluate((opts, val) => {
        const sel = [...document.querySelectorAll("select")].find((s) => { const t = [...s.options].map((o) => o.text.toLowerCase()); return opts.every((o) => t.some((x) => x.includes(o))); });
        if (!sel) return "no select";
        const i = [...sel.options].findIndex((o) => o.text.toLowerCase().includes(val));
        sel.selectedIndex = i; sel.dispatchEvent(new Event("change", { bubbles: true }));
        return `set ${sel.options[i].text}`;
      }, SEL[name], VAL[name]);
    }
    const ta = Date.now();
    const shotsAt = [500, 2000, 8000];
    while (Date.now() - ta < 8000) {
      const s = await p.evaluate(() => { const G = globalThis.__knotGf; const card = document.getElementById("gf-hold-note"); const l = document.getElementById("knot-loading");
        return { passes: G?.stats?.passes ?? 0, fb: G?.stats?.fallback ?? "", card: !!card && card.offsetParent !== null, loader: l ? l.style.opacity : "", lost: globalThis.__lost, pending: G?.compileLog?.pending ?? null, ready: G?.compileLog?.ready ?? null }; });
      r.samples.push({ t: Date.now() - ta, ...s });
      if (shotsAt.length && Date.now() - ta >= shotsAt[0]) { const v = await share(`+${shotsAt.shift()}`); if (v < 0.25 * pre) r.errors.push(`shot share ${v.toFixed(4)} < 25% of pre ${pre.toFixed(4)}`); }
      await sleep(250);
    }
    while (shotsAt.length) { const v = await share(`+${shotsAt.shift()}`); if (v < 0.25 * pre) r.errors.push(`shot share ${v.toFixed(4)} < 25% of pre ${pre.toFixed(4)}`); }
  } catch (e) { r.errors.push(String(e).slice(0, 200)); }
  await b.close();
  try { rmSync(prof, { recursive: true, force: true }); } catch { /* busy */ }
  const last = r.samples[r.samples.length - 1] ?? {};
  const bad = r.errors.length || r.samples.some((s) => s.fb || s.card || s.lost);
  if (bad) failed++;
  writeFileSync(join(outDir, `${name}.json`), JSON.stringify(r, null, 1));
  console.log(`${bad ? "FAIL" : "PASS"} ${name}: first pass ${r.firstPassS?.toFixed(1)} s, ${r.action}; passes ${r.samples[0]?.passes}->${last.passes}, ready ${r.samples[0]?.ready}->${last.ready} pending ${last.pending}` +
    ` fb '${last.fb ?? ""}' card ${r.samples.some((s) => s.card)} loader ${last.loader} lost ${last.lost} | shares ${r.shots.map((s) => `${s.tag}:${s.share}`).join(" ")}${r.errors.length ? " | " + r.errors.slice(0, 2).join(" | ") : ""}`);
}
process.exit(failed);
