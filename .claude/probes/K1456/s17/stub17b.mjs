// K1456 S17 part 2: cost attribution on pass B (stub17.mjs's form). Writes stubbed copies of a dumped lookrev_b.frag
// (each variant cuts one part: its function returns at once), for s7 hlsl.mjs and off17 -Extra. Not exact pixels:
// a timing tool only.  node stub17b.mjs <lookrev_b.frag> <outDir> [variant,...]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
const [, , inp, outDir, only] = process.argv;
const src = readFileSync(inp, "utf8");
const head = (sig, ret) => (s) => {
  const i = s.indexOf(sig); if (i < 0) throw new Error(sig); if (s.indexOf(sig, i + 1) >= 0) throw new Error("twice: " + sig);
  const e = s.indexOf("{", i) + 1; return s.slice(0, e) + `\n  ${ret}\n` + s.slice(e);
};
const V = {
  route: head("vec3 lkRoute(vec3 col, int lab, vec2 lq, vec2 p, bool web, inout float gp)", "return col;"),
  gap: head("vec2 lkGap(float key, vec2 p, vec2 qU, int cU)", "return vec2(0.0);"),
  marker: head("float lkMarker(int c, float arc, vec2 p)", "return 0.0;"),
  fringe: head("int lkFringeSel(vec2 p, out float kU)", "kU = 0.0; return -1;"),
  inhAt: head("void lkInhAt(int c, vec2 q, vec2 p, vec2 tu)", "return;"),
  inhRz: head("float lkInhRzT(int o, float sN, float e, float key, bool on)", "return 0.0;"),
  cmix: head("vec4 lkCornerMix(int k, vec2 p)", "return vec4(0.0);"),
  rim: head("float lkRimF(int lab, vec2 lq, vec2 p)", "return 0.0;"),
  member: head("void member(int c, float s, vec4 KB, float z)", "return;"),
  ball: head("vec2 lkBall(vec2 p, int c, float arc)", "return vec2(1.0, 0.0);"),
  carm: head("int lkCornerArm(int c, vec2 p, inout vec2 q, inout float key)", "return c;"),
  walk: head("vec4 lkWalk(int c, vec2 q)", "return vec4(0.0);"),
};
mkdirSync(outDir, { recursive: true });
for (const [k, f] of Object.entries(V)) {
  if (only && !only.split(",").includes(k)) continue;
  try { writeFileSync(join(outDir, `st_${k}.frag`), f(src)); console.log(k); } catch (e) { console.log(k + " FAILED " + e.message); }
}
