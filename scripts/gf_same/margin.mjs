// K1805 s5b item 3: every integer-lane mismatch (cj.w, half.w) between two captures of each scene/pose, inside
// the comparison rect cmp.mjs used, with the float64 evaluator's state there: how far the deciding float input sits
// from its threshold. cmp.mjs's BAR=eps reads its margin.tsv (run cmp.mjs once first: the rect comes from it).
//   node scripts/gf_same/margin.mjs <runDir> <bundle.mjs> <outDir> [tagA=gl] [tagB=wg] [scene_pose ...]
//   <bundle.mjs>: ref.mjs's bundle of the build's eval.ts (<runDir>/../gfeval-src-<sha>-look.mjs). env POS=0 skips
//   the positional search.
// The rect comes from <runDir>/cmp_<tagA>_<tagB>/summary.json (outside it half.w is cleared on one side).
// Per mismatch it writes (margin.tsv):
//   - both captures' decoded records (cj.w: up to three (configuration mask, entry, M); half.w: kind, lkJb, ha, label);
//   - f64's records at the pixel centre: pass C's carry() rebuilt from GfEval's own state after each configuration's
//     layers() (entries in layers()'s order, D as carry() takes it, M = max of cutJoin over the corners carry() tries
//     and vtx), and f64's label (o.chain);
//   - the GATE margin of each differing cj record: its presence is AND(D + aa > 0, M > 0) and M > 0 is an OR over
//     cutJoin's (corner, member) terms and vtx's (piece, piece) terms, each an AND of eval.ts's gates. Every gate whose
//     input is a distance is a signed clause in world units (positive = passes); AND takes the min (or, when it fails,
//     minus the largest failing clause), OR the max (or minus the smallest). |margin| is how far the deciding inputs
//     must move to flip the record; the clause named is the deciding one. Gates with no distance (det > 1e-6, piece
//     ends, outlineBur's value) count as +-Infinity and are named when they decide. When two configurations' records
//     merge or not (same keys, M bits differ), the margin is f64's |M(c) - M(c')|, dimensionless.
//   - for half.w: the nearest cover test |pd - h| over the pieces and |rho - kR| over the in-corners;
//   - the POSITIONAL margin: the smallest step of the pixel centre (16 directions, 1e-9 * 2^i world) that changes
//     f64's signature (the cj record set; the label). A gate input that does not move with p (vtx's V and cutJoin's P
//     are outline points) can sit on its threshold at every pixel of a region: there the positional margin is ~1e-9.
// Units: world, px (world * A[0]) and aa (world / T.aa).
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const [, , runDir, bundle, outDir, tA = "gl", tB = "wg", ...only] = process.argv;
const { GfEval } = await import(pathToFileURL(bundle).href);
mkdirSync(outDir, { recursive: true });
const u32 = new Uint32Array(1), f32 = new Float32Array(u32.buffer);
const asF = (u) => { u32[0] = u >>> 0; return f32[0]; };
const POS = process.env.POS !== "0";

const scenes = only.length ? only : [...new Set(readdirSync(runDir).filter((f) => /_tables\.json$/.test(f)).map((f) => f.replace(/_[a-z]+\d*_tables\.json$/, "")))];
const tablesOf = (sp) => readdirSync(runDir).find((f) => f.startsWith(`${sp}_`) && f.endsWith("_tables.json") && /^[a-z]+\d*$/.test(f.slice(sp.length + 1, -"_tables.json".length)));
const sumF = join(runDir, `cmp_${tA}_${tB}`, "summary.json");
const cmpSum = existsSync(sumF) ? JSON.parse(readFileSync(sumF, "utf8")) : [];

