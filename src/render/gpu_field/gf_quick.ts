// K1456 S22: THE QUICK FIRST TIER (`gfx=quick`, off by default). A cold load cannot show the full look sooner than
// about 12 s on the desktop (three FXC compiles of 9-11 s each, slower side by side: S19, S21), so under the switch
// the first picture comes from ONE cheap program, compiled first and alone, and the full programs replace it the
// frame they are all ready (gf_pass.ts: the quick set draws only while no full set has drawn).
//
// quickForm is a source transform of the look (+ reveal) form's full program (the unsplit one gf_halves.ts cuts
// into C, A and B), so the scan, the keys and membership, the corners, the reveal widths, the configuration loop,
// composite() and the packed output are the full program's own text. What it drops, each a large share of FXC's
// time (S19's attribution):
//   - layers() becomes layersQ(): the same surfaces, labels and sort, then per surface the pieces' fill and border,
//     the corner arcs' fill and border and the tangent points, each buried at its outline point as layers() buries
//     it but by the distance to the pixel's foot on the burying piece (S23, SURF_Q below) instead of a walk over
//     that piece (pieceD); no fold cuts (fo, foldPair, foldD), no fill burial, no cut joints (VTX_LINE), no vertex cap.
//   - the look keeps the section colour and the gold paint of the label's own thread (lkCornerMix's first arm: no
//     blend across a corner), the edge shading (lkRd), the reveal FX and a crossing gap without windows (S23, GAP_Q:
//     every piece above cuts, at a right angle's fade; the shadow look takes it as its shadow); the route bands, the
//     rim, the pulses and telegraph, the twist ball, the marker gaps, the fringe's selection and the explore view
//     are stubbed out.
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

// K1456 S23: the faces' burial read at the face's own outline point, as layers() reads it, with every distance taken to
// the pixel's foot on the burying piece (pfx, pfy) in place of a walk over that piece's segments (pieceD): q's distance
// to m is |q - f_m|. Exact at m's end cap; along m it is the distance to f_m, past the true one by about t^2 / 2h for
// q's offset t along m (t < W: a fraction of a pixel at the burial's edge, h). S22's form buried the face by the
// PIXEL's distances (pd[m]): the band ran on past the outline crossing on one side (a spike, a tick) and was cut short
// of it on the other (a nick). On top of that, the face's outline point inside a corner's fill (inSector, outside its
// arms) is buried as layers() buries it (the V spikes at a junction's tips), and the tangent points are drawn. SURF_QA,
// the first form, measured slower to compile (S23's cost table): there outsideArms walked the pieces again (here the
// piece burial already buries a point inside another arm's tube), the arcs' own arms buried them as far as the arm's
// outline is buried (armBur; here they bury nothing, armBur's tight-turn case) and the tangent points had their own
// loop (here the full's one face loop: the arcs, then the tangent points).
const QHELP = `float qD(int m, vec2 q) { return length(q - vec2(pfx[m], pfy[m])); } // K1456 S23: q's distance to piece m, linearised
`;
const QHELP_A = `bool qOutsideArms(int k, int own, vec2 q) {
  float lim = uH - 2.0 * uAA; vec4 K3 = F(uOK + 6 * k + 3); int cA = int(K3.x); int cB = int(K3.y);
  for (int m = 0; m < np; m++) { int c = PC(m); if ((c == cA || c == cB) && c != own && qD(m, q) < lim) return false; }
  return true;
}
// armBur's own-arm factor: how far arm piece m's outline at the point nearest q is buried by the other chains' pieces
float qArmBur(int k, int m, vec2 q, int S) {
  vec4 K3 = F(uOK + 6 * k + 3); int c = PC(m);
  if (!(c == int(K3.x) || c == int(K3.y))) return 1.0;
  if (F(uOK + 6 * k + 5).w > 0.5) return 0.0;
  vec2 fm = vec2(pfx[m], pfy[m]); float dn = length(q - fm); if (!(dn > 1e-12)) return 1.0;
  vec2 qO = fm + (uH * (q - fm)) / dn;
  float bur = 0.0;
  for (int m2 = 0; m2 < np; m2++) { if (PSURF(m2) != S || PC(m2) == c) continue; bur = max(bur, 1.0 - ss(uH - 2.0 * uAA, uH, qD(m2, qO))); }
  return bur;
}
`;

