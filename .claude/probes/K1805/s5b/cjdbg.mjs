// K1805 s5b item 3 probe: f64's pass C records at a pixel centre and at small offsets (16 directions), with M per
// record and each corner's cutJoin value and vtx, to see which gate moves a record.
//   node cjdbg.mjs <runDir> <bundle.mjs> <scene_pose> <x,y> [step=1e-9]
import { readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const [, , runDir, bundle, sp, pt, stepArg = "1e-9"] = process.argv;
const { GfEval } = await import(pathToFileURL(bundle).href);
const jf = readdirSync(runDir).find((f) => f.startsWith(`${sp}_`) && f.endsWith("_tables.json") && /^[a-z]+\d*$/.test(f.slice(sp.length + 1, -"_tables.json".length)));
const meta = JSON.parse(readFileSync(join(runDir, jf), "utf8"));
const raw = gunzipSync(readFileSync(join(runDir, jf.replace(/\.json$/, ".bin.gz"))));
const T = {};
for (const [k, v] of Object.entries(meta.keys)) {
  if (v.t) { const C = globalThis[v.t]; const nb = v.n * C.BYTES_PER_ELEMENT; const ab = new ArrayBuffer(nb); new Uint8Array(ab).set(raw.subarray(v.off, v.off + nb)); T[k] = new C(ab); }
  else if ("num" in v) T[k] = Number(v.num); else if ("v" in v) T[k] = v.v;
}
const ev = new GfEval(T); ev.fadeLength = Math.max(0, meta.fadeLength);
const proto = Object.getPrototypeOf(ev); const layers0 = proto.layers; let log = null;
ev.layers = function (x, y) {
  layers0.call(this, x, y);
  if (!log) return;
  const h = T.h, aa = T.aa;
  const ids = []; const entry = (id) => { let i = ids.indexOf(id); if (i < 0) { i = ids.length; ids.push(id); } return i; };
  for (let j = 0; j < this.np; j++) if (this.pd[j] < h + aa) entry(this.psurf[j]);
  for (let i = 0; i < this.nk; i++) if (this.kIn[i] === 2) entry(T.kG[this.kk[i]]);
  for (let e = 0; e < ids.length; e++) {
    const S = ids[e]; let D = -Infinity;
    for (let j = 0; j < this.np; j++) { if (this.psurf[j] !== S || !(this.pd[j] < h + aa)) continue; if (h - this.pd[j] > D) D = h - this.pd[j]; }
    for (let i = 0; i < this.nk; i++) { const k = this.kk[i]; if (T.kG[k] !== S || !this.kSec[i] || !(T.kR[k] > 0)) continue; const Dk = this.krho[i] - T.kR[k]; if (this.kIn[i] === 2 && Dk > D && T.kExt?.[k] !== 1) D = Dk; }
    const parts = [];
    for (let i = 0; i < this.nk; i++) {
      const k = this.kk[i]; if (T.kG[k] !== S || T.kThru[k] || !(T.kR[k] > 0) || this.tight(k)) continue;
      parts.push(`k${k}:${this.cutJoin(k, S, x, y).toPrecision(6)}`);
    }
    parts.push(`vtx:${this.vtx(S, x, y).toPrecision(6)}`);
    log.push(`e${e} S${S} D+aa ${((D + aa) / aa).toFixed(4)}aa ${parts.join(" ")}`);
    if (process.env.VTXDBG) for (const l of vtxGates(this, S, x, y)) log.push(`   vtx ${l}`);
  }
};
// eval.ts's vtx, gate by gate: per pair, each gate's input and threshold (VTXDBG=1)
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function vtxGates(ev, S, x, y) {
  const h = T.h, aa = T.aa, W = T.W; const out = [];
  for (let j = 0; j < ev.np; j++) {
    const Xj = ev.pd[j]; if (ev.psurf[j] !== S || !(Xj < h + W + aa && Xj > 1e-12)) continue;
    const njx = (x - ev.pfx[j]) / Xj, njy = (y - ev.pfy[j]) / Xj, cj = h - Xj;
    for (let m = j + 1; m < ev.np; m++) {
      const Xm = ev.pd[m]; if (ev.psurf[m] !== S || !(Xm < h + W + aa && Xm > 1e-12)) continue;
      const nmx = (x - ev.pfx[m]) / Xm, nmy = (y - ev.pfy[m]) / Xm, cm = h - Xm;
      const det = njx * nmy - njy * nmx; const g = [`p${j}/${m} det ${det.toExponential(3)}`];
      if (!(Math.abs(det) > 1e-6)) { out.push(g.join(" ") + " STOP det"); continue; }
      const r0x = (cj * nmy - cm * njy) / det, r0y = (njx * cm - nmx * cj) / det; const r0 = Math.hypot(r0x, r0y);
      g.push(`r0/2(W+aa) ${(r0 / (2 * (W + aa))).toFixed(6)}`);
      if (!(r0x * r0x + r0y * r0y < 4 * (W + aa) * (W + aa))) { out.push(g.join(" ") + " STOP r0"); continue; }
      const V0x = x + r0x, V0y = y + r0y;
      const ej = ev.pieceF(j, V0x, V0y); const gjx = ev.fX, gjy = ev.fY;
      const em = ev.pieceF(m, V0x, V0y); const gmx = ev.fX, gmy = ev.fY;
      if (!(ej > 1e-24 && em > 1e-24)) { out.push(g.join(" ") + " STOP e"); continue; }
      const rj = Math.sqrt(ej), rm = Math.sqrt(em);
      const ujx = (V0x - gjx) / rj, ujy = (V0y - gjy) / rj, kj = h + ujx * (gjx - x) + ujy * (gjy - y);
      const umx = (V0x - gmx) / rm, umy = (V0y - gmy) / rm, km = h + umx * (gmx - x) + umy * (gmy - y);
      const det2 = ujx * umy - ujy * umx; g.push(`det2 ${det2.toExponential(3)}`);
      if (!(Math.abs(det2) > 1e-6)) { out.push(g.join(" ") + " STOP det2"); continue; }
      const Vx = x + (kj * umy - km * ujy) / det2, Vy = y + (ujx * km - umx * kj) / det2;
      const dV = Math.hypot(x - Vx, y - Vy); g.push(`dV-(W+aa) ${((dV - W - aa) / aa).toFixed(6)}aa`);
      if (!(dV < W + aa)) { out.push(g.join(" ") + " STOP dV"); continue; }
      const fV = 1 - ss(W - aa, W + aa, dV); g.push(`fV ${fV.toFixed(6)}`);
      const aj = Math.abs(Math.sqrt(ev.pieceD(j, Vx, Vy)) - h), am = Math.abs(Math.sqrt(ev.pieceD(m, Vx, Vy)) - h);
      g.push(`|dj-h|/aa ${(aj / aa).toFixed(6)} |dm-h|/aa ${(am / aa).toFixed(6)}`);
      if (!(aj < aa && am < aa)) { out.push(g.join(" ") + " STOP onTube"); continue; }
      let vb = 0; const why = [];
      for (let n = 0; n < ev.np; n++) {
        if (n === j || n === m || ev.psurf[n] !== S) continue;
        const dn = Math.sqrt(ev.pieceD(n, Vx, Vy)); const b2 = 1 - ss(h - 2 * aa, h, dn);
        why.push(`n${n} (dn-h)/aa ${((dn - h) / aa).toFixed(6)} b2 ${b2.toFixed(4)}`); if (b2 > vb) vb = b2;
      }
      for (let i = 0; i < ev.nk; i++) {
        const k = ev.kk[i]; if (T.kG[k] !== S) continue;
        const rV = Math.hypot(Vx - T.kCx[k], Vy - T.kCy[k]);
        const sec = ev.inSector(k, Vx, Vy), oa = ev.outsideArms(k, -1, Vx, Vy);
        why.push(`k${k} (rV-R)/aa ${((rV - T.kR[k]) / aa).toFixed(6)} (Rmax-rV)/aa ${((T.kRmax[k] - rV) / aa).toFixed(6)} sec ${sec} oa ${oa}`);
        if (rV > T.kR[k] && rV < T.kRmax[k] && sec && oa) vb = 1;
      }
      out.push(`${g.join(" ")} vb ${vb.toFixed(4)} val ${((1 - vb) * fV).toFixed(6)} [${why.join("; ")}]`);
    }
  }
  return out;
}
const A = meta.A; const [px, py] = pt.split(",").map(Number);
const wx = (px + 0.5 - A[4]) / A[0], wy = (py + 0.5 - A[5]) / A[3];
const at = (x, y, tag) => { log = []; ev.eval(x, y); const l = log; log = null; console.log(`${tag}: cell ${ev.cellI} np ${ev.np} nk ${ev.nk} [${Array.from(ev.kk.slice(0, ev.nk)).join(",")}]\n  ${l.join("\n  ")}`); };
at(wx, wy, `centre (${wx.toFixed(9)}, ${wy.toFixed(9)})`);
const st = +stepArg;
for (let i = 0; i < 16; i += 4) { const a = (i * Math.PI) / 8; at(wx + st * Math.cos(a), wy + st * Math.sin(a), `dir ${i} step ${st}`); }