function loadTables(sp) {
  const jf = tablesOf(sp);
  const meta = JSON.parse(readFileSync(join(runDir, jf), "utf8"));
  const raw = gunzipSync(readFileSync(join(runDir, jf.replace(/\.json$/, ".bin.gz"))));
  const T = {};
  for (const [k, v] of Object.entries(meta.keys)) {
    if (v.t) { const C = globalThis[v.t]; const nb = v.n * C.BYTES_PER_ELEMENT; const ab = new ArrayBuffer(nb); new Uint8Array(ab).set(raw.subarray(v.off, v.off + nb)); T[k] = new C(ab); }
    else if ("num" in v) T[k] = Number(v.num); else if ("v" in v) T[k] = v.v;
  }
  return { T, meta, tag: jf };
}
function lane(sp, tag, role) {
  const j = JSON.parse(readFileSync(join(runDir, `${sp}_${tag}.json`), "utf8"));
  const m = j.files[role];
  const b = gunzipSync(readFileSync(join(runDir, `${sp}_${tag}_${role}.u32.gz`)));
  const d = new Uint32Array(b.buffer, b.byteOffset, b.byteLength / 4);
  const at = m.rows === "bottom-up" ? (x, y) => ((m.h - 1 - y) * m.w + x) * 4 : (x, y) => (y * m.w + x) * 4;
  return { d, w: m.w, h: m.h, at };
}
const cjRecs = (c) => { // [x, y, z, w] -> [{mask, e, M}], + lost flag
  const r = [];
  for (let n = 0; n < 3; n++) { const mt = (c[3] >>> (7 * n)) & 127; if (mt) r.push({ mask: mt & 7, e: mt >>> 3, M: asF(c[n]) }); }
  return { recs: r, lost: (c[3] >>> 31) === 1 };
};
const recStr = (o) => o.recs.map((r) => `m${r.mask}e${r.e}:${r.M.toPrecision(4)}`).join(" ") + (o.lost ? " LOST" : "") || "-";
const hw = (w) => (w === 0xffffffff ? "clear" : `k${w & 3} j${((w >>> 2) & 7) - 1} a${(w >>> 5) & 1} L${w >>> 6}`);

