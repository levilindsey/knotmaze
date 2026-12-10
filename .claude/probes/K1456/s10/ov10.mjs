// K1456 S10 check 4: pass C's carrier target (cjT, RGBA32UI) read back on the GPU, every frame from gf's first pass
// for -secs, then once more after a forced redraw. Pass C clears cjT with clearBufferuiv(COLOR, 0, [0,0,0,0]) and pass
// A' clears its own target with [0,0,0,0xffffffff] right after, so at each A' clear the most recent [0,0,0,0] uint
// clear's framebuffer is cjT, complete for that group: read it there (viewport, scissor box if on). Per read: pixels
// with 1, 2, 3 filled records (w's 7-bit slots at 0, 7, 14) and with bit 31 (a fourth value lost).
//   node ov10.mjs <url> <profileDir> <out.json> [secs=20] [dsf=1]
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";
const [, , url, prof, out, secsArg = "20", dsfArg = "1"] = process.argv;
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const res = { url, dsf: +dsfArg, firstS: -1, frames: 0, reads: 0, maxOverflow: 0, overflowReads: 0, max3: 0, maxFilled: 0, final: null, lost: [], errors: [], glErr: 0, sample: [] };
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => res.errors.push(String(e).slice(0, 300)));
  await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: +dsfArg });
  await p.evaluateOnNewDocument(() => {
    const L = (globalThis.__lost = []);
    const g0 = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, o) {
      if (!this.__lh) { this.__lh = 1; this.addEventListener("webglcontextlost", () => L.push({ t: performance.now(), inDoc: this.isConnected })); }
      return g0.call(this, t, o);
    };
    const S = (globalThis.__cj = { arm: false, fb: null, rect: null, buf: null, reads: [], err: 0 });
    const P = WebGL2RenderingContext.prototype;
    const c0 = P.clearBufferuiv;
    P.clearBufferuiv = function (buffer, drawbuffer, v, off) {
      if (buffer === this.COLOR && drawbuffer === 0 && v && v.length >= 4) {
        if (v[0] === 0 && v[1] === 0 && v[2] === 0 && v[3] === 0) {
          const vp = this.getParameter(this.VIEWPORT);
          let r = [vp[0], vp[1], vp[2], vp[3]];
          if (this.isEnabled(this.SCISSOR_TEST)) {
            const s = this.getParameter(this.SCISSOR_BOX);
            const x0 = Math.max(r[0], s[0]); const y0 = Math.max(r[1], s[1]);
            const x1 = Math.min(r[0] + r[2], s[0] + s[2]); const y1 = Math.min(r[1] + r[3], s[1] + s[3]);
            r = [x0, y0, Math.max(0, x1 - x0), Math.max(0, y1 - y0)];
          }
          S.fb = this.getParameter(this.DRAW_FRAMEBUFFER_BINDING); S.rect = r;
        } else if (v[3] === 0xffffffff && S.arm && S.fb) {
          const rb = this.getParameter(this.READ_FRAMEBUFFER_BINDING);
          const pb = this.getParameter(this.PIXEL_PACK_BUFFER_BINDING);
          if (pb) this.bindBuffer(this.PIXEL_PACK_BUFFER, null);
          this.bindFramebuffer(this.READ_FRAMEBUFFER, S.fb);
          const [x, y, w, h] = S.rect;
          const n = w * h * 4;
          if (!S.buf || S.buf.length < n) S.buf = new Uint32Array(n);
          const B = S.buf;
          this.readPixels(x, y, w, h, this.RGBA_INTEGER, this.UNSIGNED_INT, B, 0);
          const e = this.getError(); if (e) S.err++;
          this.bindFramebuffer(this.READ_FRAMEBUFFER, rb);
          if (pb) this.bindBuffer(this.PIXEL_PACK_BUFFER, pb);
          const cnt = [0, 0, 0, 0]; let ov = 0; const ovAt = [];
          for (let i = 0; i < w * h; i++) {
            const W = B[4 * i + 3];
            if (W === 0) continue;
            const k = ((W & 127) ? 1 : 0) + (((W >>> 7) & 127) ? 1 : 0) + (((W >>> 14) & 127) ? 1 : 0);
            cnt[k]++;
            if (W >>> 31) { ov++; if (ovAt.length < 12) ovAt.push([x + (i % w), y + Math.floor(i / w)]); }
          }
          S.reads.push({ t: performance.now(), rect: S.rect, cnt, ov, ovAt, err: e });
          if (S.reads.length > 4000) S.reads.splice(0, 2000);
        }
      }
      return off === undefined ? c0.call(this, buffer, drawbuffer, v) : c0.call(this, buffer, drawbuffer, v, off);
    };
  });
  const t0 = Date.now();
  await p.goto(url, { waitUntil: "domcontentloaded", timeout: 120000 });
  for (;;) {
    const s = await p.evaluate(() => globalThis.__knotGf?.stats?.passes ?? -1);
    if (s > 0) break;
    if (Date.now() - t0 > 600000) throw new Error("no gf pass in 600 s");
    await new Promise((r) => setTimeout(r, 100));
  }
  res.firstS = (Date.now() - t0) / 1000;
  await p.evaluate(() => { globalThis.__cj.arm = true; globalThis.__knotLoop?.({ continuous: true }); });
  const tEnd = Date.now() + +secsArg * 1000;
  const fold = (reads) => {
    for (const r of reads) {
      res.reads++;
      res.maxOverflow = Math.max(res.maxOverflow, r.ov); if (r.ov > 0) { res.overflowReads++; if (res.sample.length < 6) res.sample.push(r); }
      res.max3 = Math.max(res.max3, r.cnt[3]); res.maxFilled = Math.max(res.maxFilled, r.cnt[1] + r.cnt[2] + r.cnt[3]);
      if (r.err) res.glErr++;
    }
  };
  while (Date.now() < tEnd) {
    await new Promise((r) => setTimeout(r, 500));
    fold(await p.evaluate(() => globalThis.__cj.reads.splice(0)));
  }
  // a forced whole rebuild + redraw at rest, then the reads of that frame alone
  await p.evaluate(() => { globalThis.__cj.reads.length = 0; globalThis.__knotGf.rebuild(); globalThis.__knotGf.redraw(); });
  await new Promise((r) => setTimeout(r, 2500));
  const fin = await p.evaluate(() => ({ reads: globalThis.__cj.reads.splice(0), passes: globalThis.__knotGf.stats.passes, rect: globalThis.__knotGf.rect }));
  fold(fin.reads);
  res.final = { n: fin.reads.length, last: fin.reads.at(-1) ?? null, passes: fin.passes, rect: fin.rect };
  res.frames = await p.evaluate(() => globalThis.__knotGf.stats.passes);
  res.lost = await p.evaluate(() => globalThis.__lost);
} catch (e) { res.errors.push(String(e).slice(0, 300)); }
await b.close();
writeFileSync(out, JSON.stringify(res, null, 1));
const fl = res.final?.last;
console.log(`first ${res.firstS.toFixed(1)} s  reads ${res.reads}  overflow max ${res.maxOverflow} px (in ${res.overflowReads} reads)  3-rec max ${res.max3} px  filled max ${res.maxFilled} px  final cnt ${fl ? fl.cnt.join("/") : "-"} ov ${fl ? fl.ov : "-"} rect ${fl ? fl.rect.join(",") : "-"}  glErr ${res.glErr}  lost ${res.lost.length}  errors ${res.errors.length}`);
