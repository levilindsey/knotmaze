// K1604 s16: gapmir15 + the probe guard (K16_G 1: version 1's taper only where E's ribbon reaches the probe p' = p moved along O to its rise; g16 per far term: dir, dEp, dEq (linear probe), dEx (exact), gv). K1604 s15: gapmir14 + the taper per far term (rz, e, best, cut0, x, t). K1604 s14: s10's gapmir10.mts + --diag cx cy half out.json (per-pixel label, windows, inherited wm, cuts).
// K1604 s9: the CPU mirror of the look's gap cut (gf_look.ts lkGap, lkCut, lkBall, lkFringe, lkGwSlot, lkWinM, lkNearOn, and s8a's
// lkPass), fed the real tables: GfEval (instrumented copy, eval9.gen.ts, records which piece or corner is the label) for the
// pieces and label, packTables' data texture for every F() read, GfGapTable.values for the gap texels (uGw). Three modes:
//   master  lkGap as on master (34f0b1d1d, = 2d568b925's src)
//   s8a     071c126f9's lkGap (jn / pj / lkPass)
//   pW      s8a + s8/pW.json (window off in corner cells, slot kept)
// Markers (lkMarker) and FX are not mirrored (no marker near the places; uFxLive 0, uExLive 0 under xp=off).
//   GF_SRC=<tree> npx tsx gapmir.mts <capDir> <gwDir> <mode> px:py ...        per-pixel tables
//   GF_SRC=<tree> npx tsx gapmir.mts <capDir> <gwDir> <mode> --win cx cy half out.json   a window: ink, cut, label
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = process.env.GF_SRC ?? resolve(HERE, "../../../..");
const tablesUrl = pathToFileURL(join(SRC, "src/render/gpu_field/tables.ts")).href;
const { buildTables, withHome } = await import(tablesUrl);
const { CTRL_ARC } = await import(pathToFileURL(join(SRC, "src/render/gpu_field/gf_build.ts")).href);
const { packTables } = await import(pathToFileURL(join(SRC, "src/render/gpu_field/gf_pack.ts")).href);
const L = await import(pathToFileURL(join(SRC, "src/render/gpu_field/gf_look.ts")).href);
// --- the instrumented GfEval
{
  let s = readFileSync(join(SRC, "src/render/gpu_field/eval.ts"), "utf8");
  const rep = (a: string, b: string) => { if (!s.includes(a)) throw new Error("eval9: site missing: " + a.slice(0, 80)); s = s.split(a).join(b); };
  rep('from "./tables";', `from "${tablesUrl}";`);
  rep("constructor(T: GfTables) { this.T = T; }", "constructor(T: GfTables) { this.T = T; (this as any).dJ = new Int32Array(64); (this as any).dK = new Int32Array(64); }");
  rep("o.ink = 0; o.cov = 0; o.chain = -1;", "(this as any).bOwn = 0; (this as any).bJ = -2; (this as any).bK = -1; (this as any).bKey = 0; o.ink = 0; o.cov = 0; o.chain = -1;");
  rep("this.scch[e] = this.pc[j]; this.scs[e] = this.ps[j]; }", "this.scch[e] = this.pc[j]; this.scs[e] = this.ps[j]; (this as any).dJ[e] = j; (this as any).dK[e] = -1; }");
  rep("this.scch[e] = nearerA ? T.kCa[k] : T.kCb[k]; this.scs[e] = nearerA ? T.kSa[k] : T.kSb[k]; }", "this.scch[e] = nearerA ? T.kCa[k] : T.kCb[k]; this.scs[e] = nearerA ? T.kSa[k] : T.kSb[k]; (this as any).dJ[e] = -1; (this as any).dK[e] = k; }");
  rep("this.labC = top >= 0 ? this.scch[top] : -1; this.labS = top >= 0 ? this.scs[top] : 0;", "this.labC = top >= 0 ? this.scch[top] : -1; this.labS = top >= 0 ? this.scs[top] : 0; (this as any).dLJ = top >= 0 ? (this as any).dJ[top] : -2; (this as any).dLK = top >= 0 ? (this as any).dK[top] : -1; (this as any).dLKey = top >= 0 ? this.sckey[top] : 0;");
  rep("if (w > bestW) { bestW = w; lab = this.labC;", "if (w > bestW) { bestW = w; (this as any).bJ = (this as any).dLJ; (this as any).bK = (this as any).dLK; (this as any).bKey = (this as any).dLKey; lab = this.labC;");
  rep("if (lab < 0 && ink > 0) { lab = own; labS = T.kSa[thruK]; }", "if (lab < 0 && ink > 0) { lab = own; labS = T.kSa[thruK]; (this as any).bOwn = 1; (this as any).bThru = thruK; }");
  writeFileSync(join(HERE, "eval9.gen.ts"), s);
}
const { GfEval } = await import(pathToFileURL(join(HERE, "eval9.gen.ts")).href);
const dec = (v: any): any => {
  if (v && typeof v === "object" && v.__t) { const C = (globalThis as any)[v.__t]; return C.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)]));
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; }
  return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v;
};
const argv = process.argv.slice(2);
const [capDir, gwDir, MODE0] = argv;
// s10 modes: rule = no depth-only (wide) path, no inheritance; inh = rule + the inherited windows; inhw = inherited windows, wide kept
const MODES = ["master", "s8a", "pW", "rule", "inh", "inhw", "s14"];
let MODE = MODE0.split(",")[0];
if (!MODE0.split(",").every((m) => MODES.includes(m))) throw new Error("mode: " + MODES.join(" | ") + " (comma list for --batch)");
const scene = dec(JSON.parse(readFileSync(join(capDir, "scene_gf.json"), "utf8"))); scene.look.ctrlArc ??= CTRL_ARC;
const G = dec(JSON.parse(readFileSync(join(gwDir, "gw_gf.json"), "utf8")));
const A = JSON.parse(readFileSync(join(capDir, "sites_gf.json"), "utf8")).toDevA;
const aa = 0.5 / Math.abs(A[0]);
const T = withHome(buildTables(scene, { aa, kRetry: true }), true);
const ev: any = new GfEval(T); ev.fadeLength = L.lookFade(G);
const PK = packTables(T); const DT: Float32Array = PK.data; const O = PK.o;
const F = (i: number): number[] => [DT[4 * i], DT[4 * i + 1], DT[4 * i + 2], DT[4 * i + 3]];
// gap texels, as gf_app.ts gwSnap assembles the source (s6/near.mts)
const jl = new Map(), jp = new Map(), jw = new Map(); const ja = L.gfJointArcs(T, jl, jp, jw);
const fh = G.style.threadWidth / 2, gapM = L.lookGap(G), fadeL = L.lookFade(G);
const GWV: Float32Array = new L.GfGapTable().values({ kd: G.kd, kcv: G.kcv, chainSamples: G.chainSamples, crossings: G.crossings, fillHalf: fh, margin: gapM, fade: fadeL,
  joints: G.junctionArcCtrls, jointClear: L.gfJointClear(fh, G.FILLET_REACH_PER_HALF, G.cuspRadius, gapM), jointArcs: ja, jointLats: jl, jointPartners: jp, jointWedges: jw });