// signed-margin algebra: {v: world (positive = true), n: the deciding clause}
const C = (v, n) => ({ v, n });
const DISC = (b, n) => ({ v: b ? Infinity : -Infinity, n });
function AND(xs) {
  let lo = null, worst = null;
  for (const x of xs) { if (x.v < 0) { if (!worst || -x.v > -worst.v) worst = x; } else if (!lo || x.v < lo.v) lo = x; }
  return worst ?? lo ?? C(Infinity, "empty-and");
}
function OR(xs) {
  let hi = null, near = null;
  for (const x of xs) { if (x.v >= 0) { if (!hi || x.v > hi.v) hi = x; } else if (!near || x.v > near.v) near = x; }
  return hi ?? near ?? C(-Infinity, "empty-or");
}
const NOT = (x) => C(-x.v, `not(${x.n})`);
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function gates(ev, T) {
  const h = T.h, aa = T.aa, W = T.W;
  const sector = (k, x, y, tag) => {
    const rx = x - T.kCx[k], ry = y - T.kCy[k];
    const ax = T.kEax[k], ay = T.kEay[k], bx = T.kEbx[k], by = T.kEby[k];
    const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1;
    const c1 = (ax * ry - ay * rx) / la, c2 = (rx * by - ry * bx) / lb; const sg = ax * by - ay * bx >= 0 ? 1 : -1;
    return AND([C(sg * c1, `${tag} sector k${k} ray a`), C(sg * c2, `${tag} sector k${k} ray b`)]);
  };
  const arms = (k, x, y, tag) => { // outsideArms(k, -1, x, y)
    const xs = []; const lim = h - 2 * aa;
    for (const c of [T.kCa[k], T.kCb[k]]) for (let m = 0; m < ev.np; m++) if (ev.pc[m] === c) xs.push(C(Math.sqrt(ev.pieceD(m, x, y)) - lim, `${tag} k${k} arm piece ${m}`));
    return AND(xs);
  };
  const fill = (k, x, y, tag) => { // a corner fill k covering (x, y): rV in (R, Rmax), in sector, outside the arms
    const rV = Math.hypot(x - T.kCx[k], y - T.kCy[k]);
    return AND([C(rV - T.kR[k], `${tag} k${k} rV-R`), C(T.kRmax[k] - rV, `${tag} k${k} Rmax-rV`), sector(k, x, y, tag), arms(k, x, y, tag)]);
  };
  const unburied = (skip, S, x, y, tag, kSkip) => { // vb < 1
    const xs = [];
    for (let n = 0; n < ev.np; n++) if (!skip.includes(n) && ev.psurf[n] === S) xs.push(C(Math.sqrt(ev.pieceD(n, x, y)) - (h - 2 * aa), `${tag} buried by piece ${n}`));
    for (let i = 0; i < ev.nk; i++) { const k = ev.kk[i]; if (k !== kSkip && T.kG[k] === S) xs.push(NOT(fill(k, x, y, tag))); }
    return AND(xs);
  };
  const vtxTerms = (S, x, y) => {
    const out = [];
    for (let j = 0; j < ev.np; j++) {
      const Xj = ev.pd[j]; if (ev.psurf[j] !== S) continue;
      for (let m = j + 1; m < ev.np; m++) {
        const Xm = ev.pd[m]; if (ev.psurf[m] !== S) continue;
        const cl = [C(h + W + aa - Xj, `vtx X${j}`), C(h + W + aa - Xm, `vtx X${m}`)];
        if (!(Xj < h + W + aa && Xj > 1e-12 && Xm < h + W + aa && Xm > 1e-12)) { out.push(AND(cl)); continue; }
        const njx = (x - ev.pfx[j]) / Xj, njy = (y - ev.pfy[j]) / Xj, cj = h - Xj;
        const nmx = (x - ev.pfx[m]) / Xm, nmy = (y - ev.pfy[m]) / Xm, cm = h - Xm;
        const det = njx * nmy - njy * nmx; if (!(Math.abs(det) > 1e-6)) { cl.push(DISC(false, `vtx det ${det.toExponential(1)}`)); out.push(AND(cl)); continue; }
        const r0x = (cj * nmy - cm * njy) / det, r0y = (njx * cm - nmx * cj) / det;
        cl.push(C(2 * (W + aa) - Math.hypot(r0x, r0y), `vtx r0 ${j}/${m}`));
        if (!(r0x * r0x + r0y * r0y < 4 * (W + aa) * (W + aa))) { out.push(AND(cl)); continue; }
        const V0x = x + r0x, V0y = y + r0y;
        const ej = ev.pieceF(j, V0x, V0y); const gjx = ev.fX, gjy = ev.fY;
        const em = ev.pieceF(m, V0x, V0y); const gmx = ev.fX, gmy = ev.fY;
        if (!(ej > 1e-24 && em > 1e-24)) { cl.push(DISC(false, "vtx e")); out.push(AND(cl)); continue; }
        const rj = Math.sqrt(ej), rm = Math.sqrt(em);
        const ujx = (V0x - gjx) / rj, ujy = (V0y - gjy) / rj, kj = h + ujx * (gjx - x) + ujy * (gjy - y);
        const umx = (V0x - gmx) / rm, umy = (V0y - gmy) / rm, km = h + umx * (gmx - x) + umy * (gmy - y);
        const det2 = ujx * umy - ujy * umx; if (!(Math.abs(det2) > 1e-6)) { cl.push(DISC(false, "vtx det2")); out.push(AND(cl)); continue; }
        const Vx = x + (kj * umy - km * ujy) / det2, Vy = y + (ujx * km - umx * kj) / det2;
        cl.push(C(W + aa - Math.hypot(x - Vx, y - Vy), `vtx dV ${j}/${m}`));
        cl.push(C(aa - Math.abs(Math.sqrt(ev.pieceD(j, Vx, Vy)) - h), `vtx V on tube ${j}`), C(aa - Math.abs(Math.sqrt(ev.pieceD(m, Vx, Vy)) - h), `vtx V on tube ${m}`));
        cl.push(unburied([j, m], S, Vx, Vy, `vtx V(${j}/${m})`, -1));
        out.push(AND(cl));
      }
    }
    return out;
  };
  const cutTerms = (k, S, x, y) => {
    const out = [];
    const R = T.kR[k], cx = T.kCx[k], cy = T.kCy[k], cA = T.kCa[k], cB = T.kCb[k], cX = T.kCut?.[k] ?? -1;
    for (let m = 0; m < ev.np; m++) {
      const own = ev.pc[m] === cA || ev.pc[m] === cB;
      if (ev.psurf[m] !== S || (!own && (GfEval.K1762 === "0" || (ev.pc[m] !== cX && GfEval.K1762 !== "all")))) continue;
      const X = ev.pd[m]; const cl = [C(h + W + aa - X, `cut k${k} X${m}`)];
      if (!(X < h + W + aa && X > 1e-12)) { out.push(AND(cl)); continue; }
      let nx = (x - ev.pfx[m]) / X, ny = (y - ev.pfy[m]) / X, fx = ev.pfx[m], fy = ev.pfy[m];
      let Px = x, Py = y, s = 0, ok = true;
      for (let it = 0; it < 2; it++) {
        const c = h + nx * (fx - cx) + ny * (fy - cy); const s2 = R * R - c * c;
        cl.push(C((s2 - 0.0625 * R * R) / (Math.sqrt(Math.abs(s2)) + 0.25 * R), `cut k${k}/${m} s>R/4 it${it}`));
        if (!(s2 > 0.0625 * R * R)) { ok = false; break; }
        s = Math.sqrt(s2);
        const ax = cx + c * nx - s * ny, ay = cy + c * ny + s * nx, bx = cx + c * nx + s * ny, by = cy + c * ny - s * nx;
        if ((ax - Px) ** 2 + (ay - Py) ** 2 <= (bx - Px) ** 2 + (by - Py) ** 2) { Px = ax; Py = ay; } else { Px = bx; Py = by; }
        if (it === 1) break;
        const e2 = ev.pieceF(m, Px, Py); if (!(e2 > 1e-24)) { cl.push(DISC(false, "cut e2")); ok = false; break; }
        const r = Math.sqrt(e2); fx = ev.fX; fy = ev.fY; nx = (Px - fx) / r; ny = (Py - fy) / r;
      }
      if (!ok) { out.push(AND(cl)); continue; }
      const dP = Math.hypot(x - Px, y - Py); cl.push(C(W + aa - dP, `cut k${k}/${m} dP`));
      if (own) { const dT = Math.sqrt(Math.min((Px - T.kTax[k]) ** 2 + (Py - T.kTay[k]) ** 2, (Px - T.kTbx[k]) ** 2 + (Py - T.kTby[k]) ** 2)); cl.push(C(dT - (W - aa), `cut k${k}/${m} P from tangent pt`)); }
      if (!(dP < W + aa)) { out.push(AND(cl)); continue; }
      const e2 = ev.pieceF(m, Px, Py); const gx = ev.fX, gy = ev.fY;
      cl.push(C(aa - Math.abs(Math.sqrt(e2) - h), `cut k${k}/${m} P on tube`), sector(k, Px, Py, `cut P(k${k}/${m})`));
      let tx = -(Py - cy) / R, ty = (Px - cx) / R; if (tx * (gx - Px) + ty * (gy - Py) < 0) { tx = -tx; ty = -ty; }
      const L = Math.min(W, (2 * aa * R) / s); const ux = Px + L * tx - cx, uy = Py + L * ty - cy, ur = Math.hypot(ux, uy);
      const Qx = cx + (R * ux) / ur, Qy = cy + (R * uy) / ur;
      cl.push(C(h - Math.sqrt(ev.pieceD(m, Qx, Qy)), `cut k${k}/${m} Q in tube`));
      if (own) { const ob = ev.outlineBur(m, Qx, Qy, S); cl.push(DISC(ob > 0, `cut k${k}/${m} outlineBur ${ob.toFixed(3)}`)); }
      cl.push(unburied([m], S, Px, Py, `cut P(k${k}/${m})`, k));
      out.push(AND(cl));
    }
    return out;
  };
  return { vtxTerms, cutTerms };
}

