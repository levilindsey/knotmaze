// K1805 s2: a gf fragment program's GLSL ES 300 text as Vulkan-style GLSL 450, the input naga's GLSL frontend takes
// (gf_wgpu_worker.ts then writes WGSL). The rewrites of K1456 S33's port33.mjs, nothing else touched:
//   - loose `uniform <T> a, b;` statements -> one std140 block `Loose` (group 0 binding 0), members in source order;
//   - `layout(std140) uniform GfU {...}` (K1456 S18's block) -> group 0 binding 1;
//   - `uniform [highp] (u)sampler2D X;` -> `(u)texture2D X_t` (group 0, bindings from 2) and
//     `#define X (u)sampler2D(X_t, gSmp)` (gf only texelFetch-es: WGSL textureLoad, no sampling), one `sampler gSmp`;
//   - an `out` with no location gets location 0 (the composites' `out vec4 o;`);
//   - `#version 300 es` -> `#version 450`, the precision statements and qualifiers dropped (everything is highp);
//   - first, the conditionals resolved (wgResolve), so a declaration under an undefined #ifdef (SPLIT2's uP0..uP3)
//     is not read.
// Pure: no DOM, no WebGPU (tested in Node).

export interface WgLoose { type: string; name: string; n: number; offset: number }
export interface WgTex { name: string; u: boolean; binding: number }
export interface WgLayout {
  /** the Loose block's bytes (std140, a multiple of 16) */
  size: number;
  loose: WgLoose[];
  tex: WgTex[];
  smpBinding: number;
  /** whether the program declares the GfU block (binding 1) */
  ubo: boolean;
}

// std140 [size, alignment] of the scalar and vector types gf's programs declare
const SZ: Record<string, [number, number]> = {
  float: [4, 4], int: [4, 4], uint: [4, 4], vec2: [8, 8], ivec2: [8, 8], uvec2: [8, 8], vec3: [12, 16], ivec3: [12, 16],
  uvec3: [12, 16], vec4: [16, 16], ivec4: [16, 16], uvec4: [16, 16],
};

/** The scalar kind a std140 member's lanes hold (the uploader's typed view). */
export function wgLaneKind(type: string): "f" | "i" | "u" {
  return type.startsWith("i") ? "i" : type.startsWith("u") ? "u" : "f";
}
/** Lanes per element (vec3 = 3; std140 pads it, the writer skips the pad). */
export function wgLanes(type: string): number {
  const m = type.match(/(\d)$/);
  return m ? +m[1] : 1;
}

