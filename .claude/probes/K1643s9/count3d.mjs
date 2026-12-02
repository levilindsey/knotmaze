// K1643 s9: of the pairs that reach the 3D solve, how many end far (dist >= minDist), and how many of those
// an exact bound before the solve would catch: Z (the z-range gap) alone, Z with the 2D box gaps, Z with the
// (non-rigorous, for scale only) 2D closest distance. Splices counters into pmicro's compiled master.
//   node .claude/probes/K1643s9/count3d.mjs <outDir> [only=A,D,L] [compiled=forces_M.mjs]
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { deserialize } from "node:v8";

const [, , outDir, onlyArg, compArg] = process.argv;
const ONLY = (onlyArg ?? "A,D,L").split(",");
let src = readFileSync(join(outDir, compArg ?? "forces_M.mjs"), "utf8");
const splice = (find, repl, name) => {
  if (!src.includes(find)) throw new Error(`${name}: no match`);
  src = src.replace(find, repl);
};
splice(
  "const a1x = positions[i * 2];",
  `{ const C = globalThis.__C; C.reach3d++;
     const zi0 = Math.min(zPos[i], zPos[i2]), zi1 = Math.max(zPos[i], zPos[i2]);
     const zj0 = Math.min(zPos[j], zPos[j2]), zj1 = Math.max(zPos[j], zPos[j2]);
     const Z = Math.max(0, zj0 - zi1, zi0 - zj1);
     const jx0 = Math.min(positions[j*2], positions[j2*2]), jx1 = Math.max(positions[j*2], positions[j2*2]);
     const jy0 = Math.min(positions[j*2+1], positions[j2*2+1]), jy1 = Math.max(positions[j*2+1], positions[j2*2+1]);
     const ix0 = Math.min(positions[i*2], positions[i2*2]), ix1 = Math.max(positions[i*2], positions[i2*2]);
     const iy0 = Math.min(positions[i*2+1], positions[i2*2+1]), iy1 = Math.max(positions[i*2+1], positions[i2*2+1]);
     const gx = Math.max(0, jx0 - ix1, ix0 - jx1), gy = Math.max(0, jy0 - iy1, iy0 - jy1);
     const lim = (minDist + 1e-6);
     const e1x_ = positions[i2*2]-positions[i*2], e1y_ = positions[i2*2+1]-positions[i*2+1], e1z_ = zPos[i2]-zPos[i]; const e2x_ = positions[j2*2]-positions[j*2], e2y_ = positions[j2*2+1]-positions[j*2+1], e2z_ = zPos[j2]-zPos[j]; const wx_ = positions[i*2]-positions[j*2], wy_ = positions[i*2+1]-positions[j*2+1], wz_ = zPos[i]-zPos[j]; const cx_ = e1y_*e2z_-e1z_*e2y_, cy_ = e1z_*e2x_-e1x_*e2z_, cz_ = e1x_*e2y_-e1y_*e2x_; const cc_ = cx_*cx_+cy_*cy_+cz_*cz_; const wc_ = wx_*cx_+wy_*cy_+wz_*cz_; const ll = cc_ > 1e-6*(e1x_*e1x_+e1y_*e1y_+e1z_*e1z_)*(e2x_*e2x_+e2y_*e2y_+e2z_*e2z_) && wc_*wc_ > lim*lim*cc_; globalThis.__F = { ll, z: Z > lim, zb: Z * Z + gx * gx + gy * gy > lim * lim, zd: Z * Z + d2dPair * d2dPair > lim * lim, Z };
   }
   const a1x = positions[i * 2];`,
  "reach"
);
splice(
  "if (dist >= minDist)",
  `if (globalThis.__F.z && dist < minDist) globalThis.__C.BAD++;
   if (globalThis.__F.zb && dist < minDist) globalThis.__C.BADzb++; if (globalThis.__F.ll && dist < minDist) globalThis.__C.BADll++;
   if (dist >= minDist) { const C = globalThis.__C; C.far3d++; if (globalThis.__F.z) C.z++; if (globalThis.__F.zb) C.zb++; if (globalThis.__F.zd) C.zd++; if (globalThis.__F.ll) C.ll++; if (globalThis.__F.ll || globalThis.__F.zb) C.llzb++; }
   if (dist >= minDist)`,
  "far3d"
);
const file = join(outDir, "forces_cnt3d.mjs");
writeFileSync(file, src);
const fn = (await import(pathToFileURL(resolve(file)).href + `?t=${Date.now()}`)).applySegmentCollision;
for (const name of ONLY) {
  const recs = deserialize(readFileSync(join(outDir, `cap_${name}.bin`)));
  const C = (globalThis.__C = { reach3d: 0, far3d: 0, z: 0, zb: 0, zd: 0, BAD: 0, BADzb: 0, ll: 0, llzb: 0, BADll: 0 });
  for (const r of recs) {
    fn(r.positions.slice(), r.zPos.slice(), r.particleCount, r.topology, r.minDist, r.renderWidth, r.stiffness,
      r.contacts, r.passCover,
      r.collector ? { data: r.collector.data.slice(), n: r.collector.n } : undefined,
      r.violations ? { data: r.violations.data.slice(), n: r.violations.n } : undefined, r.jnCover, r.anchored);
  }
  const per = Object.entries(C).map(([k, v]) => `${k} ${Math.round(v / recs.length)}`).join(", ");
  console.log(`${name} per pass: ${per}  (minDist ${recs[0].minDist})`);
}