const SURF_Q = `  for (int e = 0; e < ns; e++) {
    int S = sid[e]; float D = -BIG; float v = 0.0; PR(int wk = 0; int wa = -1; int wb = 0;)
    for (int j = 0; j < np; j++) {
      if (PSURF(j) != S || !(pd[j] < h + aa)) continue;
      float X = pd[j]; if (h - X > D) D = h - X;
      if (!(X > h - W - aa && X > 1e-12)) continue;
      vec2 f = vec2(pfx[j], pfy[j]); vec2 q = f + (h * (p - f)) / X;
      float bur = 0.0;
      for (int m = 0; m < np; m++) { if (m == j || PSURF(m) != S) continue; bur = max(bur, 1.0 - ss(h - 2.0 * aa, h, qD(m, q))); }
      for (int i = 0; i < nk; i++) {
        int k = kk[i]; vec4 K0 = F(uOK + 6 * k); vec4 K1 = F(uOK + 6 * k + 1); if (int(K1.z) != S) continue;
        float rq = length(q - K0.xy);
        if (rq > K0.z && rq < K0.w && inSector(k, q)) bur = 1.0;
      }
      float val = (1.0 - bur) * band2(h - X);
      if (val > v) { v = val; PR(wk = pend[j] ? 3 : 1; wa = PC(j); wb = ptx[j] * (p.y - pfy[j]) - pty[j] * (p.x - pfx[j]) >= 0.0 ? 1 : -1;) }
    }
    for (int fi = 0; fi < 3 * nk; fi++) {
      bool isArc = fi < nk;
      int i = isArc ? fi : (fi - nk) / 2;
      int t = isArc ? 0 : (fi - nk) - 2 * i;
      int k = kk[i]; vec4 K0 = F(uOK + 6 * k); vec4 K1 = F(uOK + 6 * k + 1); if (int(K1.z) != S) continue;
#ifdef KLEAN
      float rho; bool ksJ; int kiJ; KST(i, k, rho, ksJ, kiJ)
      float Dk = rho - K0.z;
      if (isArc) {
        if (!ksJ || !(K0.z > 0.0)) continue;
        if (kiJ == 2 && Dk > D && KXT(k)) D = Dk;
        if (!(rho > 1e-12)) continue;
      }
#else
      float rho = krho[i]; float Dk = rho - K0.z;
      if (isArc) {
        if (!kSec[i] || !(K0.z > 0.0)) continue;
        if (kIn[i] == 2 && Dk > D && KXT(k)) D = Dk;
        if (!(rho > 1e-12)) continue;
      }
#endif
      vec4 K4 = F(uOK + 6 * k + 4); vec4 K5 = F(uOK + 6 * k + 5);
      vec2 T = t == 1 ? K5.xy : K4.zw;
      float dT = length(p - T);
      if (!isArc && (K1.x > 0.5 || !(dT < W + aa))) continue;
      vec2 pt = isArc ? K0.xy + (K0.z * (p - K0.xy)) / rho : T;
      vec4 C3 = F(uOK + 6 * k + 3); int cA = int(C3.x); int cB = int(C3.y);
      float bur = 0.0;
      for (int m = 0; m < np; m++) {
        int c = PC(m); if (PSURF(m) != S || c == cA || c == cB) continue;
        bur = max(bur, 1.0 - ss(h - 2.0 * aa, h, qD(m, pt)));
      }
      float val = isArc ? (1.0 - bur) * band2(Dk) : (1.0 - bur) * band(dT) * ss(-aa, aa, D);
      if (val > v) { v = val; PR(wk = isArc ? 2 : 4; wa = k; wb = isArc ? 0 : t;) }
    }
`;

