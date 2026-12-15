// K1805 s11a (gpucheck11.mjs): which Chrome switch takes WebGPU away (task 5). Per candidate, one headed off-screen
// Chrome (cold11's args plus the candidate, a temp profile removed after) on an empty page it serves itself on
// localhost:5996 (a secure context: about:blank has no navigator.gpu even with no switch): navigator.gpu, an
// adapter, its info, and the switches puppeteer really passed (it merges --disable-features into one).
//   node gpucheck11.mjs <out.json> ["<switch> <switch>" ...]   (default: the candidates below)
import puppeteer from "puppeteer-core";
import { writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "node:http";

const srv = createServer((q, r) => { r.writeHead(200, { "content-type": "text/html" }); r.end("<!doctype html><title>g</title>"); });
await new Promise((ok) => srv.listen(5996, "127.0.0.1", ok));
const [, , outPath, ...given] = process.argv;
const cands = given.length ? given : ["", "--disable-features=WebGPU", "--disable-blink-features=WebGPU",
  "--disable-features=WebGPUService", "--disable-webgpu", "--use-webgpu-adapter=swiftshader", "--disable-gpu"];
const res = [];
for (const c of cands) {
  const extra = c.split(" ").filter(Boolean);
  const prof = join(tmpdir(), `k1805s11a-prof-gpucheck-${Date.now()}`);
  const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false,
    userDataDir: prof, args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50",
      "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", ...extra] });
  const r = { flags: c, spawn: (browser.process()?.spawnargs ?? []).filter((a) => /features|webgpu|gpu/i.test(a)) };
  try {
    const page = await browser.newPage();
    await page.goto("http://localhost:5996/");
    Object.assign(r, await page.evaluate(async () => {
      const o = { secure: isSecureContext, gpu: !!navigator.gpu, adapter: null, info: null, webgl2: !!document.createElement("canvas").getContext("webgl2") };
      if (navigator.gpu) {
        try {
          const a = await navigator.gpu.requestAdapter();
          o.adapter = !!a;
          if (a) o.info = { vendor: a.info?.vendor, arch: a.info?.architecture, fallback: a.info?.isFallbackAdapter ?? a.isFallbackAdapter ?? null };
        } catch (e) { o.adapter = "threw " + String(e).slice(0, 100); }
      }
      return o;
    }));
  } catch (e) { r.error = String(e).slice(0, 200); }
  await browser.close();
  try { rmSync(prof, { recursive: true, force: true }); } catch {}
  res.push(r);
  console.log(JSON.stringify(r));
}
writeFileSync(outPath, JSON.stringify(res, null, 1));
srv.close();
