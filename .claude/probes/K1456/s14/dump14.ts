// K1456 S14: write the first picture's three programs (look + reveal set: passes C, A', B), the look-only set's
// passes and both full programs, plus GF_VS, to out/src/ for offline FXC (s7's hlsl.mjs + fxc.ps1).
//   node scripts/run_node.mjs .claude/probes/K1456/s14/dump14.ts [outDir]   (from the checkout)
import { mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { GF_VS, gfFs, homeForm, retryForm } from "../../../../src/render/gpu_field/gf_glsl";
import { lookForm } from "../../../../src/render/gpu_field/gf_look";
import { revealForm } from "../../../../src/render/gpu_field/gf_reveal";
import { packForm } from "../../../../src/render/gpu_field/gf_pass";
import { gfHalves } from "../../../../src/render/gpu_field/gf_halves";

{
  const out = process.argv[2] ?? ".claude/probes/K1456/s14/out/src";
  mkdirSync(out, { recursive: true });
  writeFileSync(`${out}/vs.glsl`, GF_VS);
  const hf = (s: string): string => retryForm(homeForm(s));
  const full = hf(gfFs(false, true, undefined));
  const h = (s: string): string => createHash("sha1").update(s).digest("hex").slice(0, 10);
  for (const [tag, src] of [["lookrev", packForm(lookForm(revealForm(full)))], ["look", packForm(lookForm(full))]] as const) {
    writeFileSync(`${out}/full_${tag}.frag`, src);
    const parts = gfHalves(src);
    parts.forEach((p, i) => { writeFileSync(`${out}/${tag}_${"cab"[i]}.frag`, p); console.log(`${tag}_${"cab"[i]} ${p.length} ${h(p)}`); });
  }
}
