// K1456 S23 (from S22's dump22): write the quick tier's candidate programs (and the full look + reveal program they derive from) plus
// GF_VS to <outDir> for offline FXC (s7's hlsl.mjs, s14's b14.ps1).
//   node scripts/run_node.mjs .claude/probes/K1456/s23/dump23.ts <outDir>   (from the checkout)
// q_b: the quick tier as the app builds it (layersQ + the look cut to the own colour); q_a: candidate (a), q_b with
// no burial and no corner arcs; q_lay: layersQ with the full look; q_look: the full layers() with the cut look.
import { mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { GF_VS, gfFs, homeForm, retryForm } from "../../../../src/render/gpu_field/gf_glsl";
import { lookForm } from "../../../../src/render/gpu_field/gf_look";
import { revealForm } from "../../../../src/render/gpu_field/gf_reveal";
import { packForm } from "../../../../src/render/gpu_field/gf_pass";
import { quickForm } from "../../../../src/render/gpu_field/gf_quick";

{
  const out = process.argv[2] ?? ".claude/probes/K1456/s22/out/src";
  mkdirSync(out, { recursive: true });
  writeFileSync(`${out}/vs.glsl`, GF_VS);
  const full = packForm(lookForm(revealForm(retryForm(homeForm(gfFs(false, true, undefined))))));
  const h = (s: string): string => createHash("sha1").update(s).digest("hex").slice(0, 10);
  const progs: [string, string][] = [
    ["full_lookrev", full],
    ["q22", quickForm(full, { s22: true })],
    ["q23", quickForm(full, { qa: true })],
    ["q23_nosec", quickForm(full, { qa: true, cut: "sec" })],
    ["q23_noarm", quickForm(full, { qa: true, cut: "arm" })],
    ["q23_notan", quickForm(full, { qa: true, cut: "tan" })],
    ["q23_nogap", quickForm(full, { qa: true, cut: "gap" })],
    ["q23b", quickForm(full)],
    ["q23b_nosec", quickForm(full, { cut: "sec" })],
    ["q23b_nogap", quickForm(full, { cut: "gap" })],
  ].filter(([t]) => !process.argv[3] || new RegExp(process.argv[3]).test(t)) as [string, string][];
  for (const [tag, src] of progs) { writeFileSync(`${out}/${tag}.frag`, src); console.log(`${tag} ${src.length} ${h(src)}`); }
}
