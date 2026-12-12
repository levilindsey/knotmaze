import { COMP_FS, packComp } from "../../../../src/render/gpu_field/gf_pass";
import { LOOK_COMP_FS } from "../../../../src/render/gpu_field/gf_look";
const c = packComp(COMP_FS).split("\n");
console.log(c.map((l, i) => `${i + 1}: ${l.slice(0, 220)}`).join("\n"));
console.log("=====");
const l = packComp(LOOK_COMP_FS).split("\n");
console.log(l.slice(12).map((x, i) => `${i + 13}: ${x.slice(0, 200)}`).join("\n"));