const SURF_QA = `  for (int e = 0; e < ns; e++) {
    int S = sid[e]; float D = -BIG; float v = 0.0; PR(int wk = 0; int wa = -1; int wb = 0;)
    for (int j = 0; j < np; j++) {
      if (PSURF(j) != S || !(pd[j] < h + aa)) continue;
      float X = pd[j]; if (h - X > D) D = h - X;
      if (!(X > h - W - aa && X > 1e-12)) continue;
      vec2 f = vec2(pfx[j], pfy[j]); vec2 q = f + (h * (p - f)) / X;
      float bur = 0.0;
      for (int m = 0; m < np; m++) { if (m == j || PSURF(m) != S) continue; bur = max(bur, 1.0 - ss(h - 2.0 * aa, h, qD(m, q))); }
      for (int i = 0; i < nk; i++) {
        int k = kk[i]; vec4 K0 = F(uOK + 6 * k); vec4 K1 = F(uOK + 6 * k + 1); if (int(K1.z) != S) continue;
        float rq = length(q - K0.xy);
        if (rq > K0.z && rq < K0.w && inSector(k, q) && qOutsideArms(k, PC(j), q)) bur = 1.0;
      }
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
      vec2 q = K0.xy + (K0.z * (p - K0.xy)) / rho;
      float bur = 0.0;
      for (int m = 0; m < np; m++) {
        if (PSURF(m) != S) continue;
        float wb2 = 1.0 - ss(h - 2.0 * aa, h, qD(m, q));
        if (wb2 > bur) wb2 *= qArmBur(k, m, q, S);
        bur = max(bur, wb2);
      }
      float val = (1.0 - bur) * band2(Dk);
      if (val > v) { v = val; PR(wk = 2; wa = k; wb = 0;) }
    }
#ifdef TANGENT
    for (int i = 0; i < nk; i++) {
      int k = kk[i]; vec4 K1 = F(uOK + 6 * k + 1); if (int(K1.z) != S || K1.x > 0.5) continue;
      vec4 K4 = F(uOK + 6 * k + 4); vec4 K5 = F(uOK + 6 * k + 5); vec4 C3 = F(uOK + 6 * k + 3);
      for (int t = 0; t < 2; t++) {
        vec2 T = t == 1 ? K5.xy : K4.zw; int cT = int(t == 1 ? C3.y : C3.x);
        float dT = length(p - T); if (!(dT < W + aa)) continue;
        float bur = 0.0;
        for (int m = 0; m < np; m++) {
          if (PSURF(m) != S || PC(m) == cT) continue;
          float wb2 = 1.0 - ss(h - 2.0 * aa, h, qD(m, T));
          if (wb2 > bur) wb2 *= qArmBur(k, m, T, S);
          bur = max(bur, wb2);
        }
        float val = (1.0 - bur) * band(dT) * ss(-aa, aa, D);
        if (val > v) { v = val; PR(wk = 4; wa = k; wb = t;) }
      }
    }
#endif
`;

