// K1456 S6: write the app's full program (look, look+reveal; home + retry, packed) to out/ for reading by grep.
//   npx vitest run .claude/probes/K1456/s6/dump.test.ts
import { it } from "vitest";
import { mkdirSync, writeFileSync } from "node:fs";
import { gfFs, homeForm, retryForm } from "../../../../src/render/gpu_field/gf_glsl";
import { lookForm } from "../../../../src/render/gpu_field/gf_look";
import { revealForm } from "../../../../src/render/gpu_field/gf_reveal";
import { packForm, GF_TIERS, cornerPlan } from "../../../../src/render/gpu_field/gf_pass";

it("dump", () => {
  const out = ".claude/probes/K1456/s6/out";
  mkdirSync(out, { recursive: true });
  const hf = (s: string): string => retryForm(homeForm(s));
  const full = hf(gfFs(false, true, undefined));
  writeFileSync(`${out}/full_look.frag`, packForm(lookForm(full)));
  writeFileSync(`${out}/full_lookrev.frag`, packForm(lookForm(revealForm(full))));
  writeFileSync(`${out}/full_base.frag`, full);
  const plan = cornerPlan(GF_TIERS[0]);
  plan.forEach((e, i) => writeFileSync(`${out}/tier${i}_look.frag`, packForm(lookForm(hf(gfFs(false, true, e.tier, { reg: e.tier?.reg, unroll: e.tier?.unroll, pack: e.tier?.pack }))))));
});
