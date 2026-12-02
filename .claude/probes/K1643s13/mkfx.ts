// K1643 s13: turn a page capture (cap13.mjs, out/caps/<name>.json) into a compact test fixture
// (test/render/gf_gap_fixtures/page_<name>.json: typed arrays as base64, joint maps kept), and check that master's
// GfGapTable.values on the fixture as the test loads it gives the page's own digest (the capture's outSha).
//   $env:MASTER=<master checkout>; node scripts/run_node.mjs .claude/probes/K1643s13/mkfx.ts <capture.json> <fixture.json>
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const [, , capPath, outPath] = process.argv;
const fsUrl = (p: string): string => "/@fs/" + resolve(p).replace(/\\/g, "/");
const MASTER = process.env.MASTER ?? resolve(process.cwd(), "../k1643-s13m");
type T = { t: string; v: number[] };
const c = JSON.parse(readFileSync(capPath, "utf8"));
const b64 = (a: T): { t: string; b: string } => {
  const f = a.t === "Float64Array" ? Float64Array.from(a.v) : Float32Array.from(a.v);
  return { t: a.t, b: Buffer.from(f.buffer, f.byteOffset, f.byteLength).toString("base64") };
};
const fx = {
  outSha: c.outSha as string, nPos: c.nPos as number,
  geom: b64(c.geom), kcv: c.kcv,
  chainSamples: (c.chainSamples as ({ positions: T; count: number } | null)[]).map((s) => s ? { pos: b64(s.positions), count: s.count } : null),
  crossings: c.crossings, fillHalf: c.fillHalf, margin: c.margin, fade: c.fade,
  joints: c.joints, jointClear: c.jointClear, jointArcs: c.jointArcs, jointLats: c.jointLats, jointPartners: c.jointPartners, jointWedges: c.jointWedges,
};
writeFileSync(outPath, JSON.stringify(fx));
// load it back the way the test does and run master on it
const un = (a: { t: string; b: string }): Float32Array | Float64Array => {
  const u = Buffer.from(a.b, "base64");
  const f = a.t === "Float64Array" ? new Float64Array(u.byteLength / 8) : new Float32Array(u.byteLength / 4);
  new Uint8Array(f.buffer).set(u);
  return f;
};
const mapOf = <V>(e: [number, V][] | null): Map<number, V> | undefined => e == null ? undefined : new Map(e);
const g = JSON.parse(readFileSync(outPath, "utf8"));
const src = {
  kd: { stat: new Float32Array(0), geom: un(g.geom), reveal: new Float32Array(0), paint: new Float32Array(0) },
  kcv: g.kcv, chainSamples: g.chainSamples.map((s: { pos: { t: string; b: string }; count: number } | null) => s ? { positions: un(s.pos), count: s.count } : null),
  crossings: g.crossings, fillHalf: g.fillHalf, margin: g.margin, fade: g.fade,
  joints: mapOf(g.joints), jointClear: g.jointClear ?? undefined,
  jointArcs: mapOf(g.jointArcs), jointLats: mapOf(g.jointLats), jointPartners: mapOf(g.jointPartners), jointWedges: mapOf(g.jointWedges),
};
const M = await import(/* @vite-ignore */ fsUrl(join(MASTER, "src/render/gpu_field/gf_look.ts")));
const V = new M.GfGapTable().values(src) as Float32Array;
const sha = createHash("sha256").update(Buffer.from(V.buffer, V.byteOffset, V.byteLength)).digest("hex");
console.log(`${outPath}: ${readFileSync(outPath).length} bytes, master sha ${sha} ${sha === fx.outSha ? "= page" : "!= page " + fx.outSha}`);