// eval.ts's piece scan (eval(), "1. pieces"), replayed for the distance of each of its decisions from its threshold:
// a chain box or a segment against rc, a fold of a segment into a piece (|ds| against sigma), a full slot table's
// replacement (pd[far] against d). The piece slots' order is what lkJb indexes, so a flip here moves half.w's j.
function scanMargins(ev, T, x, y) {
  const gx = Math.floor((x - T.gx0) / T.G), gy = Math.floor((y - T.gy0) / T.G);
  if (gx < 0 || gy < 0 || gx >= T.gW || gy >= T.gH) return C(Infinity, "off grid");
  const cell = gy * T.gW + gx, rc = T.rc; let best = C(Infinity, "none");
  const see = (v, n) => { if (Math.abs(v) < Math.abs(best.v)) best = C(v, n); };
  const pc = [], ps = [], pd = []; const MAXP = ev.pc.length;
  for (let q = T.cellCh0[cell]; q < T.cellCh0[cell] + T.cellChN[cell]; q++) {
    const ch = T.cellChList[q], b = 4 * ch;
    const bx = Math.max(T.chBox[b] - x, 0, x - T.chBox[b + 2]), by = Math.max(T.chBox[b + 1] - y, 0, y - T.chBox[b + 3]);
    see(Math.hypot(bx, by) - rc, `box of chunk ${ch} vs rc`);
    if (bx * bx + by * by >= rc * rc) continue;
    const c = T.chC[ch], v0 = T.chV0[ch], closed = T.cClosed[c] === 1, len = T.cLen[c];
    for (let i = 0; i < T.chN[ch]; i++) {
      const v = v0 + i; const ax = T.vx[v], ay = T.vy[v], dx = T.vx[v + 1] - ax, dy = T.vy[v + 1] - ay;
      const l2 = dx * dx + dy * dy; const u = l2 > 0 ? Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0;
      const d = Math.hypot(x - (ax + dx * u), y - (ay + dy * u));
      see(d - rc, `segment ${v} (chain ${c}) vs rc`);
      if (d >= rc) continue;
      const s = T.vs[v] + u * (T.vs[v + 1] - T.vs[v]);
      let j = -1;
      for (let m = 0; m < pc.length; m++) {
        if (pc[m] !== c) continue;
        let ds = Math.abs(s - ps[m]); if (closed) ds = Math.min(ds, len - ds);
        see(ds - T.sigma, `fold of segment ${v} into piece ${m} (chain ${c}) vs sigma`);
        if (ds < T.sigma) { j = m; break; }
      }
      if (j >= 0) { if (d < pd[j]) { pd[j] = d; ps[j] = s; } continue; }
      if (pc.length < MAXP) { pc.push(c); ps.push(s); pd.push(d); continue; }
      let far = 0; for (let m = 1; m < MAXP; m++) if (pd[m] > pd[far]) far = m;
      see(pd[far] - d, `full table: piece ${far} replaced by segment ${v}`);
      if (pd[far] <= d) continue; pc[far] = c; ps[far] = s; pd[far] = d;
    }
  }
  return best;
}

