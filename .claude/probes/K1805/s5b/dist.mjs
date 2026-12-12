// K1805 s5b probe: distance (world, and in units of h / W / aa) from pixel centres to one chain's polyline, next to the
// capture's half.x and GfEval's ink. node dist.mjs <runDir> <bundle.mjs> <scene_pose> <tag> <tablesTag> <chain> <x0> <x1> <y>
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const [, , runDir, bundle, sp, tag, tTag, CH, X0, X1, Y] = process.argv;
const { GfEval } = await import(pathToFileURL(bundle).href);
const u32 = new Uint32Array(1), f32 = new Float32Array(u32.buffer);
const asF = (u) => { u32[0] = u; return f32[0]; };
const meta = JSON.parse(readFileSync(join(runDir, `${sp}_${tTag}_tables.json`), "utf8"));
const raw = gunzipSync(readFileSync(join(runDir, `${sp}_${tTag}_tables.bin.gz`)));
const T = {};
for (const [k, v] of Object.entries(meta.keys)) {
  if (v.t) { const C = globalThis[v.t]; const nb = v.n * C.BYTES_PER_ELEMENT; const ab = new ArrayBuffer(nb); new Uint8Array(ab).set(raw.subarray(v.off, v.off + nb)); T[k] = new C(ab); }
  else if ("num" in v) T[k] = Number(v.num); else if ("v" in v) T[k] = v.v;
}
const j = JSON.parse(readFileSync(join(runDir, `${sp}_${tag}.json`), "utf8"));
const m = j.files.half;
const b = gunzipSync(readFileSync(join(runDir, `${sp}_${tag}_half.u32.gz`)));
const d = new Uint32Array(b.buffer, b.byteOffset, b.byteLength / 4);
const at = m.rows === "bottom-up" ? (x, y) => ((m.h - 1 - y) * m.w + x) * 4 : (x, y) => (y * m.w + x) * 4;
const ev = new GfEval(T); ev.fadeLength = Math.max(0, meta.fadeLength);
const A = meta.A, c = +CH;
console.log(`h ${T.h} W ${T.W} aa ${T.aa} rc ${T.rc}; chain ${c}: v ${T.cV0[c]}..${T.cV0[c] + T.cNV[c] - 1} closed ${T.cClosed[c]}`);
console.log("x\ty\td\td-h\t(d-h)/aa\tlane.x\tlane.y(cov)\tf64.ink\tf64.cov\twin");
for (let x = +X0; x <= +X1; x++) {
  const y = +Y, wx = (x + 0.5 - A[4]) / A[0], wy = (y + 0.5 - A[5]) / A[3];
  let best = Infinity;
  for (let v = T.cV0[c]; v < T.cV0[c] + T.cNV[c] - 1; v++) {
    const ax = T.vx[v], ay = T.vy[v], dx = T.vx[v + 1] - ax, dy = T.vy[v + 1] - ay, l2 = dx * dx + dy * dy;
    const u = l2 > 0 ? Math.min(1, Math.max(0, ((wx - ax) * dx + (wy - ay) * dy) / l2)) : 0;
    const ex = wx - ax - dx * u, ey = wy - ay - dy * u; best = Math.min(best, Math.hypot(ex, ey));
  }
  const q = at(x, y), o = ev.eval(wx, wy);
  console.log([x, y, best.toFixed(5), (best - T.h).toFixed(5), ((best - T.h) / T.aa).toFixed(3), asF(d[q]).toFixed(4), asF(d[q + 1]).toFixed(4), o.ink.toFixed(4), o.cov.toFixed(4), `${o.winKind}/${o.winA}/${o.winB}`].join("\t"));
}
