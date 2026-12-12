// K1456 S28 step 2: one-part stubs of pass B (lookrev_b as the app links it, preprocessed by s25/pp25.mjs) for the
// attribution table: each variant removes ONE part. Timing tools only: the pictures are wrong. S25's st25 for A,
// rewritten for B's parts. Big blocks are stubbed to constants (the part and what only it feeds); a helper inlined
// at several sites is stubbed to a cheap function of its inputs (its own body at every site, callers kept alive).
//   node st28.mjs <b.frag (pp25 output)> <outDir> [names]   -> <outDir>/<name>.frag, one per stub, plus base.frag
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
const [, , inp, outDir] = process.argv;
const src = readFileSync(inp, "utf8");
mkdirSync(outDir, { recursive: true });
const one = (s, a) => { const i = s.indexOf(a); if (i < 0) throw new Error("missing: " + a.slice(0, 80)); if (s.indexOf(a, i + 1) >= 0) throw new Error("twice: " + a.slice(0, 80)); return i; };
const rep = (a, b) => (s) => { const i = one(s, a); return s.slice(0, i) + b + s.slice(i + a.length); };
const head = (sig, ret) => (s) => { const i = one(s, sig); const e = s.indexOf("{", i) + 1; return s.slice(0, e) + `\n  ${ret}\n` + s.slice(e); };
const all = (...fs) => (s) => fs.reduce((x, f) => f(x), s);
// a block from its first line `a` to the matching close brace, replaced by b
const block = (a, b) => (s) => { const i = one(s, a); let k = s.indexOf("{", i) + 1, d = 1; while (d > 0) { const c = s[k++]; if (c === "{") d++; else if (c === "}") d--; } return s.slice(0, i) + b + s.slice(k); };
const SIG = {
  gap: "vec2 lkGap(float key, vec2 p, vec2 qU, int cU) {",
  winSl: "float lkWinSl(int c, vec2 q, float pxw, out vec3 sl) {",
  inhAt: "void lkInhAt(int c, vec2 q, vec2 p, vec2 tu) {",
  nearOn: "vec3 lkNearOn(int c, float s, float w, vec2 p, float aU, float sx) {",
  cut: "float lkCut(float d, float sinT, float exg, float wm, float pxw, vec2 sc) {",
  rzT: "float lkInhRzT(int o, float sN, float e, float key, bool on) {",
  cornerMix: "vec2 lkCornerMix(int lab, int k, vec2 p, vec2 lq0, inout vec4 W, inout float gp) {",
  route: "vec3 lkRoute(vec3 col, int lab, vec2 lq, vec2 p, bool web, inout float gp) {",
  rim: "float lkRimF(int lab, vec2 lq, vec2 p) {",
  ball: "vec2 lkBall(vec2 p, int c, float arc) {",
  cornerArm: "int lkCornerArm(int c, vec2 p, inout vec2 q, inout float key) {",
  marker: "float lkMarker(int c, float arc, vec2 p) {",
  fringeSel: "int lkFringeSel(vec2 p, out float kU) {",
  fringeCut: "void lkFringeCut(float kU, float mk, vec2 g, inout float ink, inout float cov) {",
  overEdge: "float lkOverEdge(float kL, float gp) {",
  explore: "float lkExploreLook(int look, float v, float u, float s, float lf, float la, float sideFw, float pxW) {",
  burnAt: "vec3 exBurnAt(int c, float s) {",
  pulse: "float lkPulse(vec4 w) {",
  tele: "float lkTele(vec4 w) {",
  fx: "vec4 lkFx(vec4 w, int sub) {",
  burn: "vec3 lkBurn(vec3 rgb, float t, float k, bool roots) {",
  rainbow: "vec3 lkRainbow(vec3 base, float pIn, float side) {",
  jcut: "float lkJCut(vec2 tn, vec2 ft, vec2 p, vec4 f1) {",
  fanWin: "float lkFanWin(vec4 w) {",
  walk: "vec4 lkWalk(int c, vec2 q) {",
  colourW: "vec4 lkColourW(int c, vec4 w) {",
  rd: "void lkRd(int c, vec2 q, out vec2 ft, out float ar, out vec2 tn) {",
  arc: "float lkArc(int c, vec2 q) {",
  tanS: "vec2 lkTanS(int c, vec2 q) {",
  lookQ: "vec2 lookQ(int j, vec2 p) {",
  foot2: "vec2 lkFoot(int c, vec2 q) {",
  exAt: "vec4 exAt(int c, float s) {",
  rvM: "float rvM(int c, float s) {",
  inSector: "bool inSector(int k, vec2 p) {",
  member: "void member(int c, float s, vec4 KB, float z) {",
  depth: "float depth(int c, float s, vec4 KB) {",
  tipSink: "float tipSink(int c, float s) {",
};
const S = {
  // lkGap and its loop
  gap: head(SIG.gap, "return vec2(0.0);"),
  gapLoop: block("  for (int a = 0; a < np + 1 + iN; a++) {", ""),
  gapPiece: rep("    if (isP) {\n      if (!(pkey[j] > key + uZt)) continue;", "    if (isP) {\n      continue;"),
  gapNamed: rep("      if (w0 && !(uGwLive > 0.5 && wm > -pxw && g < 0.999 && sl.x >= 0.0)) continue;", "      continue;"),
  gapInh: rep("      if (inh && g >= 0.999) break;", "      if (inh) break;"),
  gapDepth: rep("      if (inh || o == oC) zN = depth(o, s, keyBin(o, s));", "      if (inh || o == oC) zN = s;"),
  winSl: head(SIG.winSl, "sl = vec3(-1.0, 0.0, 0.0); return 1e3;"),
  inhAt: head(SIG.inhAt, "return;"),
  nearOn: head(SIG.nearOn, "return vec3(length(p) - w, s + aU, sx + float(c));"),
  cut: head(SIG.cut, "return clamp(sc.x - d * sinT + exg * wm * pxw + sc.y, 0.0, 1.0);"),
  rzT: head(SIG.rzT, "return clamp(e + sN + key + float(o), 0.0, 1.0);"),
  // the look's other parts
  cornerMix: head(SIG.cornerMix, "return lq0;"),
  route: head(SIG.route, "return col;"),
  rim: head(SIG.rim, "return 0.0;"),
  ball: head(SIG.ball, "return vec2(1.0, 0.0);"),
  cornerArm: head(SIG.cornerArm, "return c;"),
  marker: head(SIG.marker, "return 0.0;"),
  fringe: all(head(SIG.fringeSel, "kU = 0.0; return -1;"), head(SIG.fringeCut, "return;")),
  overEdge: head(SIG.overEdge, "return 0.0;"),
  exLook: all(head(SIG.explore, "return v;"), head(SIG.burnAt, "return vec3(0.0);")),
  // the paint library (gf's copy of the ribbon paint: pulses, telegraph, FX, burn, rainbow; the walk + colour tables)
  paint: all(head(SIG.pulse, "return 0.0;"), head(SIG.tele, "return 0.0;"), head(SIG.fx, "return vec4(0.0, 1.0, 0.0, 0.0);"),
    head(SIG.burn, "return rgb;"), head(SIG.rainbow, "return base;"), head(SIG.jcut, "return 0.0;"), head(SIG.fanWin, "return 0.0;")),
  pulse: head(SIG.pulse, "return 0.0;"),
  fx: head(SIG.fx, "return vec4(0.0, 1.0, 0.0, 0.0);"),
  walk: head(SIG.walk, "return vec4(q, float(c), 0.0);"),
  colourW: head(SIG.colourW, "return w;"),
  // helpers inlined at several sites: a cheap function of the inputs
  arc: head(SIG.arc, "return q.x + q.y + float(c);"),
  tanS: head(SIG.tanS, "return vec2(1.0, q.y + float(c));"),
  lookQ: head(SIG.lookQ, "return p + vec2(pd[j]);"),
  foot2: head(SIG.foot2, "return q + vec2(float(c));"),
  exAt: head(SIG.exAt, "return vec4(s, -1.0, float(c), 0.0);"),
  rvM: head(SIG.rvM, "return s > float(c) ? 1.0 : 0.5;"),
  rd: head(SIG.rd, "ft = q; ar = q.x; tn = vec2(1.0, float(c)); return;"),
  // the front half: the keys (as S25's 'keys'), the sector test
  keys: all(head(SIG.member, "mg = -1; mramp = 1.0; mhb = -1; m34 = 0; mjm = 0; return;"), head(SIG.depth, "mz = 0.0; return 0.0;"),
    head(SIG.tipSink, "return 0.0;")),
  inSector: head(SIG.inSector, "return p.x > float(k);"),
};
writeFileSync(join(outDir, "base.frag"), src);
const only = process.argv[4] ? process.argv[4].split(",") : Object.keys(S);
const bad = [];
for (const k of only) { try { const t = S[k](src); if (t === src) throw new Error("no change"); writeFileSync(join(outDir, k + ".frag"), t); } catch (e) { bad.push(`${k}: ${e.message}`); } }
console.log(`wrote base + ${only.length - bad.length}${bad.length ? "; FAILED " + bad.join("; ") : ""}`);
