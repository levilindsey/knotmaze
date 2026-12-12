// K1805 s5: every entry of s3's WGSL table (the gfw-*.json assets of a build) made into a shader module and a render
// pipeline on this machine's WebGPU device (Chrome, Dawn on D3D12), with every getCompilationInfo message and every
// validation error. An entry is one stage with entry point `main`: a fragment entry is paired with a generated vertex
// stub that declares its inputs (same locations, types and interpolation) and a target per output location, in the
// format its type needs; a vertex entry is given its vertex buffers and a one-target fragment stub. The pairing is
// the kit's, not the app's: this checks that each entry compiles and links on the device, not s2's binding of it.
//
//   node scripts/gf_same/pipes.mjs <buildDir> <outDir> <profileDir>
//
// Writes <outDir>/pipes.txt and pipes.json. Exit 1 when a module has an error or a pipeline is rejected.
import puppeteer from "puppeteer-core";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createServer } from "node:http";

const [buildDir, outDir, profileDir] = process.argv.slice(2);
if (!buildDir || !outDir || !profileDir) { console.error("usage: node pipes.mjs <buildDir> <outDir> <profileDir>"); process.exit(2); }
const dir = join(buildDir, "assets");
const files = readdirSync(dir).filter((f) => /^gfw-.*\.json$/.test(f)).sort();
if (!files.length) { console.error(`no gfw-*.json in ${dir} (a build before s3's table?)`); process.exit(2); }
const entries = files.map((f) => ({ file: f, ...JSON.parse(readFileSync(join(dir, f), "utf8")) }));
mkdirSync(outDir, { recursive: true });

