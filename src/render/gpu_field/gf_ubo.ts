// K1456 S18: the uniform-block route for the chain (Ch), key-chain (KC) and crossing (K) tables.
//
// On ANGLE's Direct3D, FXC's compile time grows with the texture loads a program makes after inlining, and F()
// reads every table from the one data texture uD. Ch, KC and K are small (A_4: 267 + 89 + 1896 vec4s, the daily
// 264 + 88 + 2514) and hold most of the first picture's load sites, so they move into a uniform block. uboForm
// rewrites a FINISHED program's reads of those three tables, `F(uOCh`, `F(uOKC` and `F(uOK`,
// into `FU(`, so the shader files' loops (gf_glsl.ts, gf_look.ts, gf_reveal.ts) are untouched and every program
// the pass makes reads the same way; packUbo copies the three ranges out of the packed texture data, so the
// block holds exactly the values the texture does (uOCh, uOKC and uOK then carry the block's offsets).
//
// The block has ONE member on purpose: ANGLE's Direct3D turns a block whose only member is a large array into a
// StructuredBuffer, and FXC compiles that faster than the texture loads (offline, the three first programs 1.1,
// 1.5 and 1.7 s by median). A second member keeps a real cbuffer, whose dynamically indexed reads FXC compiles
// about twice as SLOWLY as the texture's (+11 to +13 s a program; `.claude/probes/K1456/s18/`, v2 against v3).
// A maze whose three tables do not fit the block draws with the texture route (GfPass.upload flips the route).
//
// K1456 S26: only the passes whose compile the block shortens take it (GF_UBO_PARTS, gf_halves.ts part numbers).
// One cold program per compile, interleaved against master's text, n 5 (`.claude/probes/K1456/s26/`, run26.ps1):
// C 9.24 [8.58-9.64] -> 6.86 [6.50-7.77] s; A (n 7) 10.44 [10.39-10.68] -> 9.47 [9.22-9.67] s; B 9.45 [8.66-11.32] -> 8.87 [8.76-12.19] s (no gain: B's other
// loads are V and computed indices, S18), so B, the corner tiers and the quick tier keep the texture route.
import type { GfPacked } from "./gf_pack";

/** F() as every gf program defines it (gf_glsl.ts, with copies in gf_look.ts and gf_reveal.ts). */
export const GF_F_DEF = "vec4 F(int i) { return texelFetch(uD, ivec2(i & TWM, i >> LOG), 0); }\n";
export const GF_UBO_BLOCK = "GfU";
/** The block's binding point (bound before each draw; Pixi's buffer cache is reset after gf draws). */
export const GF_UBO_BIND = 7;
/** K1456 S26: the look set's passes that read Ch, KC and K from the block (gf_halves.ts parts: 0 = C, 1 = A, 2 = B). */
export const GF_UBO_PARTS: readonly number[] = [0, 1];
/** ANGLE Direct3D's MAX_UNIFORM_BLOCK_SIZE, in vec4s. */
export const GF_UBO_MAX = 4096;

/** The block array's length, vec4s, on a device whose MAX_UNIFORM_BLOCK_SIZE is maxBytes (0: no route). */
export function uboLen(maxBytes: number): number {
  const n = Math.min(GF_UBO_MAX, Math.floor((+maxBytes || 0) / 16));
  return n >= 256 ? n : 0;
}

const READS = /\bF\((uOCh|uOKC|uOK)\b/g;

/** A program's text with its Ch, KC and K reads through the block of n vec4s (n 0, or no F(): unchanged). */
export function uboForm(src: string, n: number): string {
  if (n <= 0 || !src.includes(GF_F_DEF)) return src;
  const decl = `layout(std140) uniform ${GF_UBO_BLOCK} { highp vec4 uFU[${n}]; };\n`
    + "vec4 FU(int i) { return uFU[i]; }\n";
  return src.replace(READS, "FU($1").replace(GF_F_DEF, () => decl + GF_F_DEF);
}

/** GfPass's make: a look set pass (gf_halves.ts part) in GF_UBO_PARTS takes the block; every other program keeps F(). */
export function uboPart(src: string, part: number | undefined, n: number): string {
  return part !== undefined && GF_UBO_PARTS.includes(part) ? uboForm(src, n) : src;
}

export interface GfUbo {
  data: Float32Array;
  /** vec4s in use (the upload's length). */
  used: number;
  /** The tables' offsets in the block, vec4s (uOCh, uOKC, uOK on this route). */
  o: { ch: number; kc: number; k: number };
}

/** The block's contents for a packed texture: Ch, KC and K back to back; null when they do not fit n vec4s. */
export function packUbo(P: GfPacked, n: number, reuse?: GfUbo | null): GfUbo | null {
  const o = P.o;
  const ch = o.v - o.ch, k = o.chk - o.k, kc = o.kb - o.kc; // gf_pack.ts's section order (gf_ubo.test.ts pins it)
  const used = ch + kc + k;
  if (n <= 0 || used > n) return null;
  const data = reuse && reuse.data.length >= 4 * n ? reuse.data : new Float32Array(4 * n);
  data.set(P.data.subarray(4 * o.ch, 4 * (o.ch + ch)), 0);
  data.set(P.data.subarray(4 * o.kc, 4 * (o.kc + kc)), 4 * ch);
  data.set(P.data.subarray(4 * o.k, 4 * (o.k + k)), 4 * (ch + kc));
  return { data, used, o: { ch: 0, kc: ch, k: ch + kc } };
}
