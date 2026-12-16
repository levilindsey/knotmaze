// K1805 s11d (rolldiff.ts): how many loop bounds wgRollLoops makes opaque in each default source's WGSL.
//   node scripts/run_node.mjs .claude/probes/K1805/s11d/rolldiff.ts
import * as naga from "naga-wasm";
import { gfDefaultSources } from "../../../../src/render/gpu_field/wgsl/sources";
import { wgKey, wgRollLoops, wgRolls, wgTranslate } from "../../../../src/render/gpu_field/wgsl/translate";

// "would" = what wgRollLoops makes opaque in any program (97adaab91 rolled them all); "rolled" = under wgRolls (9b528f498 on)
let total = 0;
let would = 0;
for (const s of gfDefaultSources()) {
  const p = wgTranslate(naga as never, s.src, s.stage, false).wgsl;
  const r = wgRollLoops(p);
  const n = wgRolls(s.src) ? r.n : 0;
  total += n;
  would += r.n;
  console.log(`${(await wgKey(s.src)).slice(0, 16)} ${s.name.padEnd(28)} ${s.stage.padEnd(8)} fc ${/gl_FragCoord_1/.test(p) ? 1 : 0} sample ${/textureSample/.test(p) ? 1 : 0} loops ${(p.match(/^\s*loop \{/gm) ?? []).length} would ${r.n} rolled ${n}`);
}
console.log(`total rolled ${total} (would ${would})`);
