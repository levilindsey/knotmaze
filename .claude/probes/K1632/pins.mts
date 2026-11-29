// K1632 s1: gf_home_glsl.test.ts's byte pins (buildKeys / packTables on four fixtures, home off) under a source tree,
// plus each fixture's pin windows, so master's and the stage's can be compared field by field.
//   GF_SRC=<tree> npx tsx pins.mts <out.json>
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = process.env.GF_SRC ?? resolve(HERE, "../../..");
const imp = (p: string) => import(pathToFileURL(join(SRC, p)).href);
const { buildTables } = await imp("src/render/gpu_field/tables.ts");
const { buildKeys } = await imp("src/render/gpu_field/gf_keys.ts");
const { GF_TW, packTables } = await imp("src/render/gpu_field/gf_pack.ts");
const dir = join(resolve(HERE, "../../.."), "test", "render", "field", "scenes");
const sha = (...b: ArrayBufferView[]) => { const H = createHash("sha256"); for (const x of b) H.update(new Uint8Array(x.buffer, x.byteOffset, x.byteLength)); return H.digest("hex"); };
const out: any = {};
for (const n of ["j_cross.json", "k42.json", "y120.json", "x4_throughs.json"]) {
  const s = JSON.parse(readFileSync(join(dir, n), "utf8")); s.look.ctrlArc ??= 0.47;
  const T = buildTables(s, { aa: 0.5 / 320 });
  const K = buildKeys(T); const P = packTables(T, undefined, buildKeys(T));
  out[n] = { k: sha(K.kc, K.kb, K.ka), p: sha(P.data.subarray(0, P.rows * 4 * GF_TW)), WL: Array.from(T.pinWL), WR: Array.from(T.pinWR), win: T.win };
}
writeFileSync(process.argv[2], JSON.stringify(out));
for (const [n, o] of Object.entries<any>(out)) console.log(n, o.k.slice(0, 12), o.p.slice(0, 12));