const GW4 = (i: number): number[] => [GWV[4 * i], GWV[4 * i + 1], GWV[4 * i + 2], GWV[4 * i + 3]];
// LKT(c) for the gap walk: (_, pb, count, closed)
const LKH: number[][] = []; { let pb = 0; for (let c = 0; c < G.chainSamples.length; c++) { const sm = G.chainSamples[c], k = G.kcv[c]; if (!(sm && sm.count >= 1 && k && k.nCtrl >= 1)) { LKH.push([0, 0, 0, 0]); continue; } LKH.push([0, pb, sm.count, k.closed ? 1 : 0]); pb += sm.count + (k.closed ? 1 : 0); } }
const uH = T.h, uW = T.W, uAA = T.aa, uZt = T.zt, uLkG = gapM, uLkF = fadeL, BIG = 1e30;
const GAP_EXIT_PAD = 0.05;
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const fract = (x: number) => x - Math.floor(x);
const pmod = (a: number, n: number) => a - n * Math.floor(a / n);
const len = (x: number, y: number) => Math.hypot(x, y);
const C0 = (c: number) => F(O.ch + 3 * c);
const VV = (v: number) => F(O.v + v);
// --- the look's walks
function lookQ(j: number, p: number[]): number[] {
  const c = ev.pc[j]; const [cV0, cNV, cl] = C0(c); const nseg = cNV - 1; const closed = cl > 0.5;
  let bd = BIG; let bq = [0, 0];
  for (let q = ev.plo[j]; q <= ev.phi[j]; q++) {
    const qq = closed ? pmod(q, nseg) : q; const v = cV0 + qq; const Av = VV(v), Bv = VV(v + 1);
    const dx = Bv[0] - Av[0], dy = Bv[1] - Av[1], l2 = dx * dx + dy * dy;
    const u = l2 > 0 ? clamp(((p[0] - Av[0]) * dx + (p[1] - Av[1]) * dy) / l2, 0, 1) : 0;
    const ex = p[0] - Av[0] - dx * u, ey = p[1] - Av[1] - dy * u, d2 = ex * ex + ey * ey;
    if (d2 < bd) { bd = d2; bq = [qq, u]; }
  }
  return bq;
}
function lookQs(c: number, s: number): number[] {
  const [cV0, cNV] = C0(c); let lo = 0, hi = cNV - 1;
  for (let it = 0; it < 24; it++) { if (hi - lo <= 1) break; const m = (lo + hi) >> 1; if (VV(cV0 + m)[2] <= s) lo = m; else hi = m; }
  const a = VV(cV0 + lo)[2], b = VV(cV0 + lo + 1)[2];
  return [lo, b > a ? clamp((s - a) / (b - a), 0, 1) : 0];
}
const lkFoot = (c: number, q: number[]) => { const v = C0(c)[0] + Math.trunc(q[0]); const a = VV(v), b = VV(v + 1); return [a[0] + (b[0] - a[0]) * q[1], a[1] + (b[1] - a[1]) * q[1]]; };
const lkArc = (c: number, q: number[]) => { const v = C0(c)[0] + Math.trunc(q[0]); const a = VV(v), b = VV(v + 1); return a[2] + (b[2] - a[2]) * q[1]; };
function lkTan(c: number, q: number): number[] { const v = C0(c)[0] + Math.trunc(q); const a = VV(v), b = VV(v + 1); const tx = b[0] - a[0], ty = b[1] - a[1], l = len(tx, ty); return l > 0 ? [tx / l, ty / l] : [1, 0]; }
function lkTanS(c: number, q: number[]): number[] {
  const [v0, nv, cl] = C0(c); const closed = cl > 0.5; const k = Math.trunc(q[0]); const n = closed ? nv - 1 : nv;
  const im = closed ? pmod(k - 1, n) : Math.max(k - 1, 0), i0 = closed ? pmod(k, n) : k, i1 = closed ? pmod(k + 1, n) : Math.min(k + 1, nv - 1), i2 = closed ? pmod(k + 2, n) : Math.min(k + 2, nv - 1);
  const P = (i: number) => VV(v0 + i);
  let ta = [P(i1)[0] - P(im)[0], P(i1)[1] - P(im)[1]], tb = [P(i2)[0] - P(i0)[0], P(i2)[1] - P(i0)[1]];
  const la = Math.max(len(ta[0], ta[1]), 1e-6), lb = Math.max(len(tb[0], tb[1]), 1e-6); ta = [ta[0] / la, ta[1] / la]; tb = [tb[0] / lb, tb[1] / lb];
  const t = [ta[0] + (tb[0] - ta[0]) * q[1], ta[1] + (tb[1] - ta[1]) * q[1]]; const l = len(t[0], t[1]);
  return l > 1e-6 ? [t[0] / l, t[1] / l] : lkTan(c, q[0]);
}
function gwWalk(c: number, q: number[]): { b: number; k: number; u: number; last: number } | null {
  const H = LKH[c]; if (!H || H[2] < 1) return null; const closed = H[3] > 0.5;
  let k = Math.trunc(q[0]); let u = q[1];
  if (!closed && VV(C0(c)[0])[2] < 0) k -= 1;
  const last = closed ? H[2] : H[2] - 1;
  if (k < 0) { k = 0; u = 0; } if (k >= last) { k = last; u = 0; }
  return { b: H[1], k, u, last };
}
function lkWinM(c: number, q: number[]): number { const w = gwWalk(c, q); if (!w) return -64; const a = GW4(w.b + w.k)[0], b = GW4(w.b + Math.min(w.k + 1, w.last))[0]; return a + (b - a) * w.u; }
function lkGwSlot(c: number, q: number[]): number[] {
  const w = gwWalk(c, q); if (!w) return [-1, 0, 0];
  const Av = GW4(w.b + w.k), Bv = GW4(w.b + Math.min(w.k + 1, w.last)); const u = w.u;
  if (Av[1] >= 0 && Math.floor(Bv[1]) === Math.floor(Av[1]) && Math.abs(Bv[2] - Av[2]) < Av[3] + Bv[3]) return [u < 0.5 ? Av[1] : Bv[1], Av[2] + (Bv[2] - Av[2]) * u, Math.max(Math.floor(Av[3]), Math.floor(Bv[3])) + fract(u < 0.5 ? Av[3] : Bv[3])];
  const P = (u < 0.5 && Av[1] >= 0) || Bv[1] < 0 ? Av : Bv; return [P[1], P[2], P[3]];
}
function lkNearOn(c: number, s: number, w: number, p: number[], aU: number, sx: number): number[] {
  const [cV0, cNV, cl] = C0(c); const nseg = cNV - 1; const closed = cl > 0.5;
  let k0 = Math.trunc(s + 0.5); if (!closed && VV(cV0)[2] < 0) k0 += 1;
  const n = Math.min(Math.trunc(w) + 1, 40); const per = closed ? VV(cV0 + nseg)[2] : 0;
  let bd = BIG; let bq = [-1, 0];
  for (let i = -n; i <= n; i++) {
    let q = k0 + i; if (closed) q = pmod(q, nseg); else if (q < 0 || q >= nseg) continue;
    const Av = VV(cV0 + q), Bv = VV(cV0 + q + 1); const dx = Bv[0] - Av[0], dy = Bv[1] - Av[1], l2 = dx * dx + dy * dy;
    const t = l2 > 0 ? clamp(((p[0] - Av[0]) * dx + (p[1] - Av[1]) * dy) / l2, 0, 1) : 0;
    if (aU >= 0) { let da = Av[2] + (Bv[2] - Av[2]) * t - aU; if (per > 0) da -= per * Math.floor(da / per + 0.5); if (Math.abs(da) < sx) continue; }
    const ex = p[0] - Av[0] - dx * t, ey = p[1] - Av[1] - dy * t, d2 = ex * ex + ey * ey;
    if (d2 < bd) { bd = d2; bq = [q, t]; }
  }
  return [Math.sqrt(bd), bq[0], bq[1]];
}
let lkBs = 1, lkTw = 0;
function lkCut(d: number, sinT: number, exg: number, wm: number, pxw: number, sc: number[]): number {
  const inner = ss(uH - uAA, uH + uAA, d); const bs = sc[0] > 0 ? lkBs : 1;
  const fw = Math.max(uLkF * sc[1] * bs * Math.max(sinT, 0.2), 2 * uAA); const e = d - uH - uLkG * sc[0] * bs;
  const kk = clamp((e + 0.5 * pxw) / Math.max(fw, pxw), 0, 1);
  let cut = (1 - kk * kk * (3 - 2 * kk)) * inner * exg;
  let fs = clamp(wm / Math.max(0.5 * uLkF, pxw), 0, 1); fs = fs + (fs * fs * (3 - 2 * fs) - fs) * 0; // placeholder (below)
  fs = clamp(wm / Math.max(0.5 * uLkF, pxw), 0, 1); const sm = fs * fs * (3 - 2 * fs); fs = 1 + (sm - 1) * clamp(e / pxw, 0, 1);
  cut *= clamp(wm / pxw + 0.5, 0, 1) * fs;
  return cut;
}
function lkBall(p: number[], c: number, arc: number): number[] {
  let s = 1, tw = 0;
  for (let i = 0; i < ev.nk; i++) {
    const k = ev.kk[i] & 32767; const K5 = F(O.k + 6 * k + 5); if (K5[3] < 0.5) continue;
    const K3 = F(O.k + 6 * k + 3);
    if (!((Math.trunc(K3[0]) === c && Math.abs(arc - K3[2]) < L.GAP_BALL_ARC) || (Math.trunc(K3[1]) === c && Math.abs(arc - K3[3]) < L.GAP_BALL_ARC))) continue;
    const K0 = F(O.k + 6 * k); const r = len(p[0] - K0[0], p[1] - K0[1]) / Math.max(K0[2] + uW, 1e-6);
    s = Math.min(s, r);
    if (K5[3] < Math.fround(1 + L.GAP_WEDGE_THETA)) tw = Math.max(tw, 1 - ss(L.GAP_OPEN_FULL, L.GAP_OPEN_END, r));
  }
  return [clamp(s, 0, 1), tw];
}
// s8a's lkPass, with its intermediates
function lkPass(cU: number, aU: number, fU: number[], tu: number[], fO: number[], to: number[], tr?: any): boolean {
  const cr = tu[0] * to[1] - tu[1] * to[0]; if (tr) tr.cr = cr;
  if (Math.abs(cr) < 0.2) { if (tr) tr.why = "|cr| < 0.2"; return false; }
  let sX = aU - ((fU[0] - fO[0]) * to[1] - (fU[1] - fO[1]) * to[0]) / cr;
  const c0 = C0(cU); const v0 = Math.trunc(c0[0]); const z0 = VV(v0)[2], z1 = VV(v0 + Math.trunc(c0[1]) - 1)[2];
  if (tr) { tr.sX0 = sX; tr.z0 = z0; tr.z1 = z1; }
  if (c0[2] > 0.5) { const per = z1 - z0; if (per > 0) sX -= per * Math.floor((sX - z0) / per); }
  else if (sX < z0 || sX > z1) { if (tr) tr.why = "sX off the open chain"; return false; }
  const qX = lookQs(cU, sX); const X = lkFoot(cU, qX); const tX = lkTanS(cU, qX);
  const crX = tX[0] * to[1] - tX[1] * to[0]; const off = Math.abs((X[0] - fO[0]) * to[1] - (X[1] - fO[1]) * to[0]);
  if (tr) { tr.sX = sX; tr.X = X; tr.offLine = off; tr.crX = crX; }
  const ok = off <= uH && Math.abs(crX) >= 0.2 && crX * cr > 0;
  if (tr && !ok) tr.why = off > uH ? "X off j's line by > h" : Math.abs(crX) < 0.2 ? "|crX| < 0.2" : "crosses the other way";
  return ok;
}
// --- K1604 s10: THE INHERITED WINDOWS (the bake). For a crossing x (over O, under U) and a junction J where U runs through and
// an end chain E (E != O, E != U) ends, within RJ of x along U: E's vertices from J outward, while E's centreline stays within
// REACH (2h + margin + fade + aa) of O's centreline (O's arc limited to the gap's span along O, LO), get an entry naming O on
// ONE border: the one facing x along U (right of E's increasing tangent when cross(tE, dU) < 0, else left). wm runs
// min(1, tEnd - t) from the junction, tEnd = the last in-reach vertex + fade/2 + px, with a tail down to -0.3. The codes are
// U's own (the code of U's side that faces E, at U's nearest slot naming O on the way from J to x); code 0 (closed) is
// inherited as full and counted.
// TB: the farthest E arc from the junction an entry may sit at (default h + the fillet's reach, 1.25 fh: the stretch where E's
// border continues U's; past it E's border is E's own, beside the over, and is never cut)
const RJ = +(process.env.K10_RJ ?? 3.0), TW = 2.0, TB = +(process.env.K10_TB ?? 0.9);
const REACH = 2 * uH + uLkG + uLkF + 2 * uAA;
// K1604 s16 MC (the bake's per-arm "master cuts here"): E's border offsets, the cut and window floors, the gate margin
const MC_D = (process.env.K16_MCD ?? "").split(",").filter((s) => s).map(Number).map((f) => uH - f * uW);
if (!MC_D.length) MC_D.push(uH - uW, uH - 0.5 * uW, uH - uAA);
const MC_SC = process.env.K16_MCSC === "1"; const MC_TH = +(process.env.K16_MCT ?? 0.05), MC_W = +(process.env.K16_MCW ?? 0), MC_E = +(process.env.K16_MCE ?? 0);
const nVt =(c: number) => Math.trunc(C0(c)[1]);
const vArc = (c: number, k: number) => VV(C0(c)[0] + k)[2];
const vPos = (c: number, k: number) => { const v = VV(C0(c)[0] + k); return [v[0], v[1]]; };
const isClosed = (c: number) => C0(c)[2] > 0.5;
const perOf = (c: number) => isClosed(c) ? vArc(c, nVt(c) - 1) - vArc(c, 0) : 0;
const gapIdx = (c: number, k: number) => k - (!isClosed(c) && vArc(c, 0) < 0 ? 1 : 0);
function nearO(o: number, p: number[], s0: number, lo: number): { d: number; k: number; arc: number } {
  const n = nVt(o), per = perOf(o); let bd = BIG, bk = -1, ba = 0;
  for (let k = 0; k < n - 1; k++) {
    const a0 = vArc(o, k), a1 = vArc(o, k + 1);
    let da = 0.5 * (a0 + a1) - s0; if (per > 0) da -= per * Math.round(da / per); if (Math.abs(da) > lo + Math.abs(a1 - a0)) continue;
    const A0 = vPos(o, k), B0 = vPos(o, k + 1); const dx = B0[0] - A0[0], dy = B0[1] - A0[1], l2 = dx * dx + dy * dy;
    const t = l2 > 0 ? clamp(((p[0] - A0[0]) * dx + (p[1] - A0[1]) * dy) / l2, 0, 1) : 0;
    const d = len(p[0] - A0[0] - dx * t, p[1] - A0[1] - dy * t); if (d < bd) { bd = d; bk = t < 0.5 ? k : k + 1; ba = a0 + (a1 - a0) * t; }
  }
  return { d: bd, k: bk, arc: ba };
}
function posAt(c: number, s: number): number[] | null {
  const n = nVt(c), per = perOf(c); const a0 = vArc(c, 0); const t = per > 0 ? a0 + pmod(s - a0, per) : s;
  for (let k = 0; k < n - 1; k++) { const x0 = vArc(c, k), x1 = vArc(c, k + 1); if (t >= x0 && t <= x1 && x1 > x0) { const u = (t - x0) / (x1 - x0); const A0 = vPos(c, k), B0 = vPos(c, k + 1); return [A0[0] + (B0[0] - A0[0]) * u, A0[1] + (B0[1] - A0[1]) * u]; } }
  return null;
}
const decSc = (pk: number) => pk === 0 ? [uLkG > 0 ? -2 * uAA / uLkG : 0, 0.3] : [(pk % 32) / 31, Math.trunc(pk / 32) / 31];
// U's code on E's side: walk U's gap samples from J toward x; the first naming O
function uCode(U: number, sJ: number, dir: number, O: number, leftSide: boolean, maxT: number): { pk: number; t: number } | null {
  const H = LKH[U]; if (!H || H[2] < 1) return null; const n = nVt(U);
  const ks: number[][] = []; for (let k = 0; k < n; k++) { const t = (vArc(U, k) - sJ) * dir; if (t >= -0.05 && t <= maxT) ks.push([t, k]); }
  ks.sort((a, b) => a[0] - b[0]);
  for (const [t, k] of ks) {
    const gi = clamp(gapIdx(U, k), 0, isClosed(U) ? H[2] : H[2] - 1); const v = GW4(H[1] + gi);
    if (v[1] < 0 || Math.trunc(v[1] + 1e-6) !== O) continue;
    let rc = Math.trunc(fract(v[1]) * 4096 + 0.5); if (rc >= 1024) rc -= 1024; const lc = Math.trunc(fract(v[3]) * 1024 + 0.5);
    return { pk: leftSide ? lc : rc, t };
  }
  return null;
}
type InhE = { o: number; right: boolean; wm: number; nk: number; scan: number; sc: number[]; sx: number; x: number; jn: number; t: number; jt: number };
// K1604 s14: THE J-END FADE. An arm whose facing border is part-cut at the junction (cJ, the cut at E's border midline at J)
// fades that border to nothing over the last LJ of arc before J: jt = aJ (1 - ss(0, LJ, t)), aJ = ss(JA0, JA1, cJ) (1 - ss(JA2, JA3, cJ))
const LJ = +(process.env.K14_LJ ?? 0.3); const JA = (process.env.K14_JA ?? "0.03,0.2,0.9,0.99").split(",").map(Number);
const INH = new Map<number, Map<number, InhE[]>>();
const BAKE: any = { mazeDir: capDir, RJ, REACH, items: [] as any[], skipped: [] as any[] };
{
  const SCN: any = scene; const XS: any[] = SCN.crossings ?? []; const JS: any[] = SCN.junctions ?? [];
  // K1604 s17 (env K17_OWN=1): gfInheritRows' rule - at a self-crossing, a row whose nearest point on O lies nearer,
  // along O, to O's arc at a junction where E is joined to O than to the over point is not in reach.
  const OWN17 = process.env.K17_OWN === "1";
  const ownArc17 = (E: number, O: number, s: number, oS: number): boolean => {
    const per = perOf(O); let dX = s - oS; if (per > 0) dX -= per * Math.round(dX / per); dX = Math.abs(dX);
    for (const J of JS) {
      const arms = J.arms ?? []; if (!arms.some((a: any) => a.chain === E)) continue;
      for (const a of arms) { if (a.chain !== O || a.chain === E || Number.isNaN(a.s)) continue; let d = s - a.s; if (per > 0) d -= per * Math.round(d / per); if (Math.abs(d) < dX) return true; }
    }
    return false;
  };
  XS.forEach((x: any, xi: number) => {
    const [ov, un] = x.over === "a" ? [x.a, x.b] : [x.b, x.a]; const U = un.chain, O = ov.chain;
    JS.forEach((J: any, ji: number) => {
      const thr = (J.arms ?? []).filter((a: any) => a.kind === "through" && a.chain === U); if (!thr.length) return;
      const ends = (J.arms ?? []).filter((a: any) => a.kind === "end"); if (!ends.length) return;
      const sJ = thr[0].s; let ds = un.s - sJ; const perU = perOf(U); if (perU > 0) ds -= perU * Math.round(ds / perU);
      if (Math.abs(ds) > RJ) return;
      const qJ = lookQs(U, sJ); const tJ = lkTanS(U, qJ); const sg = ds >= 0 ? 1 : -1; const dU = [sg * tJ[0], sg * tJ[1]];
      const tO = lkTanS(O, lookQs(O, ov.s)); const tUx = lkTanS(U, lookQs(U, un.s)); const sinX = Math.abs(tUx[0] * tO[1] - tUx[1] * tO[0]);
      const LO = (2 * uH + uLkG + uLkF) / Math.max(sinX, 0.2) + 0.3;
      for (const e of ends) {
        const E = e.chain; if (E === O || E === U) { BAKE.skipped.push({ x: xi, jn: ji, E, why: E === O ? "E is the over" : "E is U" }); continue; }
        const qE = lookQs(E, e.s); const tE = lkTanS(E, qE); const right = (tE[0] * dU[1] - tE[1] * dU[0]) < 0;
        const dE = [tE[0] * e.dir, tE[1] * e.dir]; const leftOfU = (tJ[0] * dE[1] - tJ[1] * dE[0]) > 0;
        const n = nVt(E); const ks: number[][] = [];
        for (let k = 0; k < n; k++) { const t = (vArc(E, k) - e.s) * e.dir; if (t >= -0.6 && t <= TW) ks.push([t, k]); }
        ks.sort((a, b) => a[0] - b[0]);
        let tLast = -1e9, started = false; const rows: any[] = [];
        for (const [t, k] of ks) {
          const N = nearO(O, vPos(E, k), ov.s, LO); const inR = N.d <= REACH && !(OWN17 && O === U && N.k >= 0 && ownArc17(E, O, N.arc, ov.s)); rows.push({ t, k, d: N.d, nk: N.k });
          if (inR) { tLast = t; started = true; } else if (started && t > 0) break; else if (!started && t > 0.6) break;
        }
        if (!started) { BAKE.skipped.push({ x: xi, jn: ji, E, why: "E never within reach of O", dMin: Math.min(...rows.map((r) => r.d)) }); continue; }
        const uc = uCode(U, sJ, sg, O, leftOfU, Math.abs(ds) + 0.5);
        const pk = uc ? uc.pk : 1023; const code0 = pk === 0; const sc = decSc(code0 ? 1023 : pk);
        const tEnd = Math.min(tLast + 0.5 * uLkF + 2 * uAA, TB); const scan = Math.ceil(Math.max(0.6, 3 * fh) / (G.kcv[O]?.arcPer ?? 0.077));
        const sinE = Math.abs(tE[0] * tO[1] - tE[1] * tO[0]);
        // E's end: its last vertex on J's side (the least t), the facing border's mean cut there across the border (cJ)
        const tE0 = ks.length ? ks[0][0] : 0; const fE = ks.length ? vPos(E, ks[0][1]) : lkFoot(E, qE); const nR = right ? [tE[1], -tE[0]] : [-tE[1], tE[0]];
        const fwJ = Math.max(uLkF * sc[1] * Math.max(sinX, 0.2), 2 * uAA); let cJ = 0, dJ = 0;
        for (const offJ of [uH - uW, uH - 0.5 * uW, uH]) {
          const dd = nearO(O, [fE[0] + nR[0] * offJ, fE[1] + nR[1] * offJ], ov.s, LO).d; const kJ = clamp((dd - uH - uLkG * sc[0]) / fwJ, 0, 1);
          cJ += (1 - kJ * kJ * (3 - 2 * kJ)) * ss(uH - uAA, uH + uAA, dd) / 3; dJ += dd / 3;
        }
        const aJ = ss(JA[0], JA[1], cJ) * (1 - ss(JA[2], JA[3], cJ));
        // K1604 s16: MC, does master's hard gate cut E's border on this side by O anywhere in this arm's window? Per kept
        // row inside the window (wm > 0): E's border points at the offsets MC_D from its vertex, O's nearest point within LO
        // of the crossing, the key E's key depth less d zt / h, and the cut lkCut gives there (sinX, wm, U's code)
        let mc = 0, mcBest = -1e9, mcN = 0;
        {
          const zK = uZt / uH; const EV: any = ev;
          for (const r of rows) {
            if (r.t > tEnd + 0.3 || r.nk < 0) continue;
            const wmR = clamp(tEnd - r.t, -0.3, 1); if (wmR <= MC_W) continue;
            const kk = r.k; const tk = lkTanS(E, [kk, 0]); const nn = right ? [tk[1], -tk[0]] : [-tk[1], tk[0]]; const f = vPos(E, kk);
            const zE = EV.depth(E, vArc(E, kk));
            for (const dd of MC_D) {
              const pp = [f[0] + nn[0] * dd, f[1] + nn[1] * dd]; const N = nearO(O, pp, ov.s, LO); if (N.k < 0) continue;
              const ex = EV.depth(O, N.arc) - (zE - dd * zK) - uZt; const cut = lkCut(N.d, sinX, 1, wmR, 2 * uAA, MC_SC ? [1, 1] : sc);
              if (cut > MC_TH) { mcN++; mcBest = Math.max(mcBest, ex); if (ex > MC_E) mc = 1; }
            }
          }
        }
        let nEnt = 0; const M = INH.get(E) ?? new Map<number, InhE[]>(); INH.set(E, M);
        for (const r of rows) {
          if (r.t > tEnd + 0.3 || r.nk < 0) continue;
          const wm = clamp(tEnd - r.t, -0.3, 1); const L0 = M.get(r.k) ?? []; M.set(r.k, L0);
          L0.push({ o: O, right, wm, nk: gapIdx(O, r.nk), scan, sc, sx: sinX, x: xi, jn: ji, t: r.t, jt: aJ * (1 - ss(tE0, tE0 + LJ, r.t)), mc } as any); nEnt++;
        }
        BAKE.items.push({ x: xi, jn: ji, O, U, E, endS: e.s, endDir: e.dir, ds: +ds.toFixed(3), side: right ? "R" : "L", tLast: +tLast.toFixed(3), tEnd: +tEnd.toFixed(3),
          entries: nEnt, mc, mcBest: +mcBest.toFixed(4), mcN, uCode: uc ? { pk: uc.pk, t: +uc.t.toFixed(3) } : null, code0, sinX: +sinX.toFixed(3), sinE: +sinE.toFixed(3), parallel: sinE < 0.5, dJ: +dJ.toFixed(4), cJ: +cJ.toFixed(4), aJ: +aJ.toFixed(4), tE0: +tE0.toFixed(3), Jpos: [+fE[0].toFixed(3), +fE[1].toFixed(3)] });
      }
    });
  });
  let nv = 0, nE = 0, gt1 = 0, gt2 = 0, ownPlus = 0;
  for (const [E, M] of INH) for (const [k, L0] of M) {
    nv++; nE += L0.length; const os = new Set(L0.filter((q) => q.wm > -2 * uAA).map((q) => q.o)); if (os.size > 1) gt1++; if (os.size > 2) gt2++;
    const H = LKH[E]; if (H && H[2] >= 1) { const v = GW4(H[1] + clamp(gapIdx(E, k), 0, H[2] - 1)); if (v[0] > -2 * uAA && v[1] >= 0 && !os.has(Math.trunc(v[1] + 1e-6)) && os.size >= 1) ownPlus++; }
    BAKE.vpos ??= []; BAKE.vpos.push(vPos(E, k));
  }
  BAKE.xpos = XS.map((x: any) => { const un = x.over === "a" ? x.b : x.a, ov = x.over === "a" ? x.a : x.b; const fU = lkFoot(un.chain, lookQs(un.chain, un.s)), fO = lkFoot(ov.chain, lookQs(ov.chain, ov.s)); return [fU[0], fU[1], len(fU[0] - fO[0], fU[1] - fO[1])]; });
  Object.assign(BAKE, { chains: INH.size, vertices: nv, entries: nE, vertsMoreThanOneOver: gt1, vertsMoreThanTwoOvers: gt2, vertsOwnOtherPlusInh: ownPlus,
    crossingsInheriting: new Set(BAKE.items.map((q: any) => q.x)).size, arms: BAKE.items.length, code0: BAKE.items.filter((q: any) => q.code0).length,
    noUCode: BAKE.items.filter((q: any) => !q.uCode).length, parallel: BAKE.items.filter((q: any) => q.parallel).length });
}
// the inherited entries at a pixel on chain c (its border side), interpolated like lkWinM / lkGwSlot
// K10_ISX (default 1): an inherited cut fades at the CROSSING's angle (U vs O), so E's cut edge is U's own edge line, parallel to O
// K10_ISX 0: E's own angle; 1 (default, scored best): the crossing's angle; 2: E's own angle, margin extended by IM of U's fade (E's end sits on U's gap's mid-fade line, parallel to O, sharp)
const ISXM = +(process.env.K10_ISX ?? 1); const ISX = ISXM === 1; const IM = +(process.env.K10_IM ?? 0.5);
// ISX 3: inside E's inherited window the facing border is cut whole (only O's own body, d < h, and d > IMX are spared); the window's arc end gives E a clean end across E
const IMX = +(process.env.K10_IMX ?? (uH + uLkG + uLkF + uW + 2 * uAA));
const inhCut3 = (d: number, wm: number, exg: number, pxw: number) => { const f = clamp(wm / Math.max(0.5 * uLkF, pxw), 0, 1); return ss(uH - uAA, uH + uAA, d) * (1 - ss(IMX - uAA, IMX + uAA, d)) * f * f * (3 - 2 * f) * exg; };
const inhSc = (e: any) => ISXM === 2 ? [e.sc[0] + IM * uLkF * e.sc[1] * Math.max(e.sx, 0.2) / uLkG, e.sc[1]] : e.sc;
const FR = +(process.env.K10_FR ?? 0.12);
// K10_SMIN: the floor on E's own angle in the ISX 0/2 inherited fade (lkCut floors it at 0.2); a wider fade softens the sharp taper's tip
const SMIN = +(process.env.K10_SMIN ?? 0.2);
// K1604 s14: the inherited cut's soft depth gate (0 = s11's hard gate): the cut ramps over DZ of the over's depth above key + zt
// K14_LZ > 0: instead, over LZ of the over's ARC past the gate (the depth above the gate over the depth's slope there, +-DS)
const DZ = +(process.env.K14_DZ ?? 0); const LZ = +(process.env.K14_LZ ?? 0.2); const DS = +(process.env.K14_DS ?? 0.04); const SIDE = process.env.K14_SIDE ?? "on"; const NS = +(process.env.K14_NS ?? 4); const EZ = +(process.env.K14_EZ ?? 0);
const jFold = (c: number, d: number, e: any, pxw: number): number => MODE === "s14" && e.jt > 0 ? 1 - (1 - c) * (1 - e.jt * ss(uH - uAA, uH + uAA, d) * clamp(e.wm / pxw + 0.5, 0, 1)) : c;
let RZB = -1; let RZD = 0;
const G16 = +(process.env.K16_G ?? 0), M16 = +(process.env.K16_M ?? 0), G16X = process.env.K16_X === "1";
const rzOf = (z: number, key: number, o = -1, sN = 0): number => {
  RZB = -1; RZD = 0;
  if (MODE !== "s14") return z > key + uZt ? 1 : 0;
  const e = z - key - uZt;
  if (SIDE === "arc") { // the on side as before; past the gate the cut tapers by the arc distance (along O) to where O is above again
    if (e > 0) return 1; if (LZ <= 0 || o < 0) return 0;
    const off = z - ev.depth(o, sN); let best = LZ; const st = LZ / NS;
    for (const dir of [-1, 1]) {
      let pe = e;
      for (let k = 1; k <= NS; k++) {
        const ek = ev.depth(o, sN + dir * k * st) + off - key - uZt;
        if (ek > 0) { const b = (k - 1 + pe / (pe - ek)) * st; if (b < best) { best = b; RZD = dir; } break; }
        pe = ek;
      }
    }
    RZB = best; return (1 - ss(0, LZ, best)) * (EZ > 0 ? 1 - ss(0.5 * EZ, EZ, -e) : 1);
  }
  if (SIDE === "above") { // s14c (0f2a01877): below the gate no cut; above it, by the arc to O's nearest fall back to the key
    if (e <= 0) return 0; if (LZ <= 0 || o < 0) return 1;
    const off = z - ev.depth(o, sN); let best = LZ; const st = LZ / NS;
    for (const dir of [-1, 1]) {
      let pe = e;
      for (let k = 1; k <= NS; k++) {
        const ek = ev.depth(o, sN + dir * k * st) + off - key - uZt;
        if (!(ek > 0)) { best = Math.min(best, (k - 1 + pe / (pe - ek)) * st); break; }
        pe = ek;
      }
    }
    if (process.env.K14_TRACE) console.error("rz", o, sN.toFixed(4), e.toFixed(4), best.toFixed(4), ss(0, LZ, best).toFixed(3));
    return ss(0, LZ, best);
  }
  if (SIDE === "off") { // the on side as before; past the gate the cut tapers over LZ of O's arc
    if (e > 0) return 1; if (LZ <= 0 || o < 0) return 0;
    const sl = Math.abs(ev.depth(o, sN + DS) - ev.depth(o, sN - DS)) / (2 * DS);
    return 1 - ss(0, LZ, -e / Math.max(sl, 1e-3));
  }
  if (e <= 0) return 0;
  if (DZ > 0) return ss(0, DZ, e);
  if (LZ <= 0 || o < 0) return 1;
  const sl = Math.abs(ev.depth(o, sN + DS) - ev.depth(o, sN - DS)) / (2 * DS);
  return ss(0, LZ, e / Math.max(sl, 1e-3));
};
function inhAt(c: number, q: number[], p: number[], tu: number[]): Map<number, any> | null {
  const M = INH.get(c); if (!M) return null; const k = Math.trunc(q[0]), u = q[1];
  const Aa = M.get(k), Bb = M.get(k + 1); if (!Aa && !Bb) return null;
  const fU = lkFoot(c, q); const right = (tu[0] * (p[1] - fU[1]) - tu[1] * (p[0] - fU[0])) < 0;
  const out = new Map<number, any>(); const os = new Set([...(Aa ?? []).map((e) => e.o), ...(Bb ?? []).map((e) => e.o)]);
  for (const o of os) {
    const ea = Aa?.find((e) => e.o === o && e.right === right), eb = Bb?.find((e) => e.o === o && e.right === right); if (!ea && !eb) continue;
    const wa = ea ? ea.wm : -64, wb = eb ? eb.wm : -64; const P = ((u < 0.5 && ea) || !eb ? ea : eb)!;
    const ja = ea ? ea.jt : 0, jb = eb ? eb.jt : 0; out.set(o, { mc: (P as any).mc, wm: wa + (wb - wa) * u, jt: ja + (jb - ja) * u, nk: P.nk, scan: P.scan, sc: P.sc, sx: P.sx, x: P.x, t: (ea ? ea.t : eb!.t) * (1 - u) + (eb ? eb.t : ea!.t) * u });
  }
  return out.size ? out : null;
}
// --- lkGap, mirrored; ctx = the label state (lkCs, lkKib, lkJb, lkSb), kn = the cell's corner count (CE.w)
function lkGap(key: number, p: number[], qU: number[], cU: number, ctx: any, tr: any): number[] {
  let g = 0, gA = 0;
  const tu = lkTanS(cU, qU); const wm = lkWinM(cU, qU); const pxw = 2 * uAA;
  const jn = MODE !== "master" && ctx.kn > 0; const fJ = jn ? lkFoot(cU, qU) : [0, 0];
  const sl = wm > -pxw ? lkGwSlot(cU, qU) : [-1, 0, 0];
  let sc = [1, 1], scA = [1, 1], jf = false, fo = false; let pk = -1, pkR = -1;
  if (sl[0] >= 0) {
    pk = Math.trunc(fract(sl[2]) * 1024 + 0.5); pkR = Math.trunc(fract(sl[0]) * 4096 + 0.5);
    fo = pkR >= 1024; pkR -= fo ? 1024 : 0;
    if (pkR !== pk) { const fU = lkFoot(cU, qU); if ((tu[0] * (p[1] - fU[1]) - tu[1] * (p[0] - fU[0])) < 0) pk = pkR; }
    if (lkTw >= 1) fo = false;
    jf = pk === 0;
    sc = jf ? [uLkG > 0 ? -pxw / uLkG : 0, 0.3] : [(pk - Math.trunc(pk / 32) * 32) / 31, Math.trunc(pk / 32) / 31];
    scA = jf ? [0.5, 0.45] : sc;
    if (lkTw > 0) { sc = [sc[0] + (1 - sc[0]) * lkTw, sc[1] + (1 - sc[1]) * lkTw]; scA = [scA[0] + (1 - scA[0]) * lkTw, scA[1] + (1 - scA[1]) * lkTw]; if (lkTw >= 1) jf = false; }
  }
  const aU = lkArc(cU, qU); const sx = 2 * uH + uLkG + uLkF + GAP_EXIT_PAD;
  const cS = sl[0] >= 0 ? Math.trunc(sl[0] + 0.5) : -1;
  let g0 = 0;
  const cSelf = ctx.lkCs >= 0 && ctx.lkCs === cU; let cPer = 0;
  if (cSelf) { const c0 = C0(cU); if (c0[2] > 0.5) cPer = VV(Math.trunc(c0[0]) + Math.trunc(c0[1]) - 1)[2]; }
  let oC = -1, oKey = key;
  if (ctx.lkKib >= 0 && ctx.lkJb < 0) {
    const oK3 = F(O.k + 6 * ctx.lkKib + 3), oK4 = F(O.k + 6 * ctx.lkKib + 4);
    const oIsA = cU === Math.trunc(oK3[0]) && ctx.lkSb === oK3[2]; oC = oIsA ? Math.trunc(oK3[1]) : Math.trunc(oK3[0]);
    oKey = Math.max(key, (oIsA ? oK4[1] : oK4[0]) - uZt);
  }
  const inh = (MODE === "inh" || MODE === "inhw" || MODE === "s14") ? inhAt(cU, qU, p, tu) : null; const inhUsed = new Set<number>();
  if (tr) Object.assign(tr, { cU, key: key, aU, qU: [...qU], tu, wm, pxw, sl: [...sl], cS, pk, pkR, jf, fo, sc, scA, cSelf, oC, oKey, jn, lkBs, lkTw, inh: inh ? Object.fromEntries(inh) : null, cand: [] as any[] });
  for (let j = 0; j < ev.np; j++) {
    const cj0: any = tr ? { j, c: ev.pc[j], s: +ev.ps[j].toFixed(3), d: +ev.pd[j].toFixed(4), pkey: +ev.pkey[j].toFixed(4) } : null;
    if (tr) tr.cand.push(cj0);
    if (!(ev.pkey[j] > key + uZt)) { if (cj0) cj0.skip = "key <= key + zt"; continue; }
    const qO = lookQ(j, p);
    if (cSelf && ev.pc[j] === cU) { let da = lkArc(cU, qO) - aU; if (cPer > 0) da -= cPer * Math.floor(da / cPer + 0.5); if (Math.abs(da) < sx) { if (cj0) cj0.skip = "corner self (da " + da.toFixed(3) + ")"; continue; } }
    if (ev.pc[j] === oC && !(ev.pkey[j] > oKey + uZt)) { if (cj0) cj0.skip = "corner's other arm below oKey"; continue; }
    const to = lkTanS(ev.pc[j], qO); const sinT = Math.abs(tu[0] * to[1] - tu[1] * to[0]); const exg = 1;
    let wj = wm, pj = false; const ptr: any = tr ? {} : null;
    if (MODE === "s8a" && jn && ev.pd[j] < uH + uLkG + uLkF + 2 * uAA && ev.pc[j] !== cU) { pj = lkPass(cU, aU, fJ, tu, lkFoot(ev.pc[j], qO), to, ptr); if (pj) wj = 1e3; }
    if (MODE === "pW" && jn) { pj = true; wj = 1e3; }
    const cj = lkCut(ev.pd[j], sinT, exg, wj, pxw, scA);
    const noWide = MODE === "rule" || MODE === "inh" || MODE === "s14";
    const wide = MODE === "s8a" ? (cS < 0 || (pj && ev.pc[j] !== cS)) : noWide ? false : cS < 0;
    let br = "";
    if (wide) { gA = Math.max(gA, cj); g = Math.max(g, cj); br = cS < 0 ? "cS<0: every higher piece cuts" : "s8a pass lifts: not the slot's over, cuts"; }
    else if (ev.pc[j] === cS) { const cO = jf ? lkCut(ev.pd[j], sinT, exg, wj, pxw, sc) : cj; g = Math.max(g, cO); g0 = Math.max(g0, cj); gA = Math.max(gA, cj); br = "slot's over cS: cuts (outline " + cO.toFixed(3) + ")"; }
    else if (inh && inh.has(ev.pc[j])) { const e = inh.get(ev.pc[j]); const cI = jFold(ISXM === 3 ? inhCut3(ev.pd[j], e.wm, exg, pxw) : lkCut(ev.pd[j], ISX ? e.sx : Math.max(sinT, SMIN), exg, e.wm, pxw, inhSc(e)), ev.pd[j], e, pxw) * rzOf(ev.pkey[j], key, ev.pc[j], lkArc(ev.pc[j], qO)); g = Math.max(g, cI); gA = Math.max(gA, cI); inhUsed.add(ev.pc[j]); br = "inherited window (x" + e.x + ", wm " + e.wm.toFixed(3) + "): cuts " + cI.toFixed(3); }
    else br = cS < 0 ? "no window naming " + ev.pc[j] + ": no cut" : "inside a window, not the slot's over " + cS + ": no cut";
    if (cj0) Object.assign(cj0, { qO: [qO[0], +qO[1].toFixed(3)], sinT: +sinT.toFixed(3), wj: +wj.toFixed(3), cut: +cj.toFixed(4), branch: br, pass: MODE === "s8a" ? (jn && ev.pd[j] < uH + uLkG + uLkF + 2 * uAA && ev.pc[j] !== cU ? { pj, ...ptr } : "not tested") : undefined });
  }
  let far: any = null;
  if (wm > -pxw && g < 0.999 && sl[0] >= 0) {
    const cO = Math.trunc(sl[0] + 0.5); const N = lkNearOn(cO, sl[1], sl[2], p, cO === cU ? aU : -1, sx);
    let nOk = true;
    if (cO === oC && N[1] >= 0) { const sN = lkArc(cO, [N[1], N[2]]); nOk = ev.depth(cO, sN) - N[0] * uZt / uH > oKey + uZt; }
    far = { cO, d: +N[0].toFixed(4), seg: N[1], nOk };
    if (N[1] >= 0 && nOk) {
      const to = lkTanS(cO, [N[1], N[2]]); const sinT = Math.abs(tu[0] * to[1] - tu[1] * to[0]);
      const cN = lkCut(N[0], sinT, 1, wm, pxw, scA);
      if (!fo) g = Math.max(g, jf ? lkCut(N[0], sinT, 1, wm, pxw, sc) : cN);
      if (gA < 0.999 && g0 < 0.999) gA = Math.max(gA, cN);
      Object.assign(far, { sinT: +sinT.toFixed(3), cut: +cN.toFixed(4), used: !fo });
    }
  } else far = wm <= -pxw ? "skipped: wm <= -pxw (no window)" : g >= 0.999 ? "skipped: g >= 0.999" : "skipped: no slot (sl.x < 0)";
  // the inherited windows' far terms (one per named over, as the own slot's)
  const farI: any[] = [];
  if (inh) for (const [o, e] of inh) {
    if (g >= 0.999 || e.wm <= -pxw || o === cS) continue;
    const N = lkNearOn(o, e.nk, e.scan, p, o === cU ? aU : -1, sx); let nOk = true;
    if (o === oC && N[1] >= 0) { const sN = lkArc(o, [N[1], N[2]]); nOk = ev.depth(o, sN) - N[0] * uZt / uH > oKey + uZt; }
    // the over must be above this pixel there (the depth test the candidate loop applies)
    let rz = 1; const nOk0 = nOk; let eG = NaN, bG = -1; if (N[1] >= 0 && nOk) { const sN = lkArc(o, [N[1], N[2]]); eG = ev.depth(o, sN) - key - uZt; rz = rzOf(ev.depth(o, sN), key, o, sN); bG = RZB; nOk = rz > 0; }
    let g16: any = null;
    if (N[1] >= 0 && nOk0 && eG <= 0 && RZB >= 0 && RZD !== 0) {
      const tO = lkTanS(o, [N[1], N[2]]); const sN = lkArc(o, [N[1], N[2]]);
      const pL = [p[0] + RZD * RZB * tO[0], p[1] + RZD * RZB * tO[1]];
      const a = posAt(o, sN), b = posAt(o, sN + RZD * RZB); const pX = a && b ? [p[0] + b[0] - a[0], p[1] + b[1] - a[1]] : pL;
      const sE = gapIdx(cU, Math.trunc(qU[0]));
      const dEp = lkNearOn(cU, sE, 6, p, -1, sx)[0], dEq = lkNearOn(cU, sE, 6, pL, -1, sx)[0], dEx = lkNearOn(cU, sE, 6, pX, -1, sx)[0];
      const gv = 1 - ss(uH + M16 - uAA, uH + M16 + uAA, G16X ? dEx : dEq);
      const fP = lkNearOn(cU, sE, 6, p, -1, sx), fX = lkNearOn(cU, sE, 6, pX, -1, sx);
      const kP = fP[1] >= 0 ? ev.depth(cU, lkArc(cU, [fP[1], fP[2]])) : NaN, kX = fX[1] >= 0 ? ev.depth(cU, lkArc(cU, [fX[1], fX[2]])) : NaN;
      const NX = lkNearOn(o, e.nk, e.scan + 4, pX, -1, sx); const zX = NX[1] >= 0 ? ev.depth(o, lkArc(o, [NX[1], NX[2]])) : NaN;
      const pr: any[] = [];
      for (const dl of [0.05, 0.1, 0.2, 0.3]) {
        const sq = sN + RZD * (RZB + dl); const bq = posAt(o, sq); const q = a && bq ? [p[0] + bq[0] - a[0], p[1] + bq[1] - a[1]] : [p[0] + RZD * (RZB + dl) * tO[0], p[1] + RZD * (RZB + dl) * tO[1]];
        const fq = lkNearOn(cU, sE, 8, q, -1, sx); const kq = fq[1] >= 0 ? ev.depth(cU, lkArc(cU, [fq[1], fq[2]])) : NaN; const zq = ev.depth(o, sq);
        pr.push([dl, +fq[0].toFixed(4), +(zq - (kq - fq[0] * uZt / uH) - uZt).toFixed(4)]);
      }
      g16 = { pr, dir: RZD, dEp: +dEp.toFixed(4), dEq: +dEq.toFixed(4), dEx: +dEx.toFixed(4), gv: +gv.toFixed(4), kP: +kP.toFixed(4), kX: +kX.toFixed(4), zX: +zX.toFixed(4), dOp: +N[0].toFixed(4), dOx: +NX[0].toFixed(4), eX: +(zX - kX - uZt).toFixed(4), eK: +(zX - key - uZt).toFixed(4), pX: [+pX[0].toFixed(4), +pX[1].toFixed(4)], qx: Math.floor(pX[0] * A[0] + A[4]), qy: Math.floor(pX[1] * A[3] + A[5]) };
      if (G16 === 1) { rz *= gv; nOk = rz > 0; }
    }
    // K1604 s16 MC guard (K16_G 2): version 1's taper only on a window where master's hard gate cuts somewhere
    if (G16 === 2 && N[1] >= 0 && nOk0 && eG <= 0 && !e.mc) { rz = 0; nOk = false; }
    if (N[1] >= 0 && nOk0) {
      const to = lkTanS(o, [N[1], N[2]]); const sinT = Math.abs(tu[0] * to[1] - tu[1] * to[0]);
      const c0 = jFold(ISXM === 3 ? inhCut3(N[0], e.wm, 1, pxw) : lkCut(N[0], ISX ? e.sx : Math.max(sinT, SMIN), 1, e.wm, pxw, inhSc(e)), N[0], e, pxw);
      const cN = nOk ? c0 * rz : 0; g = Math.max(g, cN); if (gA < 0.999) gA = Math.max(gA, cN);
      farI.push({ o, mc: e.mc ? 1 : 0, x: e.x, dEO: +lkNearOn(o, e.nk, e.scan, lkFoot(cU, qU), -1, sx)[0].toFixed(3), dE: +len(p[0] - lkFoot(cU, qU)[0], p[1] - lkFoot(cU, qU)[1]).toFixed(3), sT: +sinT.toFixed(3), rt: e.right ? 1 : 0, sX: (() => { const X: any = (scene as any).crossings?.[e.x]; return X ? +(X.over === 'a' ? X.a.s : X.b.s).toFixed(3) : null; })(), uX: (() => { const X: any = (scene as any).crossings?.[e.x]; return X ? (X.over === 'a' ? X.b.chain : X.a.chain) : null; })(), t: e.t, wmI: +e.wm.toFixed(3), d: +N[0].toFixed(4), cut: +cN.toFixed(4), cut0: +c0.toFixed(4), rz: +rz.toFixed(4), e: +eG.toFixed(4), best: +bG.toFixed(4), g16, sN: +lkArc(o, [N[1], N[2]]).toFixed(3), zN: +ev.depth(o, lkArc(o, [N[1], N[2]])).toFixed(4), key: +key.toFixed(4) });
    } else if (!(N[1] >= 0 && nOk0)) farI.push({ o, x: e.x, d: +N[0].toFixed(4), nOk, seg: N[1], sN: N[1] >= 0 ? +lkArc(o, [N[1], N[2]]).toFixed(3) : null, zN: N[1] >= 0 ? +ev.depth(o, lkArc(o, [N[1], N[2]])).toFixed(4) : null, key: +key.toFixed(4) });
  }
  if (tr) { tr.far = far; tr.farI = farI; tr.g = g; tr.gA = gA; }
  return [g, gA];
}
const wx = (px: number) => (px + 0.5 - A[4]) / A[0], wy = (py: number) => (py + 0.5 - A[5]) / A[3];
// one pixel, the look's output site (labels; ball rerun; fringe)
function pixel(px: number, py: number, trace: boolean): any {
  const p = [wx(px), wy(py)]; const o = ev.eval(p[0], p[1]);
  const ink0 = o.ink; const lab = o.chain; const kn = T.cellKN[ev.cellI] ?? 0;
  const R: any = { px, py, wx: +p[0].toFixed(4), wy: +p[1].toFixed(4), ink0: +ink0.toFixed(3), lab, labS: +o.s.toFixed(3), winKind: o.winKind, winA: o.winA, kn, np: ev.np };
  let lkJb = -2, lkSb = 0, lkKb = BIG, lkKib = -1, lkCs = -1;
  if (lab >= 0) {
    if (ev.bOwn) { lkJb = -1; lkSb = T.kSa[ev.bThru]; lkKb = BIG; lkKib = -1; R.labelKind = `fan own (through corner k${ev.bThru}): lkKb = BIG, lkGap not called`; }
    else if (ev.bJ >= 0) { lkJb = ev.bJ; lkKb = ev.bKey; R.labelKind = `piece j${ev.bJ} (chain ${ev.pc[ev.bJ]} s ${ev.ps[ev.bJ].toFixed(3)} d ${ev.pd[ev.bJ].toFixed(4)})`; }
    else { lkJb = -1; lkSb = o.s; lkKb = ev.bKey; lkKib = ev.bK; lkCs = lab; R.labelKind = `corner k${ev.bK} (arms ${T.kCa[ev.bK]}@${T.kSa[ev.bK].toFixed(3)} / ${T.kCb[ev.bK]}@${T.kSb[ev.bK].toFixed(3)}, junction ${T.kJ[ev.bK]})`; }
  }
  let g = [0, 0]; let ink = ink0;
  if (lab >= 0) {
    const lq = lkJb >= 0 ? lookQ(lkJb, p) : lookQs(lab, lkSb);
    R.lq = [lq[0], +lq[1].toFixed(3)]; R.labArc = +lkArc(lab, lq).toFixed(3);
    if (lkKb < BIG) {
      R.key = +lkKb.toFixed(4);
      const ctx = { lkCs, lkKib, lkJb, lkSb, kn };
      const t1: any = trace ? {} : null;
      g = lkGap(lkKb, p, lq, lab, ctx, t1);
      const b2 = lkBall(p, lab, lkArc(lab, lq)); R.ball = b2;
      if (b2[1] > 0 || ((g[0] > 0 || g[1] > 0) && b2[0] < 1)) { lkBs = b2[0]; lkTw = b2[1]; const t2: any = trace ? {} : null; g = lkGap(lkKb, p, lq, lab, ctx, t2); lkBs = 1; lkTw = 0; R.gapRerun = t2; R.gapFirst = t1; }
      else R.gap = t1;
    }
    ink = ink0 * (1 - g[0]);
  } else if (ink0 > 0) {
    let jU = -1, kU = BIG; for (let j = 0; j < ev.np; j++) if (ev.pd[j] < uH + uAA && ev.pkey[j] < kU) { kU = ev.pkey[j]; jU = j; }
    // K10_FR: a fillet / corner pixel (ink, no piece within h + aa) takes the gap of the lowest piece within h + FR (inherited modes only)
    if (jU < 0 && FR > 0 && (MODE === "inh" || MODE === "inhw" || MODE === "s14")) for (let j = 0; j < ev.np; j++) if (ev.pd[j] < uH + FR && ev.pkey[j] < kU) { kU = ev.pkey[j]; jU = j; }
    R.labelKind = "no label (AA fringe): lkFringe, lowest covering piece " + jU; if (trace) R.fr = Array.from({ length: ev.np }, (_, j) => [ev.pc[j], +ev.pd[j].toFixed(4), +ev.pkey[j].toFixed(3)]);
    if (jU >= 0) {
      const fq = lookQ(jU, p); const t1: any = trace ? {} : null;
      g = lkGap(kU, p, fq, ev.pc[jU], { lkCs: -1, lkKib: -1, lkJb: -2, lkSb: 0, kn }, t1); R.gap = t1;
      if (g[1] > 0) { let aT = 0; for (let j = 0; j < ev.np; j++) if (ev.pkey[j] > kU + uZt) aT = Math.max(aT, ss(-uAA, uAA, uH - ev.pd[j])); ink = ink0 * (1 - g[0] * (1 - aT)); }
    }
  } else R.labelKind = "paper";
  R.g = [+g[0].toFixed(4), +g[1].toFixed(4)]; R.ink = +ink.toFixed(3);
  return R;
}
if (argv[3] === "--win") {
  const cx = +argv[4], cy = +argv[5], hf = +argv[6], out = argv[7];
  const W2 = 2 * hf + 1; const ink = new Float32Array(W2 * W2), ink0 = new Float32Array(W2 * W2), g = new Float32Array(W2 * W2), lab = new Int32Array(W2 * W2), lk = new Int8Array(W2 * W2), ls = new Float32Array(W2 * W2);
  for (let y = 0; y < W2; y++) for (let x = 0; x < W2; x++) {
    const r = pixel(cx - hf + x, cy - hf + y, false); const i = y * W2 + x;
    ink[i] = r.ink; ink0[i] = r.ink0; g[i] = r.g[0]; lab[i] = r.lab; ls[i] = r.labS;
    lk[i] = !r.labelKind || r.labelKind === "paper" ? 0 : r.labelKind.startsWith("piece") ? 1 : r.labelKind.startsWith("corner") ? 2 : r.labelKind.startsWith("fan") ? 3 : 4;
  }
  writeFileSync(out, JSON.stringify({ cx, cy, hf, mode: MODE, ink: Array.from(ink), ink0: Array.from(ink0), g: Array.from(g), lab: Array.from(lab), labS: Array.from(ls), kind: Array.from(lk) }));
  console.log("wrote", out);
} else if (argv[3] === "--bake") {
  writeFileSync(argv[4], JSON.stringify(BAKE, null, 1)); const { items, skipped, vpos, xpos, ...rest } = BAKE; console.log(JSON.stringify(rest));
} else if (argv[3] === "--batch") {
  // --batch pix.bin out.bin : pix.bin = Int32 (x, y) pairs; out.bin = Float32 per pixel [ink0, ink(mode 1), ink(mode 2), ...]
  const pb = readFileSync(argv[4]); const P32 = new Int32Array(pb.buffer, pb.byteOffset, pb.byteLength >> 2); const n = P32.length >> 1;
  const ms = MODE0.split(","); const out = new Float32Array(n * (1 + ms.length)); const t0 = Date.now();
  for (let i = 0; i < n; i++) {
    for (let m = 0; m < ms.length; m++) { MODE = ms[m]; const r = pixel(P32[2 * i], P32[2 * i + 1], false); if (m === 0) out[i * (1 + ms.length)] = r.ink0; out[i * (1 + ms.length) + 1 + m] = r.ink; if (r.ink0 === 0) { for (let mm = m + 1; mm < ms.length; mm++) out[i * (1 + ms.length) + 1 + mm] = 0; break; } }
  }
  writeFileSync(argv[5], Buffer.from(out.buffer)); writeFileSync(argv[5] + ".bake.json", JSON.stringify(BAKE, null, 1));
  console.log("batch", n, "px", ms.join(","), ((Date.now() - t0) / 1000).toFixed(1), "s");
} else if (argv[3] === "--diag") {
  // K1604 s14: per pixel of a window: ink0, ink, g, label chain and kind, the label's arc, own window wm, slot cS, the inherited entries (o: wm), branch of the max cut
  const cx = +argv[4], cy = +argv[5], hf = +argv[6], out = argv[7]; const rows: any[] = [];
  for (let y = cy - hf; y <= cy + hf; y++) for (let x = cx - hf; x <= cx + hf; x++) {
    const r = pixel(x, y, true); const G1 = r.gapRerun ?? r.gap;
    rows.push({ x, y, ink0: r.ink0, ink: r.ink, g: r.g, lab: r.lab, kind: r.labelKind, labArc: r.labArc, lq: r.lq, wm: G1 ? +(+G1.wm).toFixed(3) : null, cS: G1 ? G1.cS : null, inh: G1 && G1.inh ? Object.fromEntries(Object.entries(G1.inh).map(([o, e]: any) => [o, +e.wm.toFixed(3)])) : null,
      cuts: G1 ? G1.cand.filter((c: any) => c.cut > 0.001).map((c: any) => [c.c, c.d, c.cut, (c.branch || '').slice(0, 40)]) : null, far: G1 ? G1.far : null, farI: G1 ? G1.farI : null });
  }
  writeFileSync(out, JSON.stringify({ cx, cy, hf, mode: MODE, uH, uAA, uZt, rows })); console.log("wrote", out);
} else {
  for (const pt of argv.slice(3)) { const [px, py] = pt.split(":").map(Number); console.log(JSON.stringify(pixel(px, py, true), null, 1)); }
}
if (process.env.K10_CONST) console.log("H", uH, "W", uW, "G", uLkG, "F", uLkF, "aa", uAA, "zt", uZt, "fh", fh, "jointClear", L.gfJointClear(fh, G.FILLET_REACH_PER_HALF, G.cuspRadius, gapM), "FR", G.FILLET_REACH_PER_HALF, "cusp", G.cuspRadius);
process.exit(0);
