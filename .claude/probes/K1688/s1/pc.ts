import { packComp } from "../../../../src/render/gpu_field/gf_pass";
import { LOOK_COMP_FS } from "../../../../src/render/gpu_field/gf_look";
const s = packComp(LOOK_COMP_FS);
for (const l of s.split("\n")) if (/texelFetch|uSh|uGapM|vec4 c =/.test(l) && !l.startsWith("const float GF_U8")) console.log(l.slice(0, 220));
