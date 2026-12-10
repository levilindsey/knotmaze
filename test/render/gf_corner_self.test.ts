// K1627: a notch of paper cut into a junction's rounded corner (Levi's link ?3.FCBQ1H6L4-6NPbeg8HHN09w, 18 places on
// it). The corner's key is its nearer arm's z at the tangent point less uZt, and outside a gap window lkGap let every
// piece above that z cut it: the arm itself, where a crossing's depth tent beside the junction lifts the arm toward the
// junction. A corner label now skips its own chain within sx (K1460's selfEx) of the corner's arc, wrapped on a closed
// chain as lkNearOn's self crossing is; other threads still cut. The look's gap cut has no CPU mirror (eval.ts draws no
// gaps; gapCutAt twins lkCut, which is unchanged), so the programs' text is the pin.
import { describe, expect, it, vi } from "vitest";
vi.mock("../../src/render/paint_math", async (orig) => ({
  ...(await orig<typeof import("../../src/render/paint_math")>()),
  knotSection: (_D: unknown, _U: unknown, c: { ch: number }, ctrl: number, out: number[]) => { out[0] = ctrl; out[1] = c.ch; out[2] = 0; },
}));
vi.mock("../../src/render/paint_model", async (orig) => ({
  ...(await orig<typeof import("../../src/render/paint_model")>()),
  knotUniformValues: () => ({}),
}));
import { gfFs } from "../../src/render/gpu_field/gf_glsl";
import { cornerPlan, GF_TIERS } from "../../src/render/gpu_field/gf_pass";
import { revealForm } from "../../src/render/gpu_field/gf_reveal";
import { lookForm } from "../../src/render/gpu_field/gf_look";

// K1456 S16: lkGap's piece, slot and inherited loops are one; a piece trip names its chain o = PC(j), its point Q and
// its arc s = lkArc(o, Q) before the skip, and its cut is c1
const SKIP = "if (cSelf && o == cU) { float da = s - aU; if (cPer > 0.0) da -= cPer * floor(da / cPer + 0.5); if (abs(da) < sx) continue; }";
const NEAR_CALL = "vec3 N = lkNearOn(o, w0 ? sl.y : iNk[ii], w0 ? sl.z : iScn[ii], p, o == cU ? aU : -1.0, sx);";

