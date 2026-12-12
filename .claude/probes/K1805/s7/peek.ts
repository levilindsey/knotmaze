import { COMP_FS, packComp } from "../../../../src/render/gpu_field/gf_pass";
import { LOOK_COMP_FS } from "../../../../src/render/gpu_field/gf_look";
for (const [n, s] of [["comp", packComp(COMP_FS)], ["look", packComp(LOOK_COMP_FS)]] as const) {
  const lines = s.split("\n");
  console.log(n, "lines", lines.length, "fragcoord", (s.match(/gl_FragCoord/g) ?? []).length, "main", (s.match(/void\s+main\s*\([^)]*\)\s*\{/g) ?? []), "outs", s.match(/^out .*$/gm), "returns", (s.match(/\breturn\b[^;]*;/g) ?? []).length);
  lines.forEach((l, i) => { if (/gl_FragCoord|void main|return|^out|^uniform/.test(l)) console.log("  ", i + 1, l.trim().slice(0, 150)); });
}

