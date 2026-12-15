// K1805 s9b probe edit (patch.mjs WGSL_EDIT): the world position on WebGPU computed as WebGL's fused multiply-add,
// emulated exactly (Dekker's two-product + a compensated sum: Dawn compiles with IEEE strictness, so a WGSL fma is two
// roundings there). x = fma(uMap.x, fragX, uMap.y); y = fma(uMap.z, H - fragY, uMap.w) with WebGL's own map (gf_pass.ts
// passes it unflipped here) and H hard-coded to the A_4 capture's target height (1600; probe only).
const H = process.env.EMU_H ?? "1600.0";
const FN = `
fn gfFmaE(a: f32, b: f32, c: f32) -> f32 {
  let p = a * b;
  let ca = 4097.0 * a; let ah = ca - (ca - a); let al = a - ah;
  let cb = 4097.0 * b; let bh = cb - (cb - b); let bl = b - bh;
  let e = (((ah * bh - p) + ah * bl) + al * bh) + al * bl;
  let s = p + c;
  let bb = s - p;
  let t = (p - (s - bb)) + (c - bb);
  return s + (t + e);
}
`;
export function edit(src) {
  const from = "return { wgsl: naga.writeWgsl(mod, info), layout };";
  if (src.split(from).length !== 2) throw new Error("edit_emu_map: writeWgsl return not found once");
  return src.replace(from, "return { wgsl: gfEmuMapProbe(naga.writeWgsl(mod, info)), layout };") + `
function gfEmuMapProbe(w: string): string {
  let n = 0;
  const out = w.replace(/\\nfn [\\s\\S]*?(?=\\nfn |$)/g, (fn) => {
    const um = new Set<string>(), fc = new Set<string>();
    for (const m of fn.matchAll(/let (_e\\d+) = global\\.uMap;/g)) um.add(m[1]);
    for (const m of fn.matchAll(/let (_e\\d+) = gl_FragCoord_1;/g)) fc.add(m[1]);
    return fn.replace(/\\(\\((_e\\d+)\\.([xyzw]) \\* (_e\\d+)\\.([xyzw])\\) \\+ (_e\\d+)\\.([xyzw])\\)/g, (m0, a, ac, b, bc, c, cc) => {
      if (!um.has(a) || !fc.has(b) || !um.has(c)) return m0;
      n++;
      if (ac === "x" && bc === "x" && cc === "y") return \`gfFmaE(\${a}.x, \${b}.x, \${c}.y)\`;
      if (ac === "z" && bc === "y" && cc === "w") return \`gfFmaE(\${a}.z, (${H} - \${b}.y), \${c}.w)\`;
      return m0;
    });
  });
  return n ? out + ${JSON.stringify(FN)} : out;
}
`;
}
export const extra = {
  "src/render/gpu_field/gf_pass.ts": (s) => {
    const from = "const wmap: GfMap = [map[0], map[1], -map[2], map[2] * H + map[3]];";
    if (s.split(from).length !== 2) throw new Error("edit_emu_map: wmap line not found once");
    return s.replace(from, "const wmap: GfMap = [map[0], map[1], map[2], map[3]]; void H;");
  },
};
