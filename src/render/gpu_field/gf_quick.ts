// K1456 S22: THE QUICK FIRST TIER (`gfx=quick`, off by default). A cold load cannot show the full look sooner than
// about 12 s on the desktop (three FXC compiles of 9-11 s each, slower side by side: S19, S21), so under the switch
// the first picture comes from ONE cheap program, compiled first and alone, and the full programs replace it the
// frame they are all ready (gf_pass.ts: the quick set draws only while no full set has drawn).
//
// quickForm is a source transform of the look (+ reveal) form's full program (the unsplit one gf_halves.ts cuts
// into C, A and B), so the scan, the keys and membership, the corners, the reveal widths, the configuration loop,
// composite() and the packed output are the full program's own text. What it drops, each a large share of FXC's
// time (S19's attribution):
//   - layers() becomes layersQ(): the same surfaces, labels and sort, then per surface the pieces' fill and border
//     and the corner arcs' fill and border, with a burial read from the pixel's own distances (pd) instead of each
//     outline point's (pieceD); no fold cuts, no corner tips, no cut joints (VTX_LINE) and no vertex cap.
//   - the look keeps the section colour and the gold paint of the label's own thread (lkCornerMix's first arm: no
//     blend across a corner), the edge shading (lkRd) and the reveal FX; the crossing gap (lkGap) and its shadow,
//     the route bands, the rim, the pulses and telegraph, the twist ball, the marker gaps, the fringe's gap and the
//     explore view are stubbed out. Over/under stays readable from the layering alone: the over thread's fill and
//     border are drawn across the under one, with no gap.
// The full programs' text never changes: quickForm works on a copy. It throws when a piece of text it expects is
// missing (the app then runs without the quick tier).

const MAIN = "\nvoid main() {\n";

const rep = (s: string, a: string, b: string): string => {
  const i = s.indexOf(a);
  if (i < 0) throw new Error(`quickForm: missing ${JSON.stringify(a.slice(0, 60))}`);
  if (s.indexOf(a, i + 1) >= 0) throw new Error(`quickForm: twice ${JSON.stringify(a.slice(0, 60))}`);
  return s.slice(0, i) + b + s.slice(i + a.length);
};

/** Replace a function's body with `body` (the signature, a line start up to its `{`, must be unique). */
const stub = (s: string, sig: string, body: string): string => {
  const i = s.indexOf("\n" + sig);
  if (i < 0) throw new Error(`quickForm: no function ${sig}`);
  if (s.indexOf("\n" + sig, i + 1) >= 0) throw new Error(`quickForm: function twice ${sig}`);
  const open = s.indexOf("{", i + sig.length);
  // the body's end: the matching brace
  let depth = 0;
  let k = open;
  for (; k < s.length; k++) {
    const ch = s[k];
    if (ch === "{") depth++;
    else if (ch === "}" && --depth === 0) break;
  }
  if (depth !== 0) throw new Error(`quickForm: unbalanced ${sig}`);
  return s.slice(0, open + 1) + "\n  " + body + "\n" + s.slice(k);
};

// layers()'s per-surface loop is cut out between these two markers and replaced (layersQ keeps the head: the
// entries, keys, labels and the sort, and the tail: the label of the top covered surface)
const SURF0 = "  for (int e = 0; e < ns; e++) {\n    int S = sid[e];";
const SURF1 = "    SVW(e, v) SAW(e, ss(-aa, aa, D))";

const SURF_Q = `  for (int e = 0; e < ns; e++) {
    int S = sid[e]; float D = -BIG; float v = 0.0; PR(int wk = 0; int wa = -1; int wb = 0;)
    for (int j = 0; j < np; j++) {
      if (PSURF(j) != S || !(pd[j] < h + aa)) continue;
      float X = pd[j]; if (h - X > D) D = h - X;
      if (!(X > h - W - aa && X > 1e-12)) continue;
      float bur = 0.0;
      for (int m = 0; m < np; m++) { if (m == j || PSURF(m) != S) continue; bur = max(bur, 1.0 - ss(h - 2.0 * aa, h, pd[m])); }
      float val = (1.0 - bur) * band2(h - X);
      if (val > v) { v = val; PR(wk = pend[j] ? 3 : 1; wa = PC(j); wb = ptx[j] * (p.y - pfy[j]) - pty[j] * (p.x - pfx[j]) >= 0.0 ? 1 : -1;) }
    }
    for (int i = 0; i < nk; i++) {
      int k = kk[i]; vec4 K0 = F(uOK + 6 * k); vec4 K1 = F(uOK + 6 * k + 1); if (int(K1.z) != S) continue;
#ifdef KLEAN
      float rho; bool ksJ; int kiJ; KST(i, k, rho, ksJ, kiJ)
      float Dk = rho - K0.z;
      if (!ksJ || !(K0.z > 0.0)) continue;
      if (kiJ == 2 && Dk > D && KXT(k)) D = Dk;
#else
      float rho = krho[i]; float Dk = rho - K0.z;
      if (!kSec[i] || !(K0.z > 0.0)) continue;
      if (kIn[i] == 2 && Dk > D && KXT(k)) D = Dk;
#endif
      if (!(rho > 1e-12)) continue;
      float bur = 0.0;
      for (int m = 0; m < np; m++) { if (PSURF(m) != S) continue; bur = max(bur, 1.0 - ss(h - 2.0 * aa, h, pd[m])); }
      float val = (1.0 - bur) * band2(Dk);
      if (val > v) { v = val; PR(wk = 2; wa = k; wb = 0;) }
    }
`;

