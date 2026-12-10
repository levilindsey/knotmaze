// K1456 S9: write the look+reveal set's full program and its passes (gf_halves.ts) to out/src/ for the offline
// FXC timings (s7's hlsl.mjs + fxcbatch.ps1) and for reading by grep.
//   node scripts/run_node.mjs .claude/probes/K1456/s9/dump9.ts   (from the checkout)
import { mkdirSync, writeFileSync } from "node:fs";
import { gfFs, homeForm, retryForm } from "../../../../src/render/gpu_field/gf_glsl";
import { lookForm } from "../../../../src/render/gpu_field/gf_look";
import { revealForm } from "../../../../src/render/gpu_field/gf_reveal";
import { packForm } from "../../../../src/render/gpu_field/gf_pass";
import { gfHalves } from "../../../../src/render/gpu_field/gf_halves";

{
  const out = ".claude/probes/K1456/s9/out/src";
  mkdirSync(out, { recursive: true });
  const hf = (s: string): string => retryForm(homeForm(s));
  const full = hf(gfFs(false, true, undefined));
  for (const [tag, src] of [["lookrev", packForm(lookForm(revealForm(full)))], ["look", packForm(lookForm(full))]] as const) {
    writeFileSync(`${out}/full_${tag}.frag`, src);
    const parts = gfHalves(src);
    parts.forEach((p, i) => writeFileSync(`${out}/${tag}_${"cab"[i]}.frag`, p));
  }
}
