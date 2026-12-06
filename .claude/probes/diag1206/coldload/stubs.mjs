// diag1206 coldload: stub-bisect variants of gf's look program (idx 0). Each variant replaces the bodies of one
// group of look functions with a trivial return, so FXC drops them and the callees only they use; the link time
// against the unstubbed copy, side by side in one Chrome (ctime2.mjs), is what that group costs FXC.
//   node stubs.mjs <in.frag> <outDir>      writes <outDir>/s.<group>.frag
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const [, , inp, outDir] = process.argv;
const src = readFileSync(inp, "utf8");
// name -> stub body (inside the braces)
const STUB = {
  lkRoute: "return col;", lkGap: "return vec2(0.0);", lkInhAt: "", lkInhRz: "return 0.0;", lkInhRzOn: "return 0.0;",
  lkNearOn: "return vec3(0.0);", lkFringeSel: "kU = 0.0; return -1;", lkFringeCut: "", lkCut: "return 0.0;", lkJCut: "return 0.0;",
  lkRim: "return col;", lkRimF: "return 0.0;", lkMarker: "return 0.0;", lookQs: "return vec2(0.0);", lkColour: "return vec4(0.0);",
};
const GROUPS = {
  route: ["lkRoute"], gap: ["lkGap"], inh: ["lkInhAt", "lkInhRz", "lkInhRzOn"], near: ["lkNearOn"],
  fringe: ["lkFringeSel", "lkFringeCut"], cut: ["lkCut", "lkJCut"], rim: ["lkRim", "lkRimF"], marker: ["lkMarker"], qs: ["lookQs", "lkColour"],
  all: ["lkRoute", "lkGap", "lkInhAt", "lkInhRz", "lkInhRzOn", "lkNearOn", "lkFringeSel", "lkFringeCut", "lkCut", "lkJCut", "lkRim", "lkRimF", "lkMarker", "lookQs", "lkColour"],
};
function stub(s, name) {
  const re = new RegExp(`^[ \\t]*(?:float|vec[234]|int|bool|void|ivec[234])[ \\t]+${name}[ \\t]*\\(`, "m");
  const m = re.exec(s);
  if (!m) throw new Error(`no ${name}`);
  const open = s.indexOf("{", m.index);
  let d = 0, i = open;
  for (; i < s.length; i++) { if (s[i] === "{") d++; else if (s[i] === "}" && --d === 0) break; }
  return s.slice(0, open + 1) + " " + STUB[name] + " " + s.slice(i);
}
for (const [g, names] of Object.entries(GROUPS)) {
  let s = src;
  for (const n of names) s = stub(s, n);
  writeFileSync(join(outDir, `s.${g}.frag`), s);
  console.log(`${g}: ${src.length} -> ${s.length} chars`);
}
