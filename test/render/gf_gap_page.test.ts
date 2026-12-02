// K1643 s13: GfGapTable.values on two states captured from the live page (master 978dad133), with the joint data the
// s3 fixtures lack (jointArcs, jointLats, jointPartners, jointWedges: per-border rooms and pair corners): link D at rest
// with the flow on (`?196lh5l&rp=gf&gfh=1&snd=none`) and link A mid-drag. Each pin is the SHA-256 of the page's own
// table at the capture, and master's GfGapTable gives the same digest on the fixture as loaded here
// (.claude/probes/K1643s13/mkfx.ts writes the fixtures and checks that), so a change that moves any float fails here.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { GfGapTable, type GfGapSource } from "../../src/render/gpu_field/gf_look";

const PINS: Record<string, string> = {
  page_D_rest: "460701b9f57f4af75539e266ec4270f803b7c799a4d7d107f3345f54b9550e59",
  page_A_drag: "c4d45dcd4f6f6ae0066d7b00a49044523c9c9c974b37e2fd7ca719c8c8ae979d",
};

type B64 = { t: string; b: string };
const un = (a: B64): Float32Array | Float64Array => {
  const u = Buffer.from(a.b, "base64");
  const f = a.t === "Float64Array" ? new Float64Array(u.byteLength / 8) : new Float32Array(u.byteLength / 4);
  new Uint8Array(f.buffer).set(u);
  return f;
};
const mapOf = <V>(e: [number, V][] | null): Map<number, V> | undefined => e == null ? undefined : new Map(e);

function fixture(name: string): { src: GfGapSource; outSha: string } {
  const g = JSON.parse(readFileSync(fileURLToPath(new URL(`./gf_gap_fixtures/${name}.json`, import.meta.url)), "utf8"));
  const src = {
    kd: { stat: new Float32Array(0), geom: un(g.geom), reveal: new Float32Array(0), paint: new Float32Array(0) },
    kcv: g.kcv,
    chainSamples: g.chainSamples.map((s: { pos: B64; count: number } | null) => s ? { positions: un(s.pos), count: s.count } : null),
    crossings: g.crossings, fillHalf: g.fillHalf, margin: g.margin, fade: g.fade,
    joints: mapOf(g.joints), jointClear: g.jointClear ?? undefined,
    jointArcs: mapOf(g.jointArcs), jointLats: mapOf(g.jointLats), jointPartners: mapOf(g.jointPartners), jointWedges: mapOf(g.jointWedges),
  } as unknown as GfGapSource;
  return { src, outSha: g.outSha };
}
const sha256 = (a: Float32Array): string => createHash("sha256").update(Buffer.from(a.buffer, a.byteOffset, a.byteLength)).digest("hex");

describe("K1643 s13: GfGapTable.values on live page states with joints (0 differing floats)", () => {
  for (const name of Object.keys(PINS)) {
    it(`${name}: the page's digest, on a fresh table and on a reused one`, () => {
      const { src, outSha } = fixture(name);
      expect(outSha).toBe(PINS[name]);
      expect(src.jointArcs?.size ?? 0).toBeGreaterThan(0);
      const T = new GfGapTable();
      const V = T.values(src);
      expect(sha256(V)).toBe(PINS[name]);
      // the app reuses one table and its output buffer install after install
      expect(sha256(T.values(src, V))).toBe(PINS[name]);
    }, 120000);
  }
});
