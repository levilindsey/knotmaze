// K1633 28B: deterministic mid-drag capture (v2). Load like cap40pin: continuous loop,
// 20 live frames, freeze-parity alignment (../freeze_parity.mjs), freeze + StepUntil(20)
// onto the pinned rest state; then __knotPS().grab/dragTo with StepUntil(21/22/23) inside
// single evaluates; shoots after waitViewStill (bit-still camera). Master vs itself first.
// Run: node dragcap28c.mjs <profile> <outDir> <base>
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { waitViewStill } from "../view_still.mjs";
import { alignFreezeParity } from "../freeze_parity.mjs";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const [prof, outDir, base] = process.argv.slice(2);
const EXE = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const LINK = "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&bgs=0&fw=0&phw=0&snd=none&prp=off&rp=gf"; // cap16's A_4 query, verbatim (table + &bgs=0&fw=0 + cap40pin's suffix)
const want = "c4e98293";
mkdirSync(outDir, { recursive: true });
const T0 = Date.now(); const T = () => ((Date.now() - T0) / 1000).toFixed(0) + "s";
const browser = await puppeteer.launch({
    headless: false, executablePath: EXE, userDataDir: prof, protocolTimeout: 900000,
    args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1660,1060", "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
async function loadPinned() {
    for (let a = 1; a <= 6; a++) {
        const page = await browser.newPage();
        page.on("pageerror", (e) => console.log("pageerror", e.message.slice(0, 200)));
        await page.evaluateOnNewDocument(() => { window.__knotLoopMode = "continuous"; window.__lost = 0; try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {} });
        await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1.5 });
        await page.goto(`${base}/?${LINK}`, { waitUntil: "load", timeout: 900000 });
        await page.bringToFront();
        await page.waitForFunction(() => (globalThis.__knotGf?.stats?.switchedMs ?? -1) > 0 && (globalThis.__knotGf?.stats?.composites ?? 0) > 0, { timeout: 900000, polling: 300 });
        const f0 = await page.evaluate(() => window.__knotLoop().frames);
        await page.waitForFunction((f) => window.__knotLoop().frames > f + 20, { timeout: 900000, polling: 300 }, f0);
        await alignFreezeParity(page, 20);
        const h = await page.evaluate(async (t) => {
            await window.__knotPhysFreeze(true);
            await window.__knotStepUntil(t);
            const r = window.__knotRenderer();
            r.advanceClocks = () => {}; r.paintClock = 100; r.pulseBorn = 0;
            window.__knotLoop?.({ continuous: true });
            const d = await window.__knotPhysDump();
            return String((d?.hashes ?? d)?.all ?? JSON.stringify(d?.hashes ?? d).slice(0, 60));
        }, 20);
        console.log(T(), `attempt ${a}: rest hash ${h}`);
        (loadPinned.attempts ??= []).push(h);
        if (h === want) { console.log(T(), "rest pinned"); return page; }
        await page.close().catch(() => {});
    }
    writeFileSync(join(outDir, "dragcap.json"), JSON.stringify({ error: "rest never pinned", want, attempts: loadPinned.attempts ?? [] }, null, 1));
    throw new Error(`rest never pinned to ${want}`);
}
async function shot(page, name) {
    const st = await waitViewStill(page);
    if (!st) console.log(T(), "view not still for", name);
    // two fresh composites at the stopped state
    const c0 = await page.evaluate(() => { globalThis.__knotGfOpts = { ...(globalThis.__knotGfOpts ?? {}), redraw: true }; globalThis.__knotGf.redraw(); return globalThis.__knotGf.stats.composites; });
    await page.waitForFunction((c) => (globalThis.__knotGf?.stats?.composites ?? 0) > c + 2, { timeout: 900000, polling: 200 }, c0);
    await sleep(500);
    await page.screenshot({ path: join(outDir, name), captureBeyondViewport: false });
    const info = await page.evaluate(async () => {
        const d = await window.__knotPhysDump(); const hh = d?.hashes ?? d;
        const w = window.__knotRenderer().root.worldTransform;
        return { hash: String(hh?.all ?? JSON.stringify(hh).slice(0, 60)), view: [w.a, w.tx, w.ty].map((x) => x.toPrecision(17)).join(",") };
    });
    console.log(T(), name, "shot", JSON.stringify(info));
    return info;
}
async function dragStep(page, name, dxCtrl, t) {
    const r = await page.evaluate(async (ddx, tt) => {
        const ps = window.__knotPS();
        const gi = ps.grabbed;
        ps.dragTo(ps.positions[2 * gi] + ddx, ps.positions[2 * gi + 1]);
        await window.__knotStepUntil(tt);
        const d = await window.__knotPhysDump(); const hh = d?.hashes ?? d;
        return { hash: String(hh?.all ?? JSON.stringify(hh).slice(0, 60)), grabbed: gi, px: ps.positions[2 * gi], py: ps.positions[2 * gi + 1] };
    }, dxCtrl, t);
    const info = await shot(page, name);
    return { ...r, view: info.view };
}
try {
    const page = await loadPinned();
    const g = await page.evaluate((K) => {
        const ps = window.__knotPS();
        const x = ps.positions[2 * K], y = ps.positions[2 * K + 1];
        const gi = ps.grab(x, y, 0.7);
        return { gi, grabbed: ps.grabbed, x, y, n: ps.particleCount };
    }, 137);
    console.log(T(), "grab", JSON.stringify(g));
    if (g.grabbed !== 137) throw new Error(`grabbed ${g.grabbed}, want 137`);
    const out = { rest: want, grab: g };
    out.drag1 = await dragStep(page, "drag1.png", 2.5, 21);
    out.drag2 = await dragStep(page, "drag2.png", 2.5, 22);
    out.drag3 = await dragStep(page, "drag3.png", -1.2, 23);
    const rel = await page.evaluate(() => { const ps = window.__knotPS(); ps.release(); return true; });
    out.released = rel;
    out.settle = await page.evaluate(async () => {
        await window.__knotStepUntil(40);
        const d = await window.__knotPhysDump(); const hh = d?.hashes ?? d;
        return String(hh?.all ?? JSON.stringify(hh).slice(0, 60));
    });
    const si = await shot(page, "settle.png");
    out.settleView = si.view;
    writeFileSync(join(outDir, "dragcap.json"), JSON.stringify(out, null, 1));
    console.log(T(), "DRAGCAP DONE", JSON.stringify(out));
} catch (e) { console.error("dragcap failed:", e.message); process.exitCode = 2; }
await browser.close();
