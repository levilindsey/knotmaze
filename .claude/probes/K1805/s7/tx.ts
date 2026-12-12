// K1805 s7: translate every backdrop / ripple source through wgTranslate + wgCheck, report failures.
import * as naga from "naga-wasm";
import { BG_VS, BLIT_WG, bgProgramIds, rippleComp } from "../../../../src/render/gpu_field/gf_backdrop";
import { effectFragment } from "../../../../src/render/background_shaders";
import { COMP_FS, packComp } from "../../../../src/render/gpu_field/gf_pass";
import { LOOK_COMP_FS } from "../../../../src/render/gpu_field/gf_look";
import { wgCheck, wgPort, wgTranslate, type WgStage } from "../../../../src/render/gpu_field/wgsl/translate";
const srcs: [string, WgStage, string][] = [["bgvs", "vertex", BG_VS], ["blit", "fragment", BLIT_WG]];
for (const id of bgProgramIds()) srcs.push([`bg-${id}`, "fragment", effectFragment(id)]);
srcs.push(["rcomp", "fragment", rippleComp(packComp(COMP_FS))], ["rlcomp", "fragment", rippleComp(packComp(LOOK_COMP_FS))]);
const show = process.argv[2];
for (const [n, st, s] of srcs) {
  try {
    const { wgsl, layout } = wgTranslate(naga as never, s, st);
    wgCheck(naga as never, wgsl);
    console.log("OK", n, s.length, JSON.stringify({ size: layout.size, tex: layout.tex, smp: layout.smpBinding, loose: layout.loose.map((l) => l.name + "@" + l.offset) }));
    if (show === n) console.log(wgsl);
  } catch (e) {
    console.log("FAIL", n, ((e as { formatted?: string }).formatted ?? String(e)).slice(0, 600));
    if (show === n) console.log(wgPort(s, st).glsl450);
  }
}