// A #if expression: integers, defined(X), unary ! - ~, the C binary operators, parentheses.
function ppEval(expr: string, defs: Map<string, string>): number {
  let e = expr.replace(/\/\/.*$/, "").replace(/\/\*.*?\*\//g, "");
  e = e.replace(/defined\s*\(\s*(\w+)\s*\)|defined\s+(\w+)/g, (_m, a?: string, b?: string) => (defs.has((a ?? b)!) ? "1" : "0"));
  for (let k = 0; k < 8 && /[A-Za-z_]/.test(e); k++) e = e.replace(/\b[A-Za-z_]\w*\b/g, (n) => defs.get(n)?.trim() || "0");
  const tk = e.match(/\d+\.?\d*(?:[eE][-+]?\d+)?[uU]?|&&|\|\||<<|>>|<=|>=|==|!=|[-+*/%<>&|^!~()]/g) ?? [];
  let i = 0;
  const BIN: [string[], (a: number, b: number, op: string) => number][] = [
    [["||"], (a, b) => +(!!a || !!b)], [["&&"], (a, b) => +(!!a && !!b)], [["|"], (a, b) => a | b], [["^"], (a, b) => a ^ b],
    [["&"], (a, b) => a & b], [["==", "!="], (a, b, o) => +(o === "==" ? a === b : a !== b)],
    [["<", ">", "<=", ">="], (a, b, o) => +(o === "<" ? a < b : o === ">" ? a > b : o === "<=" ? a <= b : a >= b)],
    [["<<", ">>"], (a, b, o) => (o === "<<" ? a << b : a >> b)], [["+", "-"], (a, b, o) => (o === "+" ? a + b : a - b)],
    [["*", "/", "%"], (a, b, o) => (o === "*" ? a * b : o === "/" ? Math.trunc(a / b) : a % b)],
  ];
  const un = (): number => {
    const t = tk[i++];
    if (t === "!") return +!un();
    if (t === "-") return -un();
    if (t === "~") return ~un();
    if (t === "+") return un();
    if (t === "(") { const v = bin(0); i++; return v; }
    if (t === undefined || !/^\d/.test(t)) throw new Error("wgPort: #if " + expr);
    return parseFloat(t);
  };
  const bin = (l: number): number => {
    if (l >= BIN.length) return un();
    let a = bin(l + 1);
    while (i < tk.length && BIN[l][0].includes(tk[i])) { const op = tk[i++]; a = BIN[l][1](a, bin(l + 1), op); }
    return a;
  };
  return bin(0);
}

/** The text with its conditionals resolved (inactive lines and the #if/#else/#endif lines dropped; #define and
 *  #undef kept where active), so the uniform scan below sees only the declarations the program compiles. */
export function wgResolve(src: string): string {
  const defs = new Map<string, string>();
  const out: string[] = [];
  // per open #if: [the enclosing region is live, a branch was taken, this branch is live]
  const st: [boolean, boolean, boolean][] = [];
  const live = () => st.length === 0 || st[st.length - 1][2];
  for (const line of src.split("\n")) {
    const m = line.match(/^\s*#\s*(\w+)\s*(.*)$/);
    const d = m?.[1];
    if (d === "if" || d === "ifdef" || d === "ifndef") {
      const outer = live();
      const v = outer && (d === "if" ? !!ppEval(m![2], defs) : defs.has(m![2].trim().split(/\s/)[0]) === (d === "ifdef"));
      st.push([outer, v, v]);
    } else if (d === "elif") {
      const t = st[st.length - 1];
      const v = t[0] && !t[1] && !!ppEval(m![2], defs);
      t[2] = v; t[1] = t[1] || v;
    } else if (d === "else") {
      const t = st[st.length - 1];
      t[2] = t[0] && !t[1]; t[1] = true;
    } else if (d === "endif") {
      st.pop();
    } else if (live()) {
      if (d === "define") {
        const dm = m![2].match(/^(\w+)(\([^)]*\))?\s*(.*)$/);
        if (dm) defs.set(dm[1], dm[2] ? "1" : dm[3]);
      } else if (d === "undef") defs.delete(m![2].trim());
      out.push(line);
    }
  }
  if (st.length) throw new Error("wgPort: unbalanced #if");
  return out.join("\n");
}

export function wgPort(src0: string): { glsl450: string; layout: WgLayout } {
  let src = wgResolve(src0.replace(/\r\n/g, "\n"));
  const loose: Omit<WgLoose, "offset">[] = [];
  const tex: { name: string; u: boolean }[] = [];
  src = src.replace(/^precision\s+\w+\s+u?sampler2D\s*;\s*$/gm, "");
  src = src.replace(/(?<=^|[;\n}])()(\s*)uniform\s+([^;{]+);/g, (_m, pre: string, ws: string, body0: string) => {
    const body = body0.trim().replace(/\b(highp|mediump|lowp)\s+/g, "");
    const sm = body.match(/^(u?)sampler2D\s+(\w+)$/);
    if (sm) {
      tex.push({ name: sm[2], u: !!sm[1] });
      const b = 2 + tex.length - 1;
      return `${pre}${ws}layout(set = 0, binding = ${b}) uniform ${sm[1]}texture2D ${sm[2]}_t;\n#define ${sm[2]} ${sm[1]}sampler2D(${sm[2]}_t, gSmp)\n`;
    }
    const tm = body.match(/^(\w+)\s+(.+)$/);
    if (!tm || !SZ[tm[1]]) throw new Error("wgPort: uniform? " + body);
    for (const d of tm[2].split(",")) {
      const am = d.trim().match(/^(\w+)(?:\s*\[\s*(\d+)\s*\])?$/);
      if (!am) throw new Error("wgPort: declaration? " + d);
      loose.push({ type: tm[1], name: am[1], n: am[2] ? +am[2] : 0 });
    }
    return `${pre}${ws}/*U*/`;
  });
  const ubo = /layout\(std140\)\s*uniform\s+GfU/.test(src);
  src = src.replace(/layout\(std140\)\s*uniform\s+GfU/, "layout(std140, set = 0, binding = 1) uniform GfU");
  let o = 0;
  const lay: WgLoose[] = loose.map((u) => {
    const [s, a] = SZ[u.type];
    const al = u.n ? 16 : a;
    o = Math.ceil(o / al) * al;
    const r = { ...u, offset: o };
    o += u.n ? 16 * u.n : s;
    return r;
  });
  const members = loose.length ? loose.map((u) => `  ${u.type} ${u.name}${u.n ? `[${u.n}]` : ""};`).join("\n") : "  float gfLoosePad;";
  const size = Math.max(16, Math.ceil(o / 16) * 16);
  const block = `layout(std140, set = 0, binding = 0) uniform Loose {\n${members}\n};\n` +
    `layout(set = 0, binding = ${2 + tex.length}) uniform sampler gSmp;\n`;
  // the block goes before the first declaration that could use a uniform
  const at = src.search(/^uniform|^layout\(set|^layout\(std140|^\/\*U\*\//m);
  if (at < 0) throw new Error("wgPort: no uniform found");
  src = src.slice(0, at) + block + src.slice(at);
  src = src.replace(/^#version 300 es/, "#version 450");
  src = src.replace(/^out\s+(highp\s+|mediump\s+|lowp\s+)?(\w+)\s+(\w+)\s*;/gm, "layout(location = 0) out $2 $3;");
  src = src.replace(/^precision\s+\w+\s+\w+\s*;\s*$/gm, "").replace(/\b(highp|mediump|lowp)\b/g, "");
  return { glsl450: src, layout: { size, loose: lay, tex: tex.map((t, i) => ({ ...t, binding: 2 + i })), smpBinding: 2 + tex.length, ubo } };
}
