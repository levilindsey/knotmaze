// K1805 s9b probe edit (patch.mjs WGSL_EDIT): naga's WGSL for `uMap.? * gl_FragCoord.? + uMap.?` (a mul then an add)
// becomes fma(...), to test whether the WebGL side's world position is a fused multiply-add (FXC's mad) where Dawn's
// is two roundings. Only where all three operands are lets bound to global.uMap or gl_FragCoord_1 in that function.
export function edit(src) {
  const from = "return { wgsl: naga.writeWgsl(mod, info), layout };";
  if (src.split(from).length !== 2) throw new Error("edit_fma_map: writeWgsl return not found once");
  return src.replace(from, "return { wgsl: gfFmaMapProbe(naga.writeWgsl(mod, info)), layout };") + `
function gfFmaMapProbe(w: string): string {
  return w.replace(/\\nfn [\\s\\S]*?(?=\\nfn |$)/g, (fn) => {
    const ok = new Set<string>();
    for (const m of fn.matchAll(/let (_e\\d+) = (global\\.uMap|gl_FragCoord_1);/g)) ok.add(m[1]);
    return fn.replace(/\\(\\((_e\\d+)\\.([xyzw]) \\* (_e\\d+)\\.([xyzw])\\) \\+ (_e\\d+)\\.([xyzw])\\)/g, (m0, a, ac, b, bc, c, cc) =>
      ok.has(a) && ok.has(b) && ok.has(c) ? \`fma(\${a}.\${ac}, \${b}.\${bc}, \${c}.\${cc})\` : m0);
  });
}
`;
}
