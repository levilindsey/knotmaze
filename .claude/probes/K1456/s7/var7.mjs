// K1456 S7 step 1: stubs of pass A (the worker's idx 10 source, raw with its #defines), for offline FXC (hlsl.mjs, fxc.ps1).
// layervar.mjs (S3) makes lay_bur / lay_faces / lay_cjvtx / lay_sort; this adds:
//   cfg1: the configuration loop runs once (cfg <= 0): is the loop unrolled?
//   stub_<fn>: <fn>'s body replaced by a constant return (armBur, fillBur, composite, outlineBur, vtx, cutJoin, foldD, foldPair)
//   node var7.mjs <base.frag> <outDir>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const [, , basePath, outDir] = process.argv;
const src = readFileSync(basePath, "utf8");
const out = (name, s) => { if (s === src) throw new Error(`${name}: no change`); writeFileSync(join(outDir, `${name}.frag`), s); console.log(`${name}: ${s.length} chars`); };
out("cfg1", src.replace("for (int cfg = 0; cfg <= nr; cfg++) {", "for (int cfg = 0; cfg <= 0; cfg++) {"));
const stub = (fn) => {
  const re = new RegExp(`^(float|vec2|vec3|vec4|int|bool|void) ${fn}\\(([^)]*)\\) \\{`, "m");
  const m = re.exec(src); if (!m) throw new Error(`no ${fn}`);
  let i = m.index + m[0].length, d = 1;
  for (; d > 0; i++) { if (i >= src.length) throw new Error(`${fn}: unbalanced`); if (src[i] === "{") d++; else if (src[i] === "}") d--; }
  const ret = { float: "return 0.0;", vec2: "return vec2(0.0);", vec3: "return vec3(0.0);", vec4: "return vec4(0.0);", int: "return 0;", bool: "return false;", void: "" }[m[1]];
  // out params get a value so the stub stays valid GLSL
  const outs = m[2].split(",").map((s) => s.trim()).filter((s) => /^(out|inout) /.test(s)).map((s) => s.split(/\s+/));
  const set = outs.map(([, t, n]) => `${n} = ${t}(0);`).join(" ");
  return src.slice(0, m.index) + `${m[0]} ${set} ${ret} }` + src.slice(i);
};
for (const fn of ["armBur", "fillBur", "composite", "outlineBur", "vtx", "cutJoin", "foldD", "foldPair"]) {
  try { out(`stub_${fn}`, stub(fn)); } catch (e) { console.log(String(e)); }
}
