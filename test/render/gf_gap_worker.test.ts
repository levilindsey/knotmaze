// K1774 s2: the gf build worker's gap table (gf_gap.ts gfGapBake, from the build's posted snapshot, in gf_build.ts
// gfKeysFor) equals main's (gf_app.ts gwSnap: GfGapTable.values on the renderer) bit for bit for the same snapshot, on
// real scenes. Each fixture (.claude/probes/K1774/capw74.mjs, a dev page with the bake kept on main, `gww = false`)
// holds, at one of main's bakes, what the worker's input is made of at that moment (lean_input.ts exportChain and
// exportPass on the same samples and passes, as gatherSceneInputLean makes it), the look's GfGapArg as gwSnap had it,
// the installed tables' gfJointArcs fields, and the SHA-256 of the table main baked: link A_4 mid-drag, D_1 at rest.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  gfGapBake, gfGapBakeFrom, gfGapGroups, gfGapHeadsOf, gfGapJointsOf, gfGapJointsPack, gfGapJointsUnpack, gfGapPack, gfGapPartOf, gfGapUnpack, type GfGapInput, type GfJointArcTables,
} from "../../src/render/gpu_field/gf_gap";
import { gfGapHeads } from "../../src/render/gpu_field/gf_inherit";
import { GfGapTable, gfGapSourceOf } from "../../src/render/gpu_field/gf_look";

type B64 = { t: string; b: string };
const un = (a: B64): ArrayLike<number> => {
  const u = Buffer.from(a.b, "base64");
  const C = (globalThis as unknown as Record<string, new (n: number) => ArrayLike<number> & { buffer: ArrayBuffer }>)[a.t];
  const per = (C as unknown as { BYTES_PER_ELEMENT: number }).BYTES_PER_ELEMENT;
  const f = new C(u.byteLength / per);
  new Uint8Array(f.buffer).set(u);
  return f;
};
const dir = fileURLToPath(new URL("./gf_gap_fixtures/", import.meta.url));
const names = readdirSync(dir).filter((f) => /^worker_.*\.json$/.test(f));
const sha = (V: Float32Array): string => createHash("sha256").update(Buffer.from(V.buffer, V.byteOffset, V.byteLength)).digest("hex");

function load(name: string) {
  const g = JSON.parse(readFileSync(dir + name, "utf8"));
  const input: GfGapInput = {
    chains: g.chains.map((c: { closed: boolean; count: number; positions: B64; totalLength: number; cal: B64; particles: number }) => ({
      closed: c.closed, count: c.count, positions: un(c.positions), totalLength: c.totalLength, controlArcLengths: un(c.cal), particles: { length: c.particles },
    })),
    crossings: g.crossings,
  };
  const T: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(g.T)) T[k] = typeof v === "number" ? v : un(v as B64);
  return { g, input, T: T as unknown as GfJointArcTables };
}

describe("K1774 s2: the worker's gap table is main's, bit for bit", () => {
  it("has fixtures", () => expect(names.length).toBeGreaterThanOrEqual(2));
  for (const name of names) {
    it(name, () => {
      const { g, input, T } = load(name);
      const B = gfGapBake(input, g.gw, T);
      expect(B.G[4]).toBe(g.nPos);
      expect(B.V.length).toBe(g.len);
      expect(sha(B.V)).toBe(g.sha);
      expect([B.G[0], B.G[1], B.G[2], B.G[3]]).toEqual([g.gw.fillHalf, g.gw.margin, g.gw.fade, g.gw.jointClear]);
      // gfInheritGw's chain heads from gwH are the ones the source gives (the inherited windows' layout)
      const src = gfGapSourceOf(input, g.gw, T);
      const a = gfGapHeads(gfGapHeadsOf(B.H)), b = gfGapHeads(src);
      expect(Array.from(a.gBase)).toEqual(Array.from(b.gBase));
      expect(Array.from(a.gCount)).toEqual(Array.from(b.gCount));
      expect(Array.from(a.gClosed)).toEqual(Array.from(b.gClosed));
      src.kcv.forEach((c, ch) => expect(gfGapHeadsOf(B.H).kcv[ch].arcPer).toBe(c.arcPer));
      // and the gap table main bakes on the same source (the moved GfGapTable, through gf_look's re-export)
      expect(sha(new GfGapTable().values(src))).toBe(g.sha);
    });
  }
});

// K1774 s3: the worker splits the bake by under chain across its slices (gf_worker.ts gapSplit): the parts, each baked
// from a structured clone of the slice's message, assemble to the same table for every split.
describe("K1774 s3: the split bake is the whole bake, bit for bit", () => {
  for (const name of names) {
    it(name, () => {
      const { g, input, T } = load(name);
      const J = gfGapJointsOf(T);
      const wire = { input: gfGapUnpack(structuredClone(gfGapPack(input))), J: J ? gfGapJointsUnpack(structuredClone(gfGapJointsPack(J))) : null };
      // the pack's float64 branch (positions not a Float32Array) hands back the same numbers too
      const in64 = gfGapUnpack(gfGapPack({ ...input, chains: input.chains.map((c) => ({ ...c, positions: Array.from(c.positions) })) }));
      for (let c = 0; c < input.chains.length; c++) {
        expect(Array.from(in64.chains[c].positions)).toEqual(Array.from(input.chains[c].positions));
        expect(Array.from(in64.chains[c].controlArcLengths)).toEqual(Array.from(input.chains[c].controlArcLengths));
      }
      const splits: number[][][] = [1, 2, 3, 5, 8].map((n) => gfGapGroups(input, n));
      const under = [...new Set(input.crossings.map((x) => x.under.chain))];
      splits.push([under.filter((c) => c % 3 === 0).reverse(), under.filter((c) => c % 3 === 1), under.filter((c) => c % 3 === 2).reverse()]);
      for (const groups of splits) {
        expect(groups.flat().sort((a, b) => a - b)).toEqual([...under].sort((a, b) => a - b));
        const parts = groups.map((ch) => structuredClone(gfGapPartOf(wire.input, g.gw, wire.J, ch)));
        const B = gfGapBakeFrom(input, g.gw, J, parts, 0);
        expect(B.G[4]).toBe(g.nPos);
        expect(B.V.length).toBe(g.len);
        expect(sha(B.V)).toBe(g.sha);
      }
      expect(gfGapGroups(input, 8).length).toBeGreaterThan(1);
    });
  }
});
