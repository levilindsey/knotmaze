// K1805 s3: gf's GLSL ES 300 programs as WGSL. Two steps:
//   1. wgPort: the text as Vulkan-style GLSL 450, the input naga's GLSL frontend takes, plus the layout a WebGPU
//      pipeline binds (K1456 S33's port33.mjs rewrites, first as K1805 s2's gf_wgpu_port.ts; this is a superset of
//      that module's API, so s2's draw code can import it unchanged):
//        - the conditionals resolved first (wgResolve), so a declaration under an undefined #ifdef is not read;
//        - loose `uniform <T> a, b;` statements -> one std140 block `Loose` (group 0 binding 0), members in source
//          order (a fragment program with none gets one pad float, so every fragment layout has the block);
//        - `layout(std140) uniform GfU {...}` (K1456 S18's block) -> group 0 binding 1;
//        - `uniform (u|i)sampler2D X;` -> `(u|i)texture2D X_t` (group 0, bindings from 2) plus
//          `#define X (u|i)sampler2D(X_t, gSmp)`, and one `sampler gSmp` after them (gf only texelFetch-es and asks
//          textureSize: WGSL textureLoad and textureDimensions, so the sampler is never sampled with);
//        - K1805 s7: a float sampler the text samples (`texture(X, ...)`: the backdrop's blit, gf_backdrop.ts) binds
//          a filterable texture (sample "float") and the program's sampler filters (layout.filter): the draw binds
//          a linear one there;
//        - an `out` with no location gets location 0 (the composites' `out vec4 o;`);
//        - `gl_VertexID` -> `int(gl_VertexIndex)` (the vertex shader);
//        - `#version 300 es` -> `#version 450`, precision statements and qualifiers dropped (all of gf is highp).
//        - K1805 s9b: the field pass's world map as an exact fused multiply-add on WebGL's row (wgFmaMap, below),
//          with one more Loose member, `gfFcH` (the target's height), after the others.
//      No other Y flip: WebGPU's framebuffer rows run top-down where GL's run bottom-up, and the WebGPU draw keeps the
//      GL memory order by flipping its scissor and the composite's uFlip (s2), so gl_FragCoord is left as it is.
//   2. wgTranslate: naga (parse, validate, write WGSL), K1805 s11d's wgRollLoops on its output (loop bounds made
//      opaque, same values: the driver's compile on every visit), then wgCheck: the WGSL text parsed and validated
//      again, so what a table holds is WGSL naga's own frontend accepts, not only what its writer produced.
// Pure: no DOM, no WebGPU, and naga is passed in (Node's build and tests load naga-wasm's node entry, a browser
// worker its wasm on demand), so importing this module downloads nothing.
import type { Module, ModuleInfo } from "naga-wasm";

export type WgStage = "vertex" | "fragment";

export interface WgLoose { type: string; name: string; n: number; offset: number }
/** The texture binding's WebGPU sample type: gf's float tables are RGBA32F / R32F, which WebGPU cannot filter; a
 *  float sampler the text samples (`texture()`, K1805 s7) is "float" (an 8-bit texture, filtered). */