// f64 carry(): patch layers() to rebuild pass C's records per configuration after the real layers() ran
function instrument(ev) {
  const T = ev.T; const proto = Object.getPrototypeOf(ev); const layers0 = proto.layers; const G = gates(ev, T);
  ev.__recs = null; ev.__gates = false;
  ev.layers = function (x, y) {
    layers0.call(this, x, y);
    if (!this.__recs) return;
    // the extra cutJoin / vtx / pieceF calls below write scratch fields; put them back after, so eval() runs on as if
    // nothing had been called
    const keep = { fX: this.fX, fY: this.fY, cjC: this.cjC, vtxA: this.vtxA, vtxB: this.vtxB, cjDbg: this.cjDbg };
    try { recsOf.call(this, x, y); } finally { Object.assign(this, keep); }
  };
  function recsOf(x, y) {
    const h = T.h, aa = T.aa;
    // the configuration: how many of the ramping pieces (by ramp, descending) are members
    const rI = [];
    for (let j = 0; j < this.np; j++) if (this.pg[j] >= 0 && this.pramp[j] > 0 && this.pramp[j] < 1 && rI.length < 2) rI.push(j);
    if (rI.length === 2 && this.pramp[rI[0]] < this.pramp[rI[1]]) rI.reverse();
    let cfg = 0; for (const j of rI) if (this.psurf[j] === this.pg[j]) cfg++;
    const ids = []; const entry = (id) => { let i = ids.indexOf(id); if (i < 0) { i = ids.length; ids.push(id); } return i; };
    for (let j = 0; j < this.np; j++) if (this.pd[j] < h + aa) entry(this.psurf[j]);
    for (let i = 0; i < this.nk; i++) if (this.kIn[i] === 2) entry(T.kG[this.kk[i]]);
    for (let e = 0; e < ids.length; e++) {
      const S = ids[e]; let D = -Infinity;
      for (let j = 0; j < this.np; j++) { if (this.psurf[j] !== S || !(this.pd[j] < h + aa)) continue; if (h - this.pd[j] > D) D = h - this.pd[j]; }
      for (let i = 0; i < this.nk; i++) {
        const k = this.kk[i]; if (T.kG[k] !== S || !this.kSec[i] || !(T.kR[k] > 0)) continue;
        const Dk = this.krho[i] - T.kR[k]; if (this.kIn[i] === 2 && Dk > D && T.kExt?.[k] !== 1) D = Dk;
      }
      let M = 0; const terms = [];
      for (let i = 0; i < this.nk; i++) {
        const k = this.kk[i]; if (T.kG[k] !== S || T.kThru[k] || !(T.kR[k] > 0) || this.tight(k)) continue;
        const v = this.cutJoin(k, S, x, y); if (v > M) M = v;
        if (this.__gates) terms.push(...G.cutTerms(k, S, x, y));
      }
      const xv = this.vtx(S, x, y); if (xv > M) M = xv;
      let gm = null;
      if (this.__gates) { terms.push(...G.vtxTerms(S, x, y)); gm = AND([C(D + aa, "D+aa"), OR(terms)]); }
      this.__recs.push({ cfg, e, S, D, M, rec: D > -aa && M > 0, gm });
    }
  }
}
function f64At(ev, wx, wy, withGates = false) {
  ev.__recs = []; ev.__gates = withGates;
  const o = ev.eval(wx, wy);
  const recs = ev.__recs; ev.__recs = null; ev.__gates = false;
  return { o, recs };
}
const cjSig = (r) => r.recs.filter((q) => q.rec).map((q) => `${q.cfg}:${q.e}`).join(",");
const halfSig = (r) => `${r.o.chain}`;
const DIRS = Array.from({ length: 16 }, (_, i) => [Math.cos((i * Math.PI) / 8), Math.sin((i * Math.PI) / 8)]);
function posMargin(ev, wx, wy, sigOf) {
  if (!POS) return NaN;
  const s0 = sigOf(f64At(ev, wx, wy));
  let best = Infinity;
  for (const [dx, dy] of DIRS) {
    for (let i = 0, d = 1e-9; i < 28 && d < best; i++, d *= 2) {
      if (sigOf(f64At(ev, wx + d * dx, wy + d * dy)) !== s0) { best = d; break; }
    }
  }
  return best; // the boundary lies within (best/2, best] of the pixel centre along some direction
}

