// K1456 S18: the uniform-block route (gf_ubo.ts). Every program form the app makes reads Ch, KC and K only
// through the block once rewritten (an index computed from uOCh, uOKC or uOK and read through F() would read the
// texture at the block's offset), and the block holds exactly the texture's values for those three sections.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { FieldScene } from "../../src/render/field/scene";
import { buildTables } from "../../src/render/gpu_field/tables";
import { packTables } from "../../src/render/gpu_field/gf_pack";
import { gfFs, homeForm, retryForm } from "../../src/render/gpu_field/gf_glsl";
import { lookForm } from "../../src/render/gpu_field/gf_look";
import { revealForm } from "../../src/render/gpu_field/gf_reveal";
import { gfHalves } from "../../src/render/gpu_field/gf_halves";
import { GF_TIERS, cornerPlan, packForm } from "../../src/render/gpu_field/gf_pass";
import { GF_F_DEF, GF_UBO_PARTS, packUbo, uboForm, uboLen, uboPart } from "../../src/render/gpu_field/gf_ubo";

const dir = join(__dirname, "field", "scenes");
const load = (n: string): FieldScene => {
  const s = JSON.parse(readFileSync(join(dir, n), "utf8")) as FieldScene;
  s.look.ctrlArc ??= 0.47;
  return s;
};
const count = (s: string, re: RegExp): number => (s.match(re) ?? []).length;

describe("gf_ubo", () => {
  it("uboLen: Direct3D's 4096-vec4 block; too small a block is no route", () => {
    expect(uboLen(65536)).toBe(4096);
    expect(uboLen(1 << 20)).toBe(4096);
    expect(uboLen(16384)).toBe(1024);
    expect(uboLen(4096)).toBe(256);
    expect(uboLen(4000)).toBe(0);
    expect(uboLen(0)).toBe(0);
    expect(uboLen(NaN)).toBe(0);
  });

  it("uboForm: every app program form reads Ch, KC and K only through the block", () => {
    const hf = (s: string): string => retryForm(homeForm(s));
    const bases: { src: string; full: boolean }[] = [];
    for (const h of [(s: string): string => s, homeForm, hf]) {
      // the halves split the app's text (home and retry on); the other bases' full programs stay whole here
      bases.push({ src: h(gfFs(false, true, undefined)), full: h === hf });
      for (const t of GF_TIERS) for (const { tier } of cornerPlan(t)) bases.push({ src: h(gfFs(false, true, tier)), full: false });
    }
    const forms = [(s: string): string => s, revealForm, lookForm, (s: string): string => lookForm(revealForm(s))];
    let n = 0;
    for (const b of bases) for (const [fi, f] of forms.entries()) {
      const fsrc = packForm(f(b.src));
      // GfPass's make: a look set's full program as passes C, A and B (gf_halves.ts)
      for (const p of [fsrc, ...(b.full && fi >= 2 ? gfHalves(fsrc) : [])]) {
        expect(p.includes(GF_F_DEF)).toBe(true);
        expect(p.includes("FU(")).toBe(false);
        const reads = count(p, /\bF\(uO(Ch|KC|K)\b/g);
        const u = uboForm(p, 4096);
        expect(uboForm(p, 0)).toBe(p);
        expect(count(u, /\bFU\(uO(Ch|KC|K)\b/g)).toBe(reads);
        expect(count(u, /\bF\(uO(Ch|KC|K)\b/g)).toBe(0);
        // one member: ANGLE's Direct3D makes it a StructuredBuffer (a second member, a cbuffer, compiled slower)
        expect(count(u, /uniform GfU \{ highp vec4 uFU\[4096\]; \};/g)).toBe(1);
        // no other use of the three offsets than the uniform declaration and the block reads
        const rest = u.replace(/uniform int [^;]*;/g, "").replace(/\bFU\(uO(Ch|KC|K)\b/g, "");
        expect(count(rest, /\buO(Ch|KC|K)\b/g)).toBe(0);
        // the rest of the text is unchanged
        expect(u.replace(/layout\(std140\) uniform GfU[^\n]*\nvec4 FU[^\n]*\n/, "").replace(/\bFU\(/g, "F(")).toBe(p);
        n++;
      }
    }
    expect(n).toBeGreaterThan(20);
  });

  it("uboPart: passes C and A take the block; B, the tiers and whole programs keep the texture (K1456 S26)", () => {
    expect(GF_UBO_PARTS).toEqual([0, 1]);
    const fsrc = packForm(lookForm(revealForm(retryForm(homeForm(gfFs(false, true, undefined))))));
    const [c, a, b] = gfHalves(fsrc);
    expect(uboPart(c, 0, 4096)).toBe(uboForm(c, 4096));
    expect(uboPart(a, 1, 4096)).toBe(uboForm(a, 4096));
    expect(uboPart(c, 0, 4096)).not.toBe(c);
    expect(uboPart(a, 1, 4096)).not.toBe(a);
    expect(uboPart(b, 2, 4096)).toBe(b);
    expect(uboPart(fsrc, undefined, 4096)).toBe(fsrc);
    const tier = packForm(lookForm(gfFs(false, true, cornerPlan(GF_TIERS[0])[0].tier)));
    expect(uboPart(tier, undefined, 4096)).toBe(tier);
    expect(uboPart(c, 0, 0)).toBe(c);
  });

  for (const name of ["k42.json", "x4_ends.json", "kink.json", "j_pair_cross.json"]) {
    it(`packUbo: ${name}'s Ch, KC and K equal the texture's`, () => {
      const P = packTables(buildTables(load(name), { aa: 0.5 / 320 }));
      const ks = Object.keys(P.o);
      // packUbo reads each section's length up to the next section (gf_pack.ts's order)
      expect(ks[ks.indexOf("ch") + 1]).toBe("v");
      expect(ks[ks.indexOf("k") + 1]).toBe("chk");
      expect(ks[ks.indexOf("kc") + 1]).toBe("kb");
      const o = P.o as unknown as Record<string, number>;
      const U = packUbo(P, 4096)!;
      expect(U).not.toBeNull();
      const lens = { ch: o.v - o.ch, kc: o.kb - o.kc, k: o.chk - o.k };
      expect(U.used).toBe(lens.ch + lens.kc + lens.k);
      for (const s of ["ch", "kc", "k"] as const) {
        for (let i = 0; i < 4 * lens[s]; i++) expect(U.data[4 * U.o[s] + i]).toBe(P.data[4 * o[s] + i]);
      }
      expect(packUbo(P, U.used - 1)).toBeNull();
      expect(packUbo(P, 0)).toBeNull();
      const again = packUbo(P, 4096, U)!;
      expect(again.data).toBe(U.data);
    });
  }
});