export type WgSample = "unfilterable-float" | "uint" | "sint" | "float";
export interface WgTex { name: string; u: boolean; sample: WgSample; binding: number }
export interface WgLayout {
  /** the Loose block's bytes (std140, a multiple of 16; 0 when the program has no block: the vertex shader) */
  size: number;
  loose: WgLoose[];
  tex: WgTex[];
  /** the one sampler's binding (a "non-filtering" sampler, "filtering" with `filter`; -1 when the program has no
   *  block) */
  smpBinding: number;
  /** K1805 s7: present (true) when the text samples a texture: the sampler is a "filtering" one */
  filter?: true;
  /** whether the program declares the GfU block (binding 1) */
  ubo: boolean;
  /** the GfU block's bytes (0 without it) */
  uboSize: number;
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

const SAMPLE: Record<string, WgSample> = { "": "unfilterable-float", u: "uint", i: "sint" };

// ---- K1805 s6: the lazy-call rewrite (s4's `sc`: rw34.mjs, .claude/probes/K1805/s4/ on branch k1805-s4) ----
// naga's GLSL frontend does not short-circuit a call: `if (a && f(x)) S` becomes `let _e = f(x);` ahead of the if,
// so f runs whether or not a holds, where GLSL (and ANGLE's HLSL) call f only when a holds. s4 measured pass A at
// 1.65x WebGL's time as translated and 1.19x with this rewrite (same pixels). It nests every call right of a
// top-level && or || (to one of the text's own functions, or through a macro whose text makes one) in an if of its
// own, so no translator can hoist it:
//   if (A && f && g) S          ->  if (A) { if (f) { if (g) S } }               (no else after S)
//   if (!(A && f && g)) J;      ->  { if (!(A)) J; if (!(f)) J; if (!(g)) J; }   (J = continue/break/return ...;)
//   if (A || f || g) J;         ->  { if (A) J; if (f) J; if (g) J; }
// Calls in the first operand stay (they run either way); cheap operands after a call ride in that call's group.
// The program is the same (gf's callees are pure: no discard, no out parameters at these sites). WebGPU only:
// wgPort applies it, and the WebGL path links its text unchanged. `left` lists each if that still has such a call
// and that no form above fits (the table test pins it at none, and the WGSL's hoisted calls at none).

const FN_DECL = /^[ \t]*(?:(?:highp|mediump|lowp)\s+)?(?:float|int|uint|bool|[biu]?vec[234]|mat[234]|void)\s+(\w+)\s*\(/gm;

/** A regex finding a call to one of the text's own functions, or a use of a macro whose text calls one. */
function userCallRe(src: string): RegExp {
  const fns = new Set<string>();
  for (const m of src.matchAll(FN_DECL)) if (m[1] !== "main") fns.add(m[1]);
  const fnMacros = new Set<string>(), bareMacros = new Set<string>();
  const defs = [...src.matchAll(/^[ \t]*#[ \t]*define[ \t]+(\w+)(\(?)(.*)$/gm)];
  const make = (): RegExp => {
    const alt: string[] = [];
    const called = [...fns, ...fnMacros];
    if (called.length) alt.push(`\\b(?:${called.join("|")})\\s*\\(`);
    if (bareMacros.size) alt.push(`\\b(?:${[...bareMacros].join("|")})\\b`);
    return new RegExp(alt.length ? alt.join("|") : "(?!)");
  };
  let re = make();
  for (let grew = true; grew;) {
    grew = false;
    for (const [, name, paren, body] of defs) {
      if (fns.has(name) || fnMacros.has(name) || bareMacros.has(name) || !re.test(body)) continue;
      (paren ? fnMacros : bareMacros).add(name);
      grew = true;
    }
    if (grew) re = make();
  }
  return re;
}

function closeAt(s: string, i: number, open: string, close: string): number {
  let d = 0;
  for (let k = i; k < s.length; k++) { if (s[k] === open) d++; else if (s[k] === close && --d === 0) return k; }
  return -1;
}
/** c's operands at the top level of op (outside parentheses and brackets). */
function splitTop(c: string, op: string): string[] {
  const parts: string[] = [];
  let d = 0, last = 0;
  for (let k = 0; k < c.length; k++) {
    const ch = c[k];
    if (ch === "(" || ch === "[") d++;
    else if (ch === ")" || ch === "]") d--;
    else if (d === 0 && c.startsWith(op, k)) { parts.push(c.slice(last, k).trim()); last = k + op.length; k += op.length - 1; }
  }
  parts.push(c.slice(last).trim());
  return parts;
}
const unwrap = (c: string): string => {
  let t = c.trim();
  while (t[0] === "(" && closeAt(t, 0, "(", ")") === t.length - 1) t = t.slice(1, -1).trim();
  return t;
};
const lineOf = (s: string, i: number): number => s.slice(0, i).split("\n").length;

/** One pass over every if, last to first (a rewrite never moves an if before it). */
function scPass(s: string, re: RegExp): { text: string; n: number; left: string[] } {
  let n = 0;
  const left: string[] = [];
  const groups = (parts: string[]): string[][] => {
    const g = [[parts[0]]];
    for (let i = 1; i < parts.length; i++) { if (re.test(parts[i])) g.push([parts[i]]); else g[g.length - 1].push(parts[i]); }
    return g.map((a) => a.map((x) => (a.length > 1 && /&&|\|\||\?/.test(x) ? `(${x})` : x)));
  };
  const needs = (parts: string[]): boolean => parts.length > 1 && parts.slice(1).some((x) => re.test(x));
  const pos = [...s.matchAll(/(?<!\w)if\s*\(/g)].map((m) => m.index).sort((a, b) => b - a);
  for (const p of pos) {
    const pre = s.slice(s.lastIndexOf("\n", p) + 1, p);
    if (pre.includes("//") || /^\s*#/.test(pre)) continue;
    const c0 = s.indexOf("(", p), c1 = closeAt(s, c0, "(", ")");
    const cond = unwrap(s.slice(c0 + 1, c1));
    const and = splitTop(cond, "&&"), or = splitTop(cond, "||");
    const neg = cond.startsWith("!(") && closeAt(cond, 1, "(", ")") === cond.length - 1;
    const inner = neg ? unwrap(cond.slice(2, -1)) : "";
    const negAnd = neg ? splitTop(inner, "&&") : [];
    if (!(needs(and) || needs(or) || (neg && needs(negAnd)))) continue;
    if (splitTop(cond, "?").length > 1) { left.push(`${lineOf(s, p)}: ?: at the top: ${cond.slice(0, 100)}`); continue; }
    // the statement the condition guards, and whether an else follows it
    let b0 = c1 + 1;
    while (/\s/.test(s[b0])) b0++;
    let b1: number;
    if (s[b0] === "{") b1 = closeAt(s, b0, "{", "}") + 1;
    else if (/^(if|for|while|do)\b/.test(s.slice(b0, b0 + 6))) { left.push(`${lineOf(s, p)}: the body is a statement: ${cond.slice(0, 100)}`); continue; }
    else {
      let d = 0, k = b0;
      for (; k < s.length; k++) { if (s[k] === "(") d++; else if (s[k] === ")") d--; else if (s[k] === ";" && d === 0) break; }
      b1 = k + 1;
    }
    const body = s.slice(b0, b1);
    let a = b1;
    for (;;) {
      while (a < s.length && /\s/.test(s[a])) a++;
      if (!s.startsWith("//", a)) break;
      const nl = s.indexOf("\n", a);
      a = nl < 0 ? s.length : nl;
    }
    const hasElse = /^else\b/.test(s.slice(a, a + 5));
    const jump = /^(continue|break|return\b[^;]*);$/.test(body.trim());
    let rep: string;
    if (neg && and.length === 1 && or.length === 1 && splitTop(inner, "||").length === 1 && needs(negAnd) && jump && !hasElse) {
      rep = "{ " + groups(negAnd).map((g) => `if (!(${g.join(" && ")})) ${body.trim()}`).join(" ") + " }";
    } else if (or.length === 1 && needs(and) && !hasElse) {
      const g = groups(and);
      rep = g.reduceRight((acc, grp, i) => (i === g.length - 1 ? `if (${grp.join(" && ")}) ${body}` : `if (${grp.join(" && ")}) { ${acc} }`), "");
    } else if (and.length === 1 && needs(or) && jump && !hasElse) {
      rep = "{ " + groups(or).map((g) => `if (${g.join(" || ")}) ${body.trim()}`).join(" ") + " }";
    } else {
      left.push(`${lineOf(s, p)}: ${hasElse ? "an else follows" : "no form fits"}: ${cond.slice(0, 100)}`);
      continue;
    }
    s = s.slice(0, p) + rep + s.slice(b1);
    n++;
  }
  return { text: s, n, left };
}

/** The text with its lazy calls kept lazy through naga (see above): the text, the ifs rewritten, the ifs left. */
export function wgShortCircuit(src: string): { text: string; rewritten: number; left: string[] } {
  const re = userCallRe(src);
  let s = src, rewritten = 0, left: string[] = [];
  // again until nothing changes: an operand in parentheses becomes a condition of its own only after its if is nested
  for (let k = 0; k < 8; k++) {
    const r = scPass(s, re);
    s = r.text; rewritten += r.n; left = r.left;
    if (!r.n) break;
  }
  return { text: s, rewritten, left };
}

// K1805 s9b: the world position as WebGL computes it. ANGLE's D3D11 translation compiles the field pass's
// `uMap.x * gl_FragCoord.x + uMap.y` to a mad, which the desktop's GPU fuses (one rounding); Dawn compiles WGSL with
// IEEE strictness, so the same text there, and a WGSL fma() too, rounds twice, and the world position differed in its
// last bit on 54% (x) and 91% (y) of A_4's pixels, the first term of the field pass that differed (s9b's trace). The
// port writes both lanes as an exact fused multiply-add from plain f32 operations (gfFmaE: Dekker's product and a
// compensated sum, so no compiler fusion is needed), with WebGL's own map and WebGL's row (gfFcH - y: H - y is exact
// in f32 for a pixel centre), which gave bit-equal x and y on all 2.2 Mpx of A_4's rect.
/** The Loose member holding the target's height for the world map's row (gf_pass.ts drawWg sets it). */
export const WG_FC_H = "gfFcH";
const WG_MAP_FROM = "uMap.x * gl_FragCoord.x + uMap.y, uMap.z * gl_FragCoord.y + uMap.w";
const WG_MAP_TO = `gfFmaE(uMap.x, gl_FragCoord.x, uMap.y), gfFmaE(uMap.z, ${WG_FC_H} - gl_FragCoord.y, uMap.w)`;
/** fma(a, b, c) from f32 + - * only: a*b = p + e exactly (Veltkamp split by 4097 = 2^12 + 1), p + c = s + t exactly
 *  (two-sum), then s + (t + e). */
export const WG_FMA_GLSL = "float gfFmaE(float a, float b, float c) { float p = a * b; float ca = 4097.0 * a; " +
  "float ah = ca - (ca - a); float al = a - ah; float cb = 4097.0 * b; float bh = cb - (cb - b); float bl = b - bh; " +
  "float e = (((ah * bh - p) + ah * bl) + al * bh) + al * bl; float s = p + c; float bb = s - p; " +
  "float t = (p - (s - bb)) + (c - bb); return s + (t + e); }\n";

/** The field pass's world map rewritten as gfFmaE (above); n = how many maps were rewritten. A text that uses the map
 *  in any other form throws, so a change to it cannot drop the rewrite unnoticed. */
export function wgFmaMap(src: string): { text: string; n: number } {
  const parts = src.split(WG_MAP_FROM);
  const n = parts.length - 1;
  const text = parts.join(WG_MAP_TO);
  if (/\buMap\s*\.\s*[xyzw]\s*\*\s*gl_FragCoord/.test(text)) throw new Error("wgFmaMap: uMap used in another form");
  return { text, n };
}

/** The GLSL 450 text naga takes and the layout its WGSL binds (see the header; `lazy` false skips wgShortCircuit:
 *  tests and A/Bs only). */
export function wgPort(src0: string, stage: WgStage = "fragment", lazy = true): { glsl450: string; layout: WgLayout } {
  let src = wgResolve(src0.replace(/\r\n/g, "\n"));
  if (lazy) src = wgShortCircuit(src).text;
  const fma = wgFmaMap(src);
  src = fma.text;
  const loose: Omit<WgLoose, "offset">[] = [];
  const tex: { name: string; u: boolean; sample: WgSample }[] = [];
  src = src.replace(/^precision\s+\w+\s+[ui]?sampler2D\s*;\s*$/gm, "");
  src = src.replace(/(?<=^|[;\n}])()(\s*)uniform\s+([^;{]+);/g, (_m, pre: string, ws: string, body0: string) => {
    const body = body0.trim().replace(/\b(highp|mediump|lowp)\s+/g, "");
    const sm = body.match(/^([ui]?)sampler2D\s+(\w+)$/);
    if (sm) {
      tex.push({ name: sm[2], u: sm[1] === "u", sample: SAMPLE[sm[1]] });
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
  const um = src.match(/layout\(std140\)\s*uniform\s+GfU\s*\{([^}]*)\}/);
  let uboSize = 0;
  if (um) {
    for (const d of um[1].split(";")) {
      const dm = d.replace(/\b(highp|mediump|lowp)\s+/g, "").trim().match(/^(\w+)\s+(\w+)(?:\s*\[\s*(\d+)\s*\])?$/);
      if (!dm) continue;
      if (!SZ[dm[1]]) throw new Error("wgPort: GfU member? " + d);
      const al = dm[3] ? 16 : SZ[dm[1]][1];
      uboSize = Math.ceil(uboSize / al) * al + (dm[3] ? 16 * +dm[3] : SZ[dm[1]][0]);
    }
    uboSize = Math.ceil(uboSize / 16) * 16;
  }
  src = src.replace(/layout\(std140\)\s*uniform\s+GfU/, "layout(std140, set = 0, binding = 1) uniform GfU");
  if (fma.n) loose.push({ type: "float", name: WG_FC_H, n: 0 }); // last, so every other member keeps its offset
  let o = 0;
  const lay: WgLoose[] = loose.map((u) => {
    const [s, a] = SZ[u.type];
    const al = u.n ? 16 : a;
    o = Math.ceil(o / al) * al;
    const r = { ...u, offset: o };
    o += u.n ? 16 * u.n : s;
    return r;
  });
  const block = stage === "fragment" || loose.length || tex.length || um;
  let size = 0;
  if (block) {
    const members = loose.length ? loose.map((u) => `  ${u.type} ${u.name}${u.n ? `[${u.n}]` : ""};`).join("\n") : "  float gfLoosePad;";
    size = Math.max(16, Math.ceil(o / 16) * 16);
    const decl = `layout(std140, set = 0, binding = 0) uniform Loose {\n${members}\n};\n` +
      `layout(set = 0, binding = ${2 + tex.length}) uniform sampler gSmp;\n` + (fma.n ? WG_FMA_GLSL : "");
    // the block goes before the first declaration that could use a uniform, or before main
    let at = src.search(/^uniform|^layout\(set|^layout\(std140|^\/\*U\*\//m);
    if (at < 0) at = src.search(/^void\s+main\s*\(/m);
    if (at < 0) throw new Error("wgPort: no uniform and no main");
    src = src.slice(0, at) + decl + src.slice(at);
  }
  if (!/^#version 300 es/.test(src)) throw new Error("wgPort: not GLSL ES 300");
  src = src.replace(/^#version 300 es/, "#version 450");
  src = src.replace(/\bgl_VertexID\b/g, "int(gl_VertexIndex)"); // naga reads gl_VertexIndex as a uint
  src = src.replace(/^out\s+(highp\s+|mediump\s+|lowp\s+)?(\w+)\s+(\w+)\s*;/gm, "layout(location = 0) out $2 $3;");
  src = src.replace(/^precision\s+\w+\s+\w+\s*;\s*$/gm, "").replace(/\b(highp|mediump|lowp)\b/g, "");
  // K1805 s7: a float texture the text samples is filtered (an integer one cannot be: WebGPU has no such sampling)
  let filter = false;
  for (const t of tex) {
    if (new RegExp(`\\btexture\\s*\\(\\s*${t.name}\\s*,`).test(src)) {
      if (t.u || t.sample !== "unfilterable-float") throw new Error("wgPort: samples an integer texture " + t.name);
      t.sample = "float";
      filter = true;
    }
  }
  const layout: WgLayout = {
    size, loose: lay, tex: tex.map((t, i) => ({ ...t, binding: 2 + i })), smpBinding: block ? 2 + tex.length : -1,
    ubo: !!um, uboSize,
  };
  if (filter) layout.filter = true;
  return { glsl450: src, layout };
}

/** The part of naga-wasm this module uses (its node entry, or the browser entry after init()). */
export interface WgNaga {
  parseGlsl(source: string, options: { stage: WgStage }): Module;
  parseWgsl(source: string): Module;
  validate(module: Module): ModuleInfo;
  writeWgsl(module: Module, info: ModuleInfo): string;
}

/** K1805 s11d: the opaque zero wgRollLoops adds to a loop's literal bound (a fragment's x is never below -1e30). */
export const WG_ROLL_ZERO = "select(0i, 1i, gl_FragCoord_1.x < -1e30f)";

/** K1805 s11d: every `loop` of naga's WGSL whose head test compares with an i32 literal (`if !((_e3 < 4i)) {`) gets
 *  that literal made opaque, the same value (`(4i + WG_ROLL_ZERO)`), so neither DXC nor the driver can unroll the
 *  loop: on the desktop's AMD driver (DXIL to ISA in CreateGraphicsPipelineState, paid on every visit, the GPU
 *  sandbox keeping no cache of it) that took pass c's pipeline from 1226 to 837 ms and a's from 680 to 578
 *  (exp11d v10/v11, docs/design/K1805_s11d_brief.md). The values are the same on every pixel; only the shape the
 *  compilers see changes. Only in a fragment program that has naga's `gl_FragCoord_1` and takes no derivative and
 *  no implicit-lod sample: the bound now varies per pixel, and WGSL's uniformity analysis would refuse those under
 *  it. WebGPU only (WebGL's GLSL never passes here). */
export function wgRollLoops(wgsl: string): { wgsl: string; n: number } {
  if (!/^var<private> gl_FragCoord_1: vec4<f32>;$/m.test(wgsl)) return { wgsl, n: 0 };
  if (/\b(?:textureSample(?:Bias|Compare)?|dpdx\w*|dpdy\w*|fwidth\w*)\s*\(/.test(wgsl)) return { wgsl, n: 0 };
  const lines = wgsl.split("\n");
  let n = 0;
  for (let i = 0; i < lines.length; i++) {
    if (!/^\s*loop \{\s*$/.test(lines[i])) continue;
    for (let k = i + 1; k < Math.min(i + 6, lines.length); k++) {
      if (!/^\s*if !?\(/.test(lines[k])) continue;
      lines[k] = lines[k].replace(/(<=?) (\d+)i\)/g, (_m, op: string, v: string) => (n++, `${op} (${v}i + ${WG_ROLL_ZERO}))`));
      break;
    }
  }
  return { wgsl: lines.join("\n"), n };
}

/** K1805 s11d: which programs wgRollLoops runs on: gf's field passes only (their GLSL defines MAXP). Rolled, the
 *  paper backdrop's two noise loops drew its whole background up to 10 levels off WebGL's (gl against auto on L,
 *  408,895 px beyond 2, s11d_sc), so the backdrops, composites and the bend keep naga's text. */
export function wgRolls(src: string): boolean {
  return /\bMAXP\b/.test(src);
}

/** A program's WGSL and layout: wgPort, then naga's GLSL frontend, validator and WGSL writer (entry point `main`),
 *  then (K1805 s11d) wgRollLoops on the programs wgRolls names; `roll` false skips it (tests and A/Bs only). */
export function wgTranslate(naga: WgNaga, src: string, stage: WgStage = "fragment", roll = wgRolls(src)): { wgsl: string; layout: WgLayout } {
  const { glsl450, layout } = wgPort(src, stage);
  const mod = naga.parseGlsl(glsl450, { stage });
  try {
    const info = naga.validate(mod);
    try {
      const wgsl = naga.writeWgsl(mod, info);
      return { wgsl: roll ? wgRollLoops(wgsl).wgsl : wgsl, layout };
    } finally { info.free(); }
  } finally { mod.free(); }
}

/** Throws unless naga's WGSL frontend parses `wgsl` and its validator accepts the module. */
export function wgCheck(naga: WgNaga, wgsl: string): void {
  const mod = naga.parseWgsl(wgsl);
  try { naga.validate(mod).free(); } finally { mod.free(); }
}

/** A table entry: what one GLSL text becomes. `v` is the entry format. */
export interface WgEntry { v: 1; stage: WgStage; wgsl: string; layout: WgLayout }

/** The table key: the GLSL text's SHA-256, lowercase hex (crypto.subtle: Node 20+, workers, secure pages). */
export async function wgKey(glsl: string): Promise<string> {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(glsl)));
  let s = "";
  for (const b of d) s += b.toString(16).padStart(2, "0");
  return s;
}