describe("K1627 a corner's own arm does not cut the corner", () => {
  const T = GF_TIERS[0];
  const programs = [...cornerPlan(T).map((e) => gfFs(false, true, e.tier)), gfFs(false, true)];
  it("every program, alone and over the reveal form, keeps the corner's chain and skips it in lkGap's piece loop", () => {
    for (const src of programs) {
      for (const f of [lookForm(src), lookForm(revealForm(src))]) {
        // set only with the best configuration's label, and only for a corner (lkJ < 0); a piece label keeps -1
        expect(f).toContain("lkJb = lkJ; lkSb = lkS; lkKb = lkK; lkCs = labC >= 0 && lkJ < 0 ? labC : -1;");
        expect(f).toContain("int lkCs = -1;");
        expect(f.indexOf("int lkCs = -1;")).toBeLessThan(f.indexOf("vec2 lkGap("));
        expect(f).toContain("bool cSelf = lkCs >= 0 && lkCs == cU;");
        expect(f).toContain("if (cSelf) { vec4 cC0 = F(uOCh + 3 * cU); if (cC0.z > 0.5) cPer = F(uOV + int(cC0.x) + int(cC0.y) - 1).z; }");
        // the skip runs after the key test and before the piece's cut, inside lkGap's loop, once
        const g = f.slice(f.indexOf("vec2 lkGap("), f.indexOf("// K1500: today's marker-disc cut"));
        expect(g.split(SKIP).length).toBe(2);
        expect(g.indexOf("if (!(pkey[j] > key + uZt)) continue;\n      Q = lookQ(j, p); o = PC(j); d = pd[j]; s = lkArc(o, Q);\n      " + SKIP)).toBeGreaterThan(0);
        expect(g.indexOf(SKIP)).toBeLessThan(g.indexOf("float c1 = lkCut("));
        // the window's named over pass (lkNearOn) and lkFringe's piece calls are untouched
        expect(f).toContain(NEAR_CALL);
        // (K1673: the fringe's piece reaches lkGap through main's one site)
        expect(f).toContain("if (lab < 0 && (ink > 0.0 || cov > 0.0)) lkFj = lkFringeSel(p, lkCk);");
        expect(f).toContain("} else if (lkFj >= 0) { lkCq = lkQ0; lkCc = PC(lkFj); lkAr = lkArc(lkCc, lkCq); lkGo = true; }");
      }
    }
  });
  it("K1627 s3: the corner's other arm cuts it only above its own z at its tangent point, in the loop and as the named over pass", () => {
    const OTHER = "if (lkKib >= 0 && lkJb < 0) {\n    vec4 oK3 = F(uOK + 6 * lkKib + 3); vec4 oK4 = F(uOK + 6 * lkKib + 4);\n    bool oIsA = cU == int(oK3.x) && lkSb == oK3.z;\n    oC = oIsA ? int(oK3.y) : int(oK3.x);\n    oKey = max(key, (oIsA ? oK4.y : oK4.x) - uZt);\n  }";
    const LOOP = "if (o == oC && !(pkey[j] > oKey + uZt)) continue;";
    // (K1456 S16: the slot's test (w0) and the inherited windows' (off lkCF) are one line on the merged trip)
    const NEAR = "if (o == oC && (w0 || !lkCF) && !(zN - N.x * uZt / uH > oKey + uZt)) continue;";
    for (const src of programs) {
      for (const f of [lookForm(src), lookForm(revealForm(src))]) {
        const g = f.slice(f.indexOf("vec2 lkGap("), f.indexOf("// K1500: today's marker-disc cut"));
        // lkKib is -1 off a corner label (and on lkFringe's piece calls), so the reads run on corner pixels only
        expect(f).toContain("lkKib = labC >= 0 && lkJ < 0 ? lkKi : -1;");
        expect(g).toContain("int oC = -1; float oKey = key;\n  " + OTHER);
        // the table texels: 3 = (kCa, kCb, kSa, kSb), 4 = (kZa, kZb, ...); a corner label's lkS is its arm's kS
        expect(f).toContain("lkS = nearerA ? K3.z : K3.w;");
        expect(g.split(LOOP).length).toBe(2);
        expect(g.indexOf(SKIP + "\n      " + LOOP)).toBeGreaterThan(0);
        expect(g.indexOf(LOOP)).toBeLessThan(g.indexOf("float c1 = lkCut("));
        expect(g.indexOf(OTHER)).toBeLessThan(g.indexOf("for (int a = 0; a < np + 1 + iN; a++)"));
        expect(g.split(NEAR).length).toBe(2);
        expect(g.indexOf(NEAR_CALL + "\n      if (N.y < 0.0) continue;\n      Q = N.yz; d = N.x; s = lkArc(o, Q);\n      if (inh || o == oC) zN = depth(o, s, keyBin(o, s));\n      " + NEAR)).toBeGreaterThan(0);
      }
    }
  });
  it("the skip's arc wrap is lkNearOn's (nearest image on a closed chain)", () => {
    // the GLSL's da wrap, in JS: an arc just past the seam is near an arc just before it
    const wrap = (aJ: number, aU: number, per: number) => { let da = aJ - aU; if (per > 0) da -= per * Math.floor(da / per + 0.5); return da; };
    expect(wrap(0.1, 9.9, 10)).toBeCloseTo(0.2, 12);
    expect(wrap(9.9, 0.1, 10)).toBeCloseTo(-0.2, 12);
    expect(wrap(5, 0.1, 10)).toBeCloseTo(4.9, 12);
    expect(wrap(9.9, 0.1, 0)).toBeCloseTo(9.8, 12);
  });
});
