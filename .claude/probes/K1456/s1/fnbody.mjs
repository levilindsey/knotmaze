// K1456 S1d: compare GLSL function bodies between two refs of a source file.
// node fnbody.mjs <refA> <refB> <path> name1 name2 ...   (ref "WT" = the working tree)
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
const [refA, refB, path, ...names] = process.argv.slice(2);
const load = (ref) => ref === "WT" ? readFileSync(path, "utf8") : execSync(`git show ${ref}:${path}`, { encoding: "utf8", maxBuffer: 1 << 26 });
function bodies(src, name) {
  const out = [];
  const re = new RegExp(`\\b(?:void|float|vec2|vec3|vec4|int|bool|mat2|ivec2)\\s+${name}\\s*\\(`, "g");
  let m;
  while ((m = re.exec(src))) {
    let i = src.indexOf("{", m.index);
    const semi = src.indexOf(";", m.index);
    if (semi >= 0 && semi < i) continue; // a prototype
    let d = 0, j = i;
    for (; j < src.length; j++) { if (src[j] === "{") d++; else if (src[j] === "}") { d--; if (d === 0) break; } }
    out.push(src.slice(m.index, j + 1));
  }
  return out;
}
const A = load(refA).replace(/\r\n/g, "\n"), B = load(refB).replace(/\r\n/g, "\n");
for (const n of names) {
  const a = bodies(A, n), b = bodies(B, n);
  const same = a.length === b.length && a.every((s, k) => s === b[k]);
  console.log(`${n}: ${refA} ${a.length} def(s) ${a.map((s) => s.length).join(",")} | ${refB} ${b.length} def(s) ${b.map((s) => s.length).join(",")} | ${same ? "IDENTICAL" : "DIFFER"}`);
}
