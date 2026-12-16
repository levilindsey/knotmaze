// K1805 s11d (var11d.mjs): a pass table entry with parts of its WGSL cut out, for exp11d's pipeline timing.
//   node var11d.mjs <src gfw-*.json> <out.json> [stub=fn1,fn2,...] [keep=fn1,...]
// stub=: those functions' bodies become one return of an opaque value of the return type (built from gl_FragCoord_1,
//   which main writes from the builtin, so the compiler cannot fold it) - every inlined copy of them goes.
// keep=: stub every function NOT listed (main and the entry point always stay).
// The picture is not kept: these are timing probes only.
import { readFileSync, writeFileSync } from "node:fs";
import * as naga from "naga-wasm";
import { scalarize } from "./scal11d.mjs";

const [, , src, out, ...opts] = process.argv;
const e = JSON.parse(readFileSync(src, "utf8"));
const o = Object.fromEntries(opts.map((s) => { const i = s.indexOf("="); return [s.slice(0, i), s.slice(i + 1)]; }));
const lines = e.wgsl.split("\n");
function splitTop(s) {
  const out = []; let d = 0, b = "";
  for (const ch of s) { if (ch === "<") d++; else if (ch === ">") d--; if (ch === "," && d === 0) { out.push(b.trim()); b = ""; } else b += ch; }
  if (b.trim()) out.push(b.trim());
  return out.map((p) => { const i = p.indexOf(":"); return { n: p.slice(0, i).trim(), t: p.slice(i + 1).trim() }; });
}
const fns = [];
let cur = null, depth = 0;
for (let i = 0; i < lines.length; i++) {
  const l = lines[i];
  const m = depth === 0 && l.match(/^fn (\w+)\((.*)\)(?:\s*->\s*(.+?))?\s*\{\s*$/);
  if (m) cur = { name: m[1], ret: m[3] ?? null, start: i, params: splitTop(m[2]) };
  for (const ch of l) { if (ch === "{") depth++; else if (ch === "}") depth--; }
  if (cur && depth === 0) { cur.end = i; fns.push(cur); cur = null; }
}
const hasFC = /var<private> gl_FragCoord_1\b/.test(e.wgsl);
const X = hasFC ? "gl_FragCoord_1" : "vec4<f32>(0.0f)";
// args=1: a stub's value also depends on every argument (so the code computing the arguments stays alive and the
// stub's saving is the body's own cost); void stubs stay empty.
const term = (n, t) => {
  const p = t.match(/^ptr<function, (.+)>$/);
  if (p) return term(`(*${n})`, p[1]);
  if (t === "f32") return n;
  if (t === "i32" || t === "u32") return `f32(${n})`;
  if (t === "bool") return `select(0f, 1f, ${n})`;
  const v = t.match(/^vec[234]<(f32|i32|u32|bool)>$/);
  if (v) return v[1] === "f32" ? `${n}.x` : v[1] === "bool" ? `select(0f, 1f, ${n}.x)` : `f32(${n}.x)`;
  return null;
};
const seedOf = (f) => [`${X}.x`, ...f.params.map((p) => term(p.n, p.t)).filter(Boolean)].join(" + ");
const opaqueS = (t, s) => {
  const v = t.match(/^vec([234])<(f32|i32|u32|bool)>$/);
  if (t === "f32") return `(${s})`;
  if (t === "i32" || t === "u32") return `${t}(${s})`;
  if (t === "bool") return `((${s}) > 0.5f)`;
  if (v) return v[2] === "f32" ? `vec${v[1]}<f32>(${s})` : v[2] === "bool" ? `vec${v[1]}<bool>((${s}) > 0.5f)` : `vec${v[1]}<${v[2]}>(${v[2]}(${s}))`;
  return `${t}()`;
};
const opaque = (t) => {
  const v = t.match(/^vec([234])<(f32|i32|u32|bool)>$/);
  const sw = (n) => ["", "", ".xy", ".xyz", ""][n];
  if (t === "f32") return `${X}.x`;
  if (t === "i32") return `i32(${X}.x)`;
  if (t === "u32") return `u32(${X}.x)`;
  if (t === "bool") return `(${X}.x > 0.5f)`;
  if (v) {
    const n = +v[1], src = n === 4 ? X : `${X}${sw(n)}`;
    if (v[2] === "f32") return src;
    if (v[2] === "bool") return `(${src} > vec${n}<f32>(0.5f))`;
    return `vec${n}<${v[2]}>(${src})`;
  }
  return `${t}()`;
};
const stub = new Set((o.stub ?? "").split(",").filter(Boolean));
const keep = o.keep !== undefined ? new Set(["main", "main_1", ...o.keep.split(",").filter(Boolean)]) : null;
const cut = fns.filter((f) => f.name !== "main" && (keep ? !keep.has(f.name) : stub.has(f.name)));
const missing = [...stub].filter((n) => !fns.some((f) => f.name === n));
if (missing.length) { console.error("no such fn: " + missing.join(",")); process.exit(2); }
for (const f of cut.sort((a, b) => b.start - a.start)) {
  const head = lines[f.start];
  const body = f.ret ? `    return ${o.args ? opaqueS(f.ret, seedOf(f)) : opaque(f.ret)};` : "";
  lines.splice(f.start, f.end - f.start + 1, head, ...(body ? [body] : []), "}");
}
// div=mul[:fn1,fn2]: every " / " (or only those inside the listed functions) becomes " * " (same types, no division).
if (o.div) {
  const only = o.div.split(":")[1];
  const fset = only ? new Set(only.split(",")) : null;
  let n = 0;
  for (const f of fns) if (!fset || fset.has(f.name)) for (let i = f.start; i <= f.end; i++) lines[i] = lines[i].replace(/ \/ /g, () => (n++, " * "));
  console.log("div -> mul: " + n);
}
// arr0=1: every module-scope array is indexed at 0 (no dynamic indexing left: the arrays can become registers).
if (o.arr0) {
  const arrs = [...e.wgsl.matchAll(/^var<private> (\w+): array</gm)].map((x) => x[1]);
  const re = new RegExp(`\\b(${arrs.join("|")})\\[[^\\[\\]]+\\]`, "g");
  let n = 0;
  for (let i = 0; i < lines.length; i++) if (!lines[i].startsWith("var<private>")) lines[i] = lines[i].replace(re, (_, a) => (n++, `${a}[0]`));
  console.log(`arr0: ${arrs.length} arrays, ${n} indexings`);
}
// ob=1: every loop whose exit test compares against a literal (`< 4i`, `<= 1i`) gets that bound made opaque, same
// value (+ a 0 built from gl_FragCoord_1.x, never below -1e30): neither DXC nor the driver can unroll the loop.
if (o.ob) {
  if (!hasFC) { console.error("ob needs gl_FragCoord_1"); process.exit(2); }
  let n = 0;
  const fnAt = (i) => (fns.find((f) => f.start <= i && i <= f.end) ?? { name: "" }).name;
  for (let i = 0; i < lines.length; i++) {
    if (!/^\s*loop \{\s*$/.test(lines[i])) continue;
    for (let k = i + 1; k < Math.min(i + 6, lines.length); k++) {
      if (!/^\s*if !?\(/.test(lines[k])) continue;
      lines[k] = lines[k].replace(/(<=?) (\d+)i\)/g, (s, op, v) => (o.ob === "ge8" && +v < 8) || (o.ob === "lt8" && +v >= 8) || (o.ob.startsWith("fn:") && !o.ob.slice(3).split(",").includes(fnAt(i))) ? s : (n++, `${op} (${v}i + select(0i, 1i, gl_FragCoord_1.x < -1e30f)))`));
      break;
    }
  }
  console.log("ob: " + n + " bounds");
}
let wgsl = lines.join("\n");
// scal=1: scal11d.mjs's array scalarization (same values; the candidate WebGPU-only rewrite).
if (o.scal) { const r = scalarize(wgsl, +(o.scal) > 1 ? +o.scal : 16); wgsl = r.wgsl; console.log(`scal: ${r.arrays} arrays, ${r.reads} reads, ${r.writes} writes`); }
{ const m = naga.parseWgsl(wgsl); try { naga.validate(m).free(); } finally { m.free(); } }
writeFileSync(out, JSON.stringify({ ...e, wgsl, cut: cut.map((f) => f.name) }));
console.log(`${out.split(/[\\/]/).pop()}: cut ${cut.length} fn (${cut.map((f) => f.name).slice(0, 12).join(",")}${cut.length > 12 ? ",..." : ""}), ${lines.length} lines`);
