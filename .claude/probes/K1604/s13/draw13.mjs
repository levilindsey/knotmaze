// K1604 s13: draw12.mjs plus the draw-time GL state. Loads <url> on the kept profile <prof> for SEC s (40). In the
// page's main context it tags every linked gf program (a fragment with `#define MAXP`; T = has `#define TIER`, its
// length), times every draw of one with a gl.getError() sync after it ("D" before, "F" after with the ms), and on
// the FIRST draw of each tagged program logs "S": each active sampler uniform (name, GLSL type, unit) with the
// texture bound on that unit (its internal format, size, min/mag filter), the draw framebuffer's colour attachments
// (formats) and draw buffers, depth/stencil/blend/cull/scissor state, the stencil func, and the enabled vertex
// attribs (size, type, integer, normalized, divisor). Only the page's main context. Env MAXD (400) caps D/F lines.
// The log streams over the console, so a draw that never finishes shows as a D with no F. Run under the perf lock.
//   node draw13.mjs <prof> <out.json> <url>
import puppeteer from "puppeteer-core";
import { writeFileSync, createWriteStream } from "node:fs";
const [, , prof, outFile, url] = process.argv;
const SEC = +(process.env.SEC ?? 40);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof,
  defaultViewport: { width: 1600, height: 900, deviceScaleFactor: 2 }, protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding",
    ...(process.env.LOGF ? ["--enable-logging=stderr", "--v=0"] : [])],
});
const log = []; const t0 = Date.now();
if (process.env.LOGF) { const ws = createWriteStream(process.env.LOGF); browser.process()?.stderr?.on("data", (d) => ws.write(d)); }
try {
  const page = await browser.newPage();
  page.on("console", (m) => { const t = m.text(); if (t.startsWith("[d13]")) log.push(`${((Date.now() - t0) / 1000).toFixed(2)} ${t.slice(6)}`); });
  page.on("pageerror", (e) => log.push(`pageerror ${String(e).slice(0, 200)}`));
  await page.evaluateOnNewDocument((MAXD) => {
    const P = WebGL2RenderingContext.prototype; const src = new WeakMap(); const frag = new WeakMap(); const tag = new WeakMap();
    const texInfo = new WeakMap(); const seen = new Set(); const fbId = new WeakMap(); let nfb = 0;
    const h32 = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); };
    let cur = null; let n = 0; let id = 0;
    const o = { ss: P.shaderSource, at: P.attachShader, lp: P.linkProgram, up: P.useProgram, da: P.drawArrays, de: P.drawElements, cs: P.createShader,
      ti: P.texImage2D, ts: P.texStorage2D, cf: P.createFramebuffer };
    P.createFramebuffer = function () { const f = o.cf.call(this); if (f) fbId.set(f, nfb++); return f; };
    P.createShader = function (ty) { const s = o.cs.call(this, ty); if (s) src.set(s, { ty, s: "" }); return s; };
    P.shaderSource = function (s, t) { const r = src.get(s); if (r) r.s = t; return o.ss.call(this, s, t); };
    P.attachShader = function (p, s) { const r = src.get(s); if (r && r.ty === this.FRAGMENT_SHADER) frag.set(p, r.s); return o.at.call(this, p, s); };
    const curTex = (gl, target) => gl.getParameter(target === gl.TEXTURE_2D ? gl.TEXTURE_BINDING_2D : target === gl.TEXTURE_2D_ARRAY ? gl.TEXTURE_BINDING_2D_ARRAY : gl.TEXTURE_BINDING_3D);
    P.texImage2D = function (target, level, ifmt, ...a) { if (level === 0 && typeof a[0] === "number" && a.length >= 5) { const t = curTex(this, target); if (t) texInfo.set(t, `${ifmt.toString(16)} ${a[0]}x${a[1]}`); } return o.ti.call(this, target, level, ifmt, ...a); };
    P.texStorage2D = function (target, lv, ifmt, w, h) { const t = curTex(this, target); if (t) texInfo.set(t, `${ifmt.toString(16)} ${w}x${h} st`); return o.ts.call(this, target, lv, ifmt, w, h); };
    P.linkProgram = function (p) {
      const f = frag.get(p) ?? ""; const res = o.lp.call(this, p);
      if (f.length > 20000 && /#define MAXP\b/.test(f)) { const k = `p${id++}${/#define TIER\b/.test(f) ? "T" : "F"}${f.length}`; tag.set(p, k); console.log(`[d13] L ${k} h ${h32(f)}`); }
      return res;
    };
    P.useProgram = function (p) { cur = p; return o.up.call(this, p); };
    const state = (gl, p) => {
      const out = [];
      const nu = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); const at = gl.getParameter(gl.ACTIVE_TEXTURE);
      for (let i = 0; i < nu; i++) {
        const u = gl.getActiveUniform(p, i); const ty = u.type;
        const isS = [gl.SAMPLER_2D, gl.INT_SAMPLER_2D, gl.UNSIGNED_INT_SAMPLER_2D, gl.SAMPLER_2D_ARRAY, gl.SAMPLER_3D, gl.INT_SAMPLER_2D_ARRAY, gl.UNSIGNED_INT_SAMPLER_2D_ARRAY, gl.SAMPLER_CUBE, gl.SAMPLER_2D_SHADOW].includes(ty);
        if (!isS) continue;
        const unit = gl.getUniform(p, gl.getUniformLocation(p, u.name));
        gl.activeTexture(gl.TEXTURE0 + unit); const t = gl.getParameter(gl.TEXTURE_BINDING_2D);
        const smp = gl.getParameter(gl.SAMPLER_BINDING);
        const filt = t ? `${gl.getTexParameter(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER).toString(16)}/${gl.getTexParameter(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER).toString(16)}` : "-";
        out.push(`${u.name}:${ty.toString(16)}@${unit}=${t ? texInfo.get(t) ?? "?" : "none"} ${filt}${smp ? " smp" : ""}`);
      }
      gl.activeTexture(at);
      const fb = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING); const cols = [];
      if (fb) for (let i = 0; i < 4; i++) {
        const ty = gl.getFramebufferAttachmentParameter(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE);
        if (ty === gl.NONE) continue;
        const ct = gl.getFramebufferAttachmentParameter(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.FRAMEBUFFER_ATTACHMENT_COMPONENT_TYPE);
        cols.push(`c${i}:${ty === gl.TEXTURE ? "tex" : "rb"}/${ct.toString(16)}/db${gl.getParameter(gl.DRAW_BUFFER0 + i).toString(16)}`);
      }
      let ds = "-"; if (fb) { const t = gl.getFramebufferAttachmentParameter(gl.DRAW_FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE); ds = t === gl.NONE ? "none" : t === gl.TEXTURE ? "tex" : "rb"; }
      const en = ["DEPTH_TEST", "STENCIL_TEST", "BLEND", "CULL_FACE", "SCISSOR_TEST", "RASTERIZER_DISCARD", "SAMPLE_ALPHA_TO_COVERAGE"].filter((k) => gl.isEnabled(gl[k])).join("+");
      const st = `sf ${gl.getParameter(gl.STENCIL_FUNC).toString(16)} ref ${gl.getParameter(gl.STENCIL_REF)} m ${gl.getParameter(gl.STENCIL_VALUE_MASK)} wm ${gl.getParameter(gl.STENCIL_WRITEMASK)} op ${gl.getParameter(gl.STENCIL_FAIL).toString(16)}/${gl.getParameter(gl.STENCIL_PASS_DEPTH_FAIL).toString(16)}/${gl.getParameter(gl.STENCIL_PASS_DEPTH_PASS).toString(16)} dm ${gl.getParameter(gl.DEPTH_WRITEMASK)} df ${gl.getParameter(gl.DEPTH_FUNC).toString(16)}`;
      const va = []; const na = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES);
      for (let i = 0; i < na; i++) {
        const a = gl.getActiveAttrib(p, i); const loc = gl.getAttribLocation(p, a.name);
        const on = gl.getVertexAttrib(loc, gl.VERTEX_ATTRIB_ARRAY_ENABLED);
        va.push(`${a.name}:${a.type.toString(16)}@${loc} ${on ? `arr ${gl.getVertexAttrib(loc, gl.VERTEX_ATTRIB_ARRAY_SIZE)}x${gl.getVertexAttrib(loc, gl.VERTEX_ATTRIB_ARRAY_TYPE).toString(16)}${gl.getVertexAttrib(loc, gl.VERTEX_ATTRIB_ARRAY_INTEGER) ? " int" : ""}${gl.getVertexAttrib(loc, gl.VERTEX_ATTRIB_ARRAY_NORMALIZED) ? " norm" : ""} div ${gl.getVertexAttrib(loc, gl.VERTEX_ATTRIB_ARRAY_DIVISOR)}` : "off"}`);
      }
      const vp = gl.getParameter(gl.VIEWPORT).join(",");
      return `fb ${fb ? "obj" : "default"} [${cols.join(" ")}] ds ${ds} | en ${en || "none"} | ${st} | vp ${vp} | attrs ${va.join("; ")} | samplers ${out.join("; ")}`;
    };
    const wrap = (fn, nm) => function (...a) {
      const k = cur && tag.get(cur); if (!k) return fn.apply(this, a);
      if (!seen.has(k)) { seen.add(k); try { console.log(`[d13] S ${k} ${nm}(${a.slice(0, 4).join(",")}) ${state(this, cur)}`); } catch (e) { console.log(`[d13] S ${k} err ${e}`); } }
      const i = n++; const s = performance.now(); if (i < MAXD) { const fb = this.getParameter(this.DRAW_FRAMEBUFFER_BINDING); console.log(`[d13] D ${i} ${k} m${a[0]} n${a[2]} fb${fb ? fbId.get(fb) : "-"}`); }
      const r = fn.apply(this, a); this.getError(); const ms = performance.now() - s;
      if (i < MAXD || ms > 200) console.log(`[d13] F ${i} ${k} ${ms.toFixed(1)}ms`);
      return r;
    };
    P.drawArrays = wrap(o.da, "da"); P.drawElements = wrap(o.de, "de");
  }, +(process.env.MAXD ?? 400));
  page.goto(url, { waitUntil: "load", timeout: 300000 }).catch((e) => log.push(`goto ${String(e).slice(0, 120)}`));
  await sleep(SEC * 1000);
  try { const g = await Promise.race([page.evaluate(() => { const s = window.__knotGf?.stats; const l = window.__knotLoop?.(); return JSON.stringify({ passes: s?.passes, frames: l?.frames, compile: s?.compile ?? s?.programs ?? null }).slice(0, 600); }), sleep(5000).then(() => "eval timeout")]); log.push(`end ${g}`); } catch (e) { log.push(`end err ${String(e).slice(0, 100)}`); }
} finally {
  writeFileSync(outFile, JSON.stringify({ log }, null, 1));
  const L = log.filter((x) => / L /.test(x)); const D = log.filter((x) => / F /.test(x));
  console.log(L.slice(0, 16).join("\n")); console.log(log.filter((x) => / S /.test(x)).map((x) => x.slice(0, 260)).join("\n"));
  const slow = D.filter((x) => +(/ ([\d.]+)ms$/.exec(x)?.[1] ?? 0) > 50);
  console.log(`F lines ${D.length}; first 6:`); console.log(D.slice(0, 6).join("\n")); console.log(`slow (>50ms): ${slow.length}`); console.log(slow.slice(0, 8).join("\n"));
  console.log(log.filter((x) => x.startsWith("end") || / end /.test(x) || /pageerror/.test(x)).slice(0, 4).join("\n"));
  await Promise.race([browser.close(), sleep(15000)]); try { browser.process()?.kill("SIGKILL"); } catch {}
}