const SURF_Q22 = `  for (int e = 0; e < ns; e++) {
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
/** Bench and probe forms (the app passes none): flat, S22's candidate (a); layers / look, keep that half full;
 *  s22, S22's tier; cut, S23's parts left out for the cost table ("sec" corner sectors, "arm" the arcs' arm factor,
 *  "tan" the tangent points, "gap" the crossing gap and the shadow's over edge, "oe" the over edge alone). */
export interface QuickOpts { flat?: boolean; layers?: boolean; look?: boolean; s22?: boolean; qa?: boolean; cut?: string }

/** The quick tier's program from the look (+ reveal) form's packed full program (see the header). */
export function quickForm(src: string, o: QuickOpts = {}): string {
  let s = src;
  if (!o.layers) s = quickLayers(s, o);
  return o.look ? s : quickLook(s, !!o.s22 || (o.cut ?? "").includes("gap"), o.cut ?? "");
}

function quickSurf(o: QuickOpts): string {
  if (o.s22 || o.flat) return o.flat ? SURF_Q22.replace(/\n      float bur = 0\.0;\n.*\n/g, "\n      float bur = 0.0;\n").replace(/\n    for \(int i = 0; i < nk; i\+\+\) \{[\s\S]*$/, "\n") : SURF_Q22;
  const cut = o.cut ?? "";
  if (!o.qa) return cut.includes("sec") ? rep(SURF_Q, "\n        if (rq > K0.z && rq < K0.w && inSector(k, q)) bur = 1.0;", "") : SURF_Q;
  let t = SURF_QA;
  if (cut.includes("sec")) t = rep(t, "\n      for (int i = 0; i < nk; i++) {\n        int k = kk[i]; vec4 K0 = F(uOK + 6 * k); vec4 K1 = F(uOK + 6 * k + 1); if (int(K1.z) != S) continue;\n        float rq = length(q - K0.xy);\n        if (rq > K0.z && rq < K0.w && inSector(k, q) && qOutsideArms(k, PC(j), q)) bur = 1.0;\n      }", "");
  if (cut.includes("arm")) t = t.split("        if (wb2 > bur) wb2 *= qArmBur(k, m, q, S);\n").join("").split("          if (wb2 > bur) wb2 *= qArmBur(k, m, T, S);\n").join("");
  if (cut.includes("tan")) t = t.replace(/#ifdef TANGENT[\s\S]*#endif\n/, "");
  return t;
}

function quickLayers(src: string, o: QuickOpts): string {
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
  const layersQ = s.slice(l0, a).replace("void layers(vec2 p) {", "void layersQ(vec2 p) {") + quickSurf(o) + s.slice(b, end + 1) + "\n";
  s = rep(s, MAIN, (o.s22 || o.flat ? "" : o.qa ? QHELP + QHELP_A : QHELP) + layersQ + MAIN);
  return rep(s, "      layers(p);\n", "      layersQ(p);\n");
}

// K1456 S23: the crossing gap with no windows: every piece above the label's key cuts it by lkCut's ramp at its own
// distance (margin uLkG, the fade at a right angle), as lkGap's pieces do outside a window; a corner's own arm and its
// other arm below the corner's key cut nothing (K1627). Inside a window the full gap lets only the named over pass cut
// and shapes the cut by the slot's border codes; the quick one cuts by every piece above.
// The same loop also answers lkOverEdge (qOE, read back by its stub): the composite calls it only on a labelled pixel
// with a key, where the gap ran with that key (lkCornerArm keeps it), so one loop does both; exact against two loops.
// `oe` (cut "oe") leaves lkOverEdge out (0) for the cost table.
const GAP_Q = (oe: boolean): string => `lkGF = false; float g = 0.0; float pxw = 2.0 * uAA;
  bool cSelf = lkCs >= 0 && lkCs == cU;
  int oC = -1; float oKey = key;
  if (lkKib >= 0 && lkJb < 0) {
    vec4 oK3 = F(uOK + 6 * lkKib + 3); vec4 oK4 = F(uOK + 6 * lkKib + 4);
    bool oIsA = cU == int(oK3.x) && lkSb == oK3.z;
    oC = oIsA ? int(oK3.y) : int(oK3.x);
    oKey = max(key, (oIsA ? oK4.y : oK4.x) - uZt);
  }
  float fw = max(uLkF, pxw);${oe ? "\n  bool qHi = false; bool qLo = false; float qAO = 0.0;" : ""}
  for (int j = 0; j < np; j++) {
    float d = pd[j];${oe ? "\n    if (pkey[j] < key - uZt) { if (d < uH + uAA) qLo = true; continue; }\n    qAO = max(qAO, ss(-uAA, uAA, uH - uAA - d));" : ""}
    if (!(pkey[j] > key + uZt)) continue;${oe ? "\n    if (d < uH + uAA) qHi = true;" : ""}
    int o = PC(j);
    if (cSelf && o == cU) continue;
    if (o == oC && !(pkey[j] > oKey + uZt)) continue;
    float e = d - uH - uLkG;
    float k2 = clamp((e + 0.5 * pxw) / fw, 0.0, 1.0);
    g = max(g, (1.0 - k2 * k2 * (3.0 - 2.0 * k2)) * ss(uH - uAA, uH + uAA, d));
  }${oe ? "\n  qOE = g > 0.0 ? (qHi ? 1.0 : 0.0) : (qLo && qAO < 1.0 ? 1.0 : 0.0);" : ""}
  return vec2(g);`;

function quickLook(src: string, noGap: boolean, cut: string): string {
  let s = src;
  // the look: the label's own colour and paint only, nothing drawn across it
  s = stub(s, "vec2 lkCornerMix(int lab, int k, vec2 p, vec2 lq0, inout vec4 W, inout float gp) {",
    "vec2 q = lq0; if (lkJb < 0) q = lookQs(lab, lkSb); vec4 wq = lkWalk(lab, q); vec4 cw = lkColourW(lab, wq); float g = lkPaintW(wq);\n" +
    "  lkCo = vec4(mix(cw.rgb, uGold, g), cw.a); lkOwnC = cw.rgb; W = wq; gp = g; return q;");
  s = stub(s, "vec3 lkRoute(vec3 col, int lab, vec2 lq, vec2 p, bool web, inout float gp) {", "lkRI = 0.0; lkRT = 0.0; lkRE = 0.0; return col;");
  const oe = !noGap && !cut.includes("oe");
  s = stub(s, "vec2 lkGap(float key, vec2 p, vec2 qU, int cU) {", noGap ? "return vec2(0.0);" : GAP_Q(oe));
  if (oe) s = rep(s, "vec2 lkGap(float key, vec2 p, vec2 qU, int cU) {", "float qOE = 0.0;\nvec2 lkGap(float key, vec2 p, vec2 qU, int cU) {");
  s = stub(s, "float lkRimF(int lab, vec2 lq, vec2 p) {", "return 0.0;");
  s = stub(s, "float lkPulse(vec4 w) {", "return 0.0;");
  s = stub(s, "float lkTele(vec4 w) {", "return 0.0;");
  s = stub(s, "vec2 lkBall(vec2 p, int c, float arc) {", "return vec2(1.0, 0.0);");
  s = stub(s, "float lkMarker(int c, float arc, vec2 p) {", "return 0.0;");
  s = stub(s, "int lkFringeSel(vec2 p, out float kU) {", "kU = 0.0; return -1;");
  s = stub(s, "int lkCornerArm(int c, vec2 p, inout vec2 q, inout float key) {", "return c;");
  s = stub(s, "float lkOverEdge(float kL, float gp) {", oe ? "return qOE;" : "return 0.0;");
  s = stub(s, "vec4 exAt(int c, float s) {", "return vec4(1.0, -1.0, 0.0, 0.0);");
  s = stub(s, "vec3 exBurnAt(int c, float s) {", "return vec3(0.0);");
  return s;
}
