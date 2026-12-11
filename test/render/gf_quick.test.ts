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
    // the stubs: no crossing gap, no route band
    expect(q).toMatch(/vec2 lkGap\(float key, vec2 p, vec2 qU, int cU\) \{\n {2}return vec2\(0\.0\);\n\}/);
    expect(q.length).toBeLessThan(full.length);
  });

  it("throws on text it does not expect", () => {
    expect(() => quickForm("void main() {}\n")).toThrow(/quickForm/);
  });
});
