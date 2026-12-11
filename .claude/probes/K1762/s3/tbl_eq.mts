// K1762 s3: the default's CPU side against master's, exactly. For each captured scene (cap3 SCENE=1), build the gf
// prefix and solve the corners with master's tables.ts and with the branch's at its default (no tightCorners opt,
// the scene's own look), then compare every field master returns (fields only the branch adds are skipped and
// counted). No GLSL changed, so equal tables here mean the default draws what master draws on that scene.
//   node --experimental-transform-types --no-warnings --import ../ts_hook.mjs tbl_eq.mts <masterSrc> <capDir>/<name>...
import { readFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const [mSrc, ...bases] = process.argv.slice(2);
const bSrc = resolve(HERE, "../../../..");
const TM = await import(pathToFileURL(join(mSrc, "src/render/gpu_field/tables.ts")).href);
const TB = await import(pathToFileURL(join(bSrc, "src/render/gpu_field/tables.ts")).href);
const { CTRL_ARC } = await import(pathToFileURL(join(bSrc, "src/render/gpu_field/gf_build.ts")).href);
const dec = (v: any): any => {
  if (v && typeof v === "object" && v.__t) { const C = (globalThis as any)[v.__t]; return C.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)]));
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; }
  return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v;
};
// compare a (master) against b (branch) over a's fields; returns [differences, extra fields in b]
function cmp(a: any, b: any, path: string, out: { diffs: string[]; extra: Set<string> }) {
  if (out.diffs.length > 10) return;
  if (a === b || (Number.isNaN(a) && Number.isNaN(b))) return;
  if (typeof a !== "object" || a === null || typeof b !== "object" || b === null) { out.diffs.push(`${path}: ${String(a)} vs ${String(b)}`); return; }
  if (ArrayBuffer.isView(a)) {
    const A = a as any, B = b as any;
    if (A.length !== B.length) { out.diffs.push(`${path}: length ${A.length} vs ${B.length}`); return; }
    for (let i = 0; i < A.length; i++) if (!Object.is(A[i], B[i])) { out.diffs.push(`${path}[${i}]: ${A[i]} vs ${B[i]}`); return; }
    return;
  }
  if (a instanceof Map) { for (const [k, x] of a) cmp(x, b.get(k), `${path}<${k}>`, out); if (b.size !== a.size) out.diffs.push(`${path}: map size ${a.size} vs ${b.size}`); return; }
  if (Array.isArray(a) && a.length !== b.length) { out.diffs.push(`${path}: length ${a.length} vs ${b.length}`); return; }
  for (const k of Object.keys(a)) if (k !== "ms") cmp(a[k], b[k], `${path}.${k}`, out); // ms: the build's own timings
  for (const k of Object.keys(b)) if (!(k in a)) out.extra.add(k);
}
for (const base of bases) {
  const scene = dec(JSON.parse(readFileSync(`${base}_scene.json`, "utf8"))); scene.look.ctrlArc ??= CTRL_ARC;
  const cap = JSON.parse(readFileSync(`${base}.json`, "utf8"));
  const aa = 0.5 / Math.abs(cap.toDevA[0]);
  const name = base.split(/[\\/]/).slice(-1)[0];
  for (const kRetry of [false, true]) {
    const Pm = TM.buildGfPrefix(scene, { aa, kRetry }), Pb = TB.buildGfPrefix(scene, { aa, kRetry });
    const Km = TM.solveGfCorners(Pm, 0, Pm.junctions.length), Kb = TB.solveGfCorners(Pb, 0, Pb.junctions.length);
    const o1 = { diffs: [] as string[], extra: new Set<string>() }, o2 = { diffs: [] as string[], extra: new Set<string>() };
    cmp(Pm, Pb, "prefix", o1); cmp(Km, Kb, "corners", o2);
    console.log(`${name} kRetry ${kRetry} tcn ${scene.look.tightCorners ?? "-"}: corners ${Km.length}/${Kb.length} ${o2.diffs.length ? "DIFFER " + o2.diffs.slice(0, 3).join("; ") : "equal"} (branch adds ${[...o2.extra].join(",") || "none"}) | prefix ${o1.diffs.length ? "DIFFERS " + o1.diffs.slice(0, 3).join("; ") : "equal"} (branch adds ${[...o1.extra].join(",") || "none"})`);
  }
}