// Splits a parameter or member list at top-level commas (types like array<f32, 4> keep theirs).
function splitTop(s) {
  const out = []; let d = 0, cur = "";
  for (const ch of s) { if (ch === "<" || ch === "(") d++; if (ch === ">" || ch === ")") d--; if (ch === "," && d === 0) { out.push(cur); cur = ""; } else cur += ch; }
  if (cur.trim()) out.push(cur);
  return out.map((p) => p.trim()).filter(Boolean);
}
// One IO item: its attributes (verbatim), location or builtin, and type.
function ioItem(p) {
  const m = /^((?:@\w+(?:\([^)]*\))?\s*)*)(\w+)\s*:\s*(.+)$/.exec(p.trim());
  if (!m) return null;
  const attrs = m[1].trim(), loc = /@location\((\d+)\)/.exec(attrs);
  return { attrs, name: m[2], type: m[3].trim(), loc: loc ? +loc[1] : -1, builtin: /@builtin/.test(attrs) };
}
function structItems(wgsl, name) {
  const m = new RegExp(`struct\\s+${name}\\s*\\{([^}]*)\\}`).exec(wgsl);
  return m ? splitTop(m[1]).map(ioItem).filter(Boolean) : null;
}
// The entry point's inputs (flattened through structs) and outputs.
function signature(wgsl, stage) {
  const h = new RegExp(`@${stage}\\s+fn\\s+main\\s*\\(`).exec(wgsl);
  if (!h) return null;
  // The parameter list holds parentheses of its own (@builtin(position)): scan to the matching one.
  let i = h.index + h[0].length, d = 1; const p0 = i;
  for (; i < wgsl.length && d > 0; i++) { if (wgsl[i] === "(") d++; else if (wgsl[i] === ")") d--; }
  const tail = /^\s*(?:->\s*([^{]+))?\{/.exec(wgsl.slice(i));
  if (!tail) return null;
  const m = [null, wgsl.slice(p0, i - 1), tail[1]];
  const ins = [];
  for (const p of splitTop(m[1])) { const it = ioItem(p); if (!it) continue; const s = !it.attrs && structItems(wgsl, it.type); if (s) ins.push(...s); else ins.push(it); }
  let outs = [];
  const r = (m[2] ?? "").trim();
  if (r) {
    const s = /^\w+$/.test(r) && structItems(wgsl, r);
    if (s) outs = s;
    else { const loc = /@location\((\d+)\)/.exec(r); outs = [{ attrs: r, loc: loc ? +loc[1] : -1, type: r.replace(/^(@\w+(?:\([^)]*\))?\s*)*/, ""), builtin: /@builtin/.test(r) }]; }
  }
  return { ins, outs };
}
const scalarOf = (t) => (/u32/.test(t) ? "u32" : /i32/.test(t) ? "i32" : /f16/.test(t) ? "f16" : "f32");
const widthOf = (t) => { const m = /vec(\d)/.exec(t); return m ? +m[1] : 1; };
const targetFormat = (t) => {
  const s = scalarOf(t), n = widthOf(t);
  if (s === "u32") return n === 4 ? "rgba32uint" : n === 2 ? "rg32uint" : "r32uint";
  if (s === "i32") return n === 4 ? "rgba32sint" : n === 2 ? "rg32sint" : "r32sint";
  return n === 4 ? "rgba8unorm" : n === 2 ? "rg32float" : "r32float";
};
const vertexFormat = (t) => { const s = scalarOf(t), n = widthOf(t); const b = s === "u32" ? "uint32" : s === "i32" ? "sint32" : "float32"; return n === 1 ? b : `${b}x${n}`; };

const plans = entries.map((e) => {
  const sig = signature(e.wgsl, e.stage);
  if (!sig) return { ...e, plan: null, note: `no @${e.stage} fn main found` };
  if (e.stage === "fragment") {
    const ins = sig.ins.filter((i) => i.loc >= 0);
    const vs = `struct KitVo {\n  @builtin(position) kitPos: vec4<f32>,\n${ins.map((i) => `  ${i.attrs} kit${i.loc}: ${i.type},`).join("\n")}\n}\n` +
      `@vertex fn main(@builtin(vertex_index) kitI: u32) -> KitVo { var o: KitVo; o.kitPos = vec4<f32>(f32(kitI & 1u), f32(kitI >> 1u), 0.0, 1.0); return o; }\n`;
    const targets = []; for (const o of sig.outs.filter((x) => x.loc >= 0)) targets[o.loc] = { format: targetFormat(o.type) };
    for (let k = 0; k < targets.length; k++) targets[k] ??= null;
    return { ...e, plan: { kind: "fragment", vs, targets, ins: ins.length, outs: targets.filter(Boolean).length } };
  }
  const ins = sig.ins.filter((i) => i.loc >= 0);
  const buffers = ins.map((i) => ({ arrayStride: 4 * widthOf(i.type), attributes: [{ shaderLocation: i.loc, offset: 0, format: vertexFormat(i.type) }] }));
  const fs = "@fragment fn main() -> @location(0) vec4<f32> { return vec4<f32>(0.0); }\n";
  return { ...e, plan: { kind: "vertex", fs, buffers, ins: ins.length, outs: sig.outs.length } };
});

const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir, protocolTimeout: 600000,
  args: ["--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=400,300",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
// WebGPU needs a secure context: a blank page from a localhost server of our own (an ephemeral port), not about:blank.
const server = createServer((q, s) => { s.writeHead(200, { "content-type": "text/html" }); s.end("<!doctype html><title>gf pipes</title>"); });
await new Promise((r) => server.listen(0, "127.0.0.1", r));
let res;
try {
  const page = (await browser.pages())[0] ?? (await browser.newPage());
  await page.goto(`http://localhost:${server.address().port}/`);
  res = await page.evaluate(async (plans) => {
    if (!navigator.gpu) return { error: "navigator.gpu missing" };
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) return { error: "no adapter" };
    const requiredLimits = {};
    for (const k in adapter.limits) if (typeof adapter.limits[k] === "number") requiredLimits[k] = adapter.limits[k];
    const device = await adapter.requestDevice({ requiredLimits });
    const info = adapter.info ? { vendor: adapter.info.vendor, architecture: adapter.info.architecture, description: adapter.info.description, backend: adapter.info.backend } : {};
    const msgs = async (m) => (await m.getCompilationInfo()).messages.map((x) => ({ type: x.type, line: x.lineNum, col: x.linePos, text: x.message }));
    const out = [];
    for (const p of plans) {
      const r = { file: p.file, stage: p.stage, note: p.note ?? "", module: [], stub: [], scope: [], pipeline: "", ms: 0 };
      if (!p.plan) { r.pipeline = "skipped"; out.push(r); continue; }
      const t0 = performance.now();
      device.pushErrorScope("validation");
      const mod = device.createShaderModule({ code: p.wgsl, label: p.file });
      const stub = device.createShaderModule({ code: p.plan.kind === "fragment" ? p.plan.vs : p.plan.fs, label: "kit stub" });
      r.module = await msgs(mod); r.stub = await msgs(stub);
      const e1 = await device.popErrorScope(); if (e1) r.scope.push(e1.message);
      const desc = p.plan.kind === "fragment"
        ? { layout: "auto", vertex: { module: stub, entryPoint: "main" }, fragment: { module: mod, entryPoint: "main", targets: p.plan.targets }, primitive: { topology: "triangle-list" } }
        : { layout: "auto", vertex: { module: mod, entryPoint: "main", buffers: p.plan.buffers }, fragment: { module: stub, entryPoint: "main", targets: [{ format: "rgba8unorm" }] }, primitive: { topology: "triangle-list" } };
      try { await device.createRenderPipelineAsync(desc); r.pipeline = "ok"; } catch (e) { r.pipeline = `rejected: ${e.message}`; }
      r.ms = Math.round(performance.now() - t0);
      r.ins = p.plan.ins; r.outs = p.plan.outs; r.targets = p.plan.targets?.map((x) => x?.format ?? "-").join(",");
      out.push(r);
    }
    device.destroy();
    return { info, out };
  }, plans.map(({ file, stage, wgsl, plan, note }) => ({ file, stage, wgsl, plan, note })));
} finally { await browser.close(); server.close(); }

const txt = [`# WGSL table entries on the device (${files.length} entries, ${buildDir})`];
if (res.error) { txt.push(`ERROR ${res.error}`); writeFileSync(join(outDir, "pipes.txt"), txt.join("\n") + "\n"); console.log(txt.join("\n")); process.exit(1); }
txt.push(`adapter: ${JSON.stringify(res.info)}`);
let bad = 0, warn = 0;
for (const r of res.out) {
  const errs = [...r.module, ...r.stub].filter((m) => m.type === "error"), warns = [...r.module, ...r.stub].filter((m) => m.type === "warning");
  const okay = r.pipeline === "ok" && !errs.length && !r.scope.length; if (!okay) bad++; warn += warns.length;
  txt.push(`${okay ? "ok  " : "BAD "} ${r.file} ${r.stage} in ${r.ins ?? "?"} out ${r.outs ?? "?"}${r.targets ? ` targets ${r.targets}` : ""}: module ${r.module.length ? r.module.map((m) => m.type).join(",") : "clean"}, pipeline ${r.pipeline}, ${r.ms} ms${r.note ? ` (${r.note})` : ""}`);
  for (const m of [...errs, ...warns, ...r.scope.map((s) => ({ type: "scope", text: s }))].slice(0, 6)) txt.push(`      ${m.type}${m.line ? ` ${m.line}:${m.col}` : ""}: ${String(m.text).slice(0, 300)}`);
}
txt.push(`${res.out.length} entries: ${res.out.length - bad} ok, ${bad} bad; ${warn} warnings`);
writeFileSync(join(outDir, "pipes.txt"), txt.join("\n") + "\n");
writeFileSync(join(outDir, "pipes.json"), JSON.stringify(res, null, 1));
console.log(txt.join("\n"));
if (bad) process.exitCode = 1;
