// K1456 S22: the quick first tier's program (gf_quick.ts) is a transform of the look + reveal form's full program:
// it must keep applying to that text (it throws when a piece it expects moved) and never change the full text.
import { describe, expect, it } from "vitest";
import { gfFs, homeForm, retryForm } from "../../src/render/gpu_field/gf_glsl";
import { lookForm } from "../../src/render/gpu_field/gf_look";
import { revealForm } from "../../src/render/gpu_field/gf_reveal";
import { packForm } from "../../src/render/gpu_field/gf_pass";
import { quickForm } from "../../src/render/gpu_field/gf_quick";

describe("quickForm", () => {
  const full = packForm(lookForm(revealForm(retryForm(homeForm(gfFs(false, true, undefined))))));

  it("applies to the full program and leaves it alone", () => {
    const copy = full.slice();
    const q = quickForm(full);
    expect(full).toBe(copy);
    expect(q).not.toBe(full);
    expect(q).toContain("void layersQ(vec2 p) {");
    expect(q).toContain("      layersQ(p);\n");
    expect(q).not.toContain("      layers(p);\n");
    // K1456 S23: the faces buried at their outline points (qD), the crossing gap without windows, no route band
    expect(q).toContain("float qD(int m, vec2 q) {");
    expect(q).toMatch(/vec2 lkGap\(float key, vec2 p, vec2 qU, int cU\) \{\n {2}lkGF = false; float g = 0\.0;/);
    expect(q).not.toContain("lkWinSl(cU, qU");
    // the shadow's over edge comes out of the gap's one loop
    expect(q).toMatch(/float lkOverEdge\(float kL, float gp\) \{\n {2}return qOE;\n\}/);
    expect(q).toContain("float qOE = 0.0;\nvec2 lkGap(");
    expect(q).toMatch(/vec3 lkRoute\([^)]*\) \{\n {2}lkRI = 0\.0;/);
    expect(q.length).toBeLessThan(full.length);
    // S22's tier and the cost-table cuts still build
    const q22 = quickForm(full, { s22: true });
    expect(q22).toMatch(/vec2 lkGap\(float key, vec2 p, vec2 qU, int cU\) \{\n {2}return vec2\(0\.0\);\n\}/);
    expect(q22).not.toContain("float qD(");
    expect(q).not.toContain("qOutsideArms(");
    for (const cut of ["sec", "gap", "oe"]) expect(quickForm(full, { cut }).length).toBeLessThan(q.length);
    expect(quickForm(full, { cut: "gap" })).toMatch(/float lkOverEdge\(float kL, float gp\) \{\n {2}return 0\.0;\n\}/);
    const qa = quickForm(full, { qa: true });
    expect(qa).toContain("qOutsideArms(k, PC(j), q)");
    for (const cut of ["sec", "arm", "tan", "gap"]) expect(quickForm(full, { qa: true, cut }).length).toBeLessThan(qa.length);
  });

  it("throws on text it does not expect", () => {
    expect(() => quickForm("void main() {}\n")).toThrow(/quickForm/);
  });
});