/** What quickForm keeps (the probe's cost attribution; the app passes nothing): `flat` drops the burial and the corner
 *  arcs from layersQ (candidate (a): every piece's border drawn whole), `layers` keeps the full layers(), `look` keeps
 *  the full look. */
export interface QuickOpts { flat?: boolean; layers?: boolean; look?: boolean }

/** The quick tier's program from the look (+ reveal) form's packed full program (see the header). */
export function quickForm(src: string, o: QuickOpts = {}): string {
  let s = src;
  if (!o.layers) s = quickLayers(s, !!o.flat);
  return o.look ? s : quickLook(s);
}

function quickLayers(src: string, flat: boolean): string {
  let s = src;
  // layersQ: layers()'s text with the per-surface loop replaced, called where the configuration loop calls layers()
  const l0 = s.indexOf("\nvoid layers(vec2 p) {\n");
  if (l0 < 0) throw new Error("quickForm: no layers()");
  const a = s.indexOf(SURF0, l0);
  const b = s.indexOf(SURF1, a);
  if (a < 0 || b < 0) throw new Error("quickForm: layers()'s surface loop moved");
  let depth = 0;
  let end = s.indexOf("{", l0);
  for (; end < s.length; end++) {
    if (s[end] === "{") depth++;
    else if (s[end] === "}" && --depth === 0) break;
  }
  const surf = flat ? SURF_Q.replace(/\n      float bur = 0\.0;\n.*\n/g, "\n      float bur = 0.0;\n").replace(/\n    for \(int i = 0; i < nk; i\+\+\) \{[\s\S]*$/, "\n") : SURF_Q;
  const layersQ = s.slice(l0, a).replace("void layers(vec2 p) {", "void layersQ(vec2 p) {") + surf + s.slice(b, end + 1) + "\n";
  s = rep(s, MAIN, layersQ + MAIN);
  return rep(s, "      layers(p);\n", "      layersQ(p);\n");
}

function quickLook(src: string): string {
  let s = src;
  // the look: the label's own colour and paint only, nothing drawn across it
  s = stub(s, "vec2 lkCornerMix(int lab, int k, vec2 p, vec2 lq0, inout vec4 W, inout float gp) {",
    "vec2 q = lq0; if (lkJb < 0) q = lookQs(lab, lkSb); vec4 wq = lkWalk(lab, q); vec4 cw = lkColourW(lab, wq); float g = lkPaintW(wq);\n" +
    "  lkCo = vec4(mix(cw.rgb, uGold, g), cw.a); lkOwnC = cw.rgb; W = wq; gp = g; return q;");
  s = stub(s, "vec3 lkRoute(vec3 col, int lab, vec2 lq, vec2 p, bool web, inout float gp) {", "lkRI = 0.0; lkRT = 0.0; lkRE = 0.0; return col;");
  s = stub(s, "vec2 lkGap(float key, vec2 p, vec2 qU, int cU) {", "return vec2(0.0);");
  s = stub(s, "float lkRimF(int lab, vec2 lq, vec2 p) {", "return 0.0;");
  s = stub(s, "float lkPulse(vec4 w) {", "return 0.0;");
  s = stub(s, "float lkTele(vec4 w) {", "return 0.0;");
  s = stub(s, "vec2 lkBall(vec2 p, int c, float arc) {", "return vec2(1.0, 0.0);");
  s = stub(s, "float lkMarker(int c, float arc, vec2 p) {", "return 0.0;");
  s = stub(s, "int lkFringeSel(vec2 p, out float kU) {", "kU = 0.0; return -1;");
  s = stub(s, "int lkCornerArm(int c, vec2 p, inout vec2 q, inout float key) {", "return c;");
  s = stub(s, "float lkOverEdge(float kL, float gp) {", "return 0.0;");
  s = stub(s, "vec4 exAt(int c, float s) {", "return vec4(1.0, -1.0, 0.0, 0.0);");
  s = stub(s, "vec3 exBurnAt(int c, float s) {", "return vec3(0.0);");
  return s;
}
