// K1774 s3: the gap bake's pieces on the worker fixtures (A_drag, D1_rest): joints, source, part (whole and per group
// of gfGapGroups(n)), assemble, and the wire + structured clone a slice's message costs. Medians of 15 after 5 warm.
import { appendFileSync, readFileSync, readdirSync } from "node:fs";
import { it } from "vitest";
import { GfGapTable, gfGapBake, gfGapGroups, gfGapJointsOf, gfGapPartOf, gfGapPack, gfGapSourceWith, gfGapUnpack, type GfGapInput, type GfJointArcTables } from "../../../src/render/gpu_field/gf_gap";
type B64 = { t: string; b: string };
const un = (a: B64): ArrayLike<number> => {
  const u = Buffer.from(a.b, "base64");
  const C = (globalThis as unknown as Record<string, new (n: number) => ArrayLike<number> & { buffer: ArrayBuffer }>)[a.t];
  const f = new C(u.byteLength / (C as unknown as { BYTES_PER_ELEMENT: number }).BYTES_PER_ELEMENT); new Uint8Array(f.buffer).set(u); return f;
};
const dir = "test/render/gf_gap_fixtures/";
const med = (f: () => void): number => { for (let i = 0; i < 5; i++) f(); const v: number[] = []; for (let i = 0; i < 15; i++) { const t = performance.now(); f(); v.push(performance.now() - t); } v.sort((a, b) => a - b); return v[7]; };
it("bench", () => {
  for (const name of readdirSync(dir).filter((f) => /^worker_.*\.json$/.test(f))) {
    const g = JSON.parse(readFileSync(dir + name, "utf8"));
    const input: GfGapInput = { chains: g.chains.map((c: any) => ({ closed: c.closed, count: c.count, positions: un(c.positions), totalLength: c.totalLength, controlArcLengths: un(c.cal), particles: { length: c.particles } })), crossings: g.crossings };
    const T: Record<string, unknown> = {}; for (const [k, v] of Object.entries(g.T)) T[k] = typeof v === "number" ? v : un(v as B64);
    const TT = T as unknown as GfJointArcTables;
    const J = gfGapJointsOf(TT)!;
    const src = gfGapSourceWith(input, g.gw, J);
    const P = new GfGapTable().part(src);
    const r: string[] = [name, `whole ${med(() => gfGapBake(input, g.gw, TT)).toFixed(2)}`, `joints ${med(() => gfGapJointsOf(TT)).toFixed(2)}`,
      `source ${med(() => gfGapSourceWith(input, g.gw, J)).toFixed(2)}`, `part ${med(() => new GfGapTable().part(src)).toFixed(2)}`,
      `assemble ${med(() => new GfGapTable().assemble(src, P)).toFixed(2)}`, `pack ${med(() => gfGapPack(input)).toFixed(2)}`, `pack+clone ${med(() => structuredClone({ F: gfGapPack(input), J })).toFixed(2)}`, `oldwire+clone ${med(() => structuredClone({ i: { chains: input.chains.map((c) => ({ ...c, particles: { length: c.particles.length } })), crossings: input.crossings }, J })).toFixed(2)}`];
    for (const n of [4, 8]) {
      const G = gfGapGroups(input, n);
      r.push(`n${n} groups ${G.map((ch) => med(() => gfGapPartOf(input, g.gw, J, ch)).toFixed(1)).join("/")}`);
      const U = gfGapUnpack(structuredClone(gfGapPack(input)));
      r.push(`n${n} packed ${G.map((ch) => med(() => gfGapPartOf(U, g.gw, J, ch)).toFixed(1)).join("/")} f32 ${U.chains[0].positions instanceof Float32Array}`);
    }
    appendFileSync(process.env.BENCH_OUT ?? "bench74.txt", r.join(" | ") + "\n");
  }
});
