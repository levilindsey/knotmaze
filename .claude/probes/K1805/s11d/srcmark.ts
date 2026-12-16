import { gfDefaultSources } from "../../../../src/render/gpu_field/wgsl/sources";
for (const s of gfDefaultSources()) {
  const loops = (s.src.match(/\bfor\s*\(/g) ?? []).length;
  console.log(`${s.name.padEnd(28)} ${s.stage.padEnd(8)} MAXP ${/\bMAXP\b/.test(s.src) ? 1 : 0} MAXK ${/\bMAXK\b/.test(s.src) ? 1 : 0} for ${loops} len ${s.src.length}`);
}
