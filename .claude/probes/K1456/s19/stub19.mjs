// K1456 S19: pass B cost attribution by ablation (stub17b's form, finer). Writes stubbed copies of a dumped
// lookrev_b.frag, one part cut in each (a function returns at once, or one statement is replaced), for s7 hlsl.mjs and
// off19 -Extra. Not exact pixels: a timing tool only. Terms are not additive (a cut lets FXC drop what only it fed).
//   node stub19.mjs <lookrev_b.frag> <outDir> [variant,...]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
const [, , inp, outDir, only] = process.argv;
const src = readFileSync(inp, "utf8");
const once = (s, sig) => {
  const i = s.indexOf(sig); if (i < 0) throw new Error("missing: " + sig); if (s.indexOf(sig, i + 1) >= 0) throw new Error("twice: " + sig);
  return i;
};
const head = (sig, ret) => (s) => { const i = once(s, sig); const e = s.indexOf("{", i) + 1; return s.slice(0, e) + `\n  ${ret}\n` + s.slice(e); };
const rep = (a, b) => (s) => { const i = once(s, a); return s.slice(0, i) + b + s.slice(i + a.length); };
const all = (...fs) => (s) => fs.reduce((x, f) => f(x), s);
const V = {
  // lkGap whole, and its parts
  gap: head("vec2 lkGap(float key, vec2 p, vec2 qU, int cU)", "return vec2(0.0);"),
  gInhAt: head("void lkInhAt(int c, vec2 q, vec2 p, vec2 tu)", "return;"),
  gInhCall: rep("if (iF) lkInhAt(cU, qU, p, tu);", "if (iF) iN = 0;"),
  gInhTrips: rep("for (int a = 0; a < np + 1 + iN; a++) {", "for (int a = 0; a < np + 1; a++) {"),
  gWin: head("float lkWinSl(int c, vec2 q, float pxw, out vec3 sl)", "sl = vec3(-1.0, 0.0, 0.0); return 1e3;"),
  gW0: rep("if (w0 && !(uGwLive > 0.5", "if (w0 || !(uGwLive > 0.5"),
  gNear: head("vec3 lkNearOn(int c, float s, float w, vec2 p, float aU, float sx)", "return vec3(0.0, -1.0, 0.0);"),
  gNonP: all(rep("if (w0 && !(uGwLive > 0.5", "if (true || !(uGwLive > 0.5")),
  gPiece: rep("if (!(pkey[j] > key + uZt)) continue;", "continue;"),
  gDepth: rep("zN = depth(o, s, keyBin(o, s));", "zN = 0.0;"),
  gRz: head("float lkInhRzT(int o, float sN, float e, float key, bool on)", "return 1.0;"),
  gCut2: rep("if (c2i || c2j) c2 = lkCut(", "if (false) c2 = lkCut("),
  gEx: rep("float exg = uExLive > 0.5 ? exAt(o, s).x : 1.0;", "float exg = 1.0;"),
  gTan: rep("if (!inh) { vec2 to = lkTanS(o, Q); sinT = abs(tu.x * to.y - tu.y * to.x); }", "if (!inh) sinT = 0.5;"),
  gFi: rep("for (int i = 0; i < iN; i++) if (iO[i] == o) { fI = i; break; }", "fI = 0;"),
  gCorner: rep("if (lkKib >= 0 && lkJb < 0) {", "if (false) {"),
  gSelf: rep("bool cSelf = lkCs >= 0 && lkCs == cU;", "bool cSelf = false;"),
  gCode: rep("if (sl.x >= 0.0) {", "if (false) {"),
  gArcP: rep("Q = lookQ(j, p); o = PC(j); d = pd[j]; s = lkArc(o, Q);", "Q = lookQ(j, p); o = PC(j); d = pd[j]; s = Q.x;"),
  gArcN: rep("Q = N.yz; d = N.x; s = lkArc(o, Q);", "Q = N.yz; d = N.x; s = Q.x;"),
  // outside lkGap
  route: head("vec3 lkRoute(vec3 col, int lab, vec2 lq, vec2 p, bool web, inout float gp)", "return col;"),
  fanArm: head("bool lkFanArm(int lab, float ls, int d, int nB)", "return false;"),
  cmix: head("vec2 lkCornerMix(int lab, int k, vec2 p, vec2 lq0, inout vec4 W, inout float gp)", "return vec2(0.0);"),
  carm: head("int lkCornerArm(int c, vec2 p, inout vec2 q, inout float key)", "return c;"),
  ball: head("vec2 lkBall(vec2 p, int c, float arc)", "return vec2(1.0, 0.0);"),
  walk: head("vec4 lkWalk(int c, vec2 q)", "return vec4(0.0);"),
  fringe: head("int lkFringeSel(vec2 p, out float kU)", "kU = 0.0; return -1;"),
  marker: head("float lkMarker(int c, float arc, vec2 p)", "return 0.0;"),
  rim: head("float lkRimF(int lab, vec2 lq, vec2 p)", "return 0.0;"),
  xf: head("float lkXF(", "return 0.0;"),
  pulse: head("float lkPulse(vec4 w)", "return 0.0;"),
  noise: head("vec3 gfNoise(vec3 v)", "return vec3(0.0);"),
  // the shared text (pass A's piece gather in main)
  depth: head("float depth(int c, float s, vec4 KB)", "return 0.0;"),
  member: head("void member(int c, float s, vec4 KB, float z)", "return;"),
};
// Exact rewrites (same results): literal-bound loops FXC may unroll, made dynamic. A binary search's it < 24 cap with
// its b - a <= 1 break is a while loop (it never ran 24 trips); a fixed trip count n becomes min(n, np + n) (np >= 0).
const rx = (re, b) => (s) => { const n = (s.match(re) || []).length; if (!n) throw new Error("missing: " + re); return s.replace(re, b); };
const xBs = rx(/for \(int it = 0; it < 24; it\+\+\) \{\s*if \((\w+) - (\w+) <= 1\) break;/g, "while ($1 - $2 > 1) {");
const dyn = (v, n) => rep(`for (int ${v} = 0; ${v} < ${n}; ${v}++) {`, `for (int ${v} = 0; ${v} < min(${n}, np + ${n}); ${v}++) {`);
Object.assign(V, {
  xBs,
  xRz: dyn("t", 8),
  xInh4: dyn("t", 4),
  xMk: dyn("i", 4),
  xRoute: dyn("ai", 4),
  xAll: all(xBs, dyn("t", 8), dyn("t", 4), dyn("i", 4), dyn("ai", 4)),
});
mkdirSync(outDir, { recursive: true });
for (const [k, f] of Object.entries(V)) {
  if (only && !only.split(",").includes(k)) continue;
  try { writeFileSync(join(outDir, `st_${k}.frag`), f(src)); console.log(k); } catch (e) { console.log(k + " FAILED " + e.message); }
}