const rows = [["scene", "lane", "x", "y", `${tA}`, `${tB}`, "f64", "gate", "gate_world", "gate_px", "gate_aa", "pos_world", "pos_px"].join("\t")];
const summary = [];
for (const sp of scenes) {
  const { T, meta } = loadTables(sp);
  const ev = new GfEval(T); ev.fadeLength = Math.max(0, meta.fadeLength); instrument(ev);
  const A = meta.A; const aa = T.aa, h = T.h; const pxw = Math.abs(A[0]);
  const L = { cA: lane(sp, tA, "cj"), cB: lane(sp, tB, "cj"), hA: lane(sp, tA, "half"), hB: lane(sp, tB, "half") };
  const W = L.cA.w, H = L.cA.h;
  const cs = cmpSum.find((s) => `${s.scene}_${s.pose}` === sp);
  const rs = cs ? [cs.rect].flat() : [{ x0: 0, y0: 0, x1: W - 1, y1: H - 1 }]; // one rect per capture: their overlap
  const R = { x0: Math.max(...rs.map((r) => r.x0)), y0: Math.max(...rs.map((r) => r.y0)), x1: Math.min(...rs.map((r) => r.x1)), y1: Math.min(...rs.map((r) => r.y1)) };
  const S = { cj: [], half: [] };
  const t0 = Date.now();
  for (let y = R.y0; y < R.y1; y++) for (let x = R.x0; x < R.x1; x++) { // cmp.mjs's rect (exclusive) and route
    const ha = L.hA.at(x, y), hb = L.hB.at(x, y);
    if (tA.startsWith("gl") && L.hA.d[ha + 3] === 0xffffffff) continue; // off WebGL's route: C and A never ran there
    const qa = L.cA.at(x, y), qb = L.cB.at(x, y);
    const cjDiff = L.cA.d[qa + 3] !== L.cB.d[qb + 3];
    const hDiff = L.hA.d[ha + 3] !== L.hB.d[hb + 3];
    if (!cjDiff && !hDiff) continue;
    const wx = (x + 0.5 - A[4]) / A[0], wy = (y + 0.5 - A[5]) / A[3];
    const f = f64At(ev, wx, wy, cjDiff);
    if (cjDiff) {
      const a = cjRecs([...L.cA.d.subarray(qa, qa + 4)]), b = cjRecs([...L.cB.d.subarray(qb, qb + 4)]);
      const key = (o) => new Set(o.recs.flatMap((r) => [0, 1, 2].filter((c) => r.mask & (1 << c)).map((c) => `${c}:${r.e}`)));
      const ka = key(a), kb = key(b); const diff = [...ka].filter((k) => !kb.has(k)).concat([...kb].filter((k) => !ka.has(k)));
      let g = null; let kind = "gate"; const dd = [];
      for (const k of diff) {
        const [c, e] = k.split(":").map(Number);
        const q = f.recs.find((r) => r.cfg === c && r.e === e);
        if (!q) { // no entry in f64: the entry gate pd < h + aa (a piece of the surface) decided it
          let m = Infinity; for (let j = 0; j < ev.np; j++) m = Math.min(m, ev.pd[j] - (T.h + T.aa));
          const ge = C(-m, "entry: nearest piece pd-(h+aa)"); dd.push(`${k} f64:no entry ${ge.v.toExponential(2)}`);
          if (!g || Math.abs(ge.v) > Math.abs(g.v)) g = ge; continue;
        }
        dd.push(`${k} ${q.rec ? "f64:yes" : "f64:no"} ${q.gm.v.toExponential(2)} [${q.gm.n}]`);
        if (!g || Math.abs(q.gm.v) > Math.abs(g.v)) g = q.gm; // the record needing the largest move decides
      }
      if (!diff.length) { // same keys: the merge of two configurations' records (M bits equal or not)
        kind = "merge"; let dm = Infinity;
        for (const r of [...a.recs, ...b.recs]) {
          const ms = f.recs.filter((q) => q.e === r.e && q.rec).map((q) => q.M);
          for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++) dm = Math.min(dm, Math.abs(ms[i] - ms[j]));
        }
        g = C(dm, `|dM| between configurations (dimensionless)`); dd.push(`merge |dM| ${dm.toExponential(2)}`);
      }
      const pm = posMargin(ev, wx, wy, cjSig);
      S.cj.push({ x, y, pm, g, kind });
      const gv = g ? Math.abs(g.v) : NaN;
      rows.push([sp, "cj.w", x, y, recStr(a), recStr(b), f.recs.filter((r) => r.rec).map((r) => `c${r.cfg}e${r.e}:${r.M.toPrecision(4)}`).join(" ") || "-",
        dd.join("; "), gv.toExponential(2), kind === "merge" ? "" : (gv * pxw).toExponential(2), kind === "merge" ? "" : (gv / aa).toExponential(2), pm.toExponential(2), (pm * pxw).toExponential(2)].join("\t"));
    }
    if (hDiff) {
      let dmin = Infinity, what = "";
      for (let j = 0; j < ev.np; j++) { const m = Math.abs(ev.pd[j] - h); if (m < dmin) { dmin = m; what = `piece ${j} (chain ${ev.pc[j]}) |pd-h|`; } }
      for (let i = 0; i < ev.nk; i++) { if (ev.kIn[i] !== 2) continue; const m = Math.abs(ev.krho[i] - T.kR[ev.kk[i]]); if (m < dmin) { dmin = m; what = `corner ${ev.kk[i]} |rho-kR|`; } }
      const la = L.hA.d[ha + 3] >>> 6, lb = L.hB.d[hb + 3] >>> 6;
      if (la === lb) { const sm = scanMargins(ev, T, wx, wy); if (Math.abs(sm.v) < dmin) { dmin = Math.abs(sm.v); what = `same label, j differs: ${sm.n}`; } } // or the slot order
      const pm = posMargin(ev, wx, wy, halfSig);
      S.half.push({ x, y, pm, g: C(dmin, what) });
      rows.push([sp, "half.w", x, y, hw(L.hA.d[ha + 3]), hw(L.hB.d[hb + 3]), `L${f.o.chain}`, what, dmin.toExponential(2), (dmin * pxw).toExponential(2), (dmin / aa).toExponential(2),
        pm.toExponential(2), (pm * pxw).toExponential(2)].join("\t"));
    }
  }
  const st = (arr, merge) => {
    const xs = arr.filter((r) => (r.kind === "merge") === merge);
    if (!xs.length) return "none";
    const g = xs.map((r) => Math.abs(r.g?.v ?? NaN)).filter(Number.isFinite).sort((a, b) => a - b);
    const p = xs.map((r) => r.pm).filter(Number.isFinite).sort((a, b) => a - b);
    const q = (arr2, f) => arr2[Math.min(arr2.length - 1, Math.floor(f * arr2.length))];
    const inf = xs.length - g.length;
    const u = merge ? (v) => v?.toExponential(2) : (v) => `${v?.toExponential(2)} world (${(v * pxw).toExponential(2)} px)`;
    const names = {}; for (const r of xs) { const n = (r.g?.n ?? "?").replace(/\d+/g, "#"); names[n] = (names[n] ?? 0) + 1; }
    const top = Object.entries(names).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([n, c]) => `${c}x ${n}`).join(" | ");
    return `${xs.length} px; gate margin median ${u(q(g, 0.5))} p90 ${u(q(g, 0.9))} max ${u(g.at(-1))}${inf ? `, ${inf} decided by a non-distance gate` : ""}`
      + (POS ? `; positional median ${q(p, 0.5)?.toExponential(2)} max ${p.at(-1)?.toExponential(2)} world` : "") + `; deciding: ${top}`;
  };
  const line = `${sp}: rect [${R.x0},${R.y0}..${R.x1},${R.y1}] aa ${aa.toPrecision(4)} world, ${pxw.toPrecision(5)} px/world\n  cj.w presence ${st(S.cj, false)}\n  cj.w merge ${st(S.cj, true)}\n  half.w ${st(S.half.map((r) => ({ ...r, kind: "gate" })), false)} (${((Date.now() - t0) / 1000).toFixed(0)} s)`;
  console.log(line); summary.push(line);
}
writeFileSync(join(outDir, "margin.tsv"), rows.join("\n") + "\n");
writeFileSync(join(outDir, "margin_summary.txt"), summary.join("\n") + "\n");
