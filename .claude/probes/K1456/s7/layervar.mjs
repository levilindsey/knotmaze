// K1456 s3: sub-stubs inside layers() (a preprocessed i0, out/v/base.frag), to find which of its parts FXC spends on.
//   L1 (lay_bur): the pieces' burial (the m loop, the corners' loop, foldD, the two joint loops) -> bur = 0
//   L2 (lay_faces): the corner faces' loop (fi) removed
//   L3 (lay_cjvtx): the cutJoin loop and the vertex cap removed
//   L4 (lay_sort): the insertion sort's inner while removed
//   node layervar.mjs <base.frag> <outDir>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const [, , basePath, outDir] = process.argv;
const L = readFileSync(basePath, "utf8").split("\n");
const a = L.findIndex((s) => s.startsWith("void layers(vec2 p) {"));
const z = L.findIndex((s, i) => i > a && s === "}");
const find = (re, from = a) => { const i = L.findIndex((s, k) => k >= from && k < z && re.test(s)); if (i < 0) throw new Error(`not found: ${re}`); return i; };
const out = (name, lines) => { writeFileSync(join(outDir, `${name}.frag`), lines.join("\n")); console.log(`${name}: ${lines.length} lines`); };
// L1
const b0 = find(/^      float bur = 0\.0;$/);
const b1 = find(/^      if \(bur < 1\.0 && S >= 0 && \(p34\[j\] & 1\) == 1\)/, b0);
out("lay_bur", [...L.slice(0, b0), "      float bur = 0.0;", ...L.slice(b1 + 1)]);
// L2
const f0 = find(/^    for \(int fi = 0; fi < 3 \* nk; fi\+\+\)/);
const f1 = find(/^    if \(v < 1\.0 && D > -aa\) for \(int i = 0; i < nk; i\+\+\)/, f0);
out("lay_faces", [...L.slice(0, f0), ...L.slice(f1)]);
// L3
const v1 = find(/^    if \(v < 1\.0 && D > -aa\) \{ vec3 VX = vtx\(S, p\);/, f1);
out("lay_cjvtx", [...L.slice(0, f1), ...L.slice(v1 + 1)]);
// L4
const s0 = find(/^  for \(int i = 1; i < ns; i\+\+\) \{ int v = sord\[i\];/);
out("lay_sort", [...L.slice(0, s0), ...L.slice(s0 + 1)]);
