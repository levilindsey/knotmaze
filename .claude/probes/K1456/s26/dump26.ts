// K1456 S26: write the app's three full programs (gf_halves.ts parts C, A, B of the look + reveal set) as the pass
// builds them, plus GF_VS, to <outDir>: lookrev_{c,a,b}.frag (the route the checkout's GfPass takes on Direct3D,
// uboForm included when the checkout has it, n = 4096 as ANGLE's D3D11 reports 65536 bytes) and, with "tex",
// the texture route (uboForm skipped) as lookrev_{c,a,b}_tex.frag.
//   node scripts/run_node.mjs .claude/probes/K1456/s26/dump26.ts <outDir>   (from the checkout)
import { mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { GF_VS, gfFs, homeForm, retryForm } from "../../../../src/render/gpu_field/gf_glsl";
import { lookForm } from "../../../../src/render/gpu_field/gf_look";
import { revealForm } from "../../../../src/render/gpu_field/gf_reveal";
import { packForm } from "../../../../src/render/gpu_field/gf_pass";
import { gfHalves } from "../../../../src/render/gpu_field/gf_halves";

const out = process.argv[2] ?? ".claude/probes/K1456/s26/out/src";
mkdirSync(out, { recursive: true });
writeFileSync(`${out}/vs.glsl`, GF_VS);
const h = (s: string): string => createHash("sha1").update(s).digest("hex").slice(0, 10);
const full = packForm(lookForm(revealForm(retryForm(homeForm(gfFs(false, true, undefined))))));
const parts = gfHalves(full);
let ubo: ((src: string, n: number, part?: number) => string) | null = null;
try { ubo = (await import("../../../../src/render/gpu_field/gf_ubo")).uboForm as typeof ubo; } catch { ubo = null; }
["c", "a", "b"].forEach((n, i) => {
  const tex = parts[i];
  const app = ubo ? ubo(tex, 4096, i) : tex;
  writeFileSync(`${out}/lookrev_${n}.frag`, app);
  writeFileSync(`${out}/lookrev_${n}_tex.frag`, tex);
  console.log(`lookrev_${n} ${app.length} ${h(app)}  tex ${tex.length} ${h(tex)}${app === tex ? " (same)" : ""}`);
});
