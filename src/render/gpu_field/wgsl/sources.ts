// K1805 s3: every gf shader source the default configurations build, the build-time WGSL table's input
// (vite_plugin.ts) and the coverage suite's (test/render/gpu_field/wgsl_table.test.ts).
//
// The app's pass (gf_app.ts makePass) is built on a stand-in WebGL2 context that records nothing and compiles
// nothing, as gf_home_glsl.test.ts does; compileSources() builds every set the pass can draw (plain, reveal, look,
// look over reveal, and the quick tier when asked) without compiling. The forms are the default page's: home and
// the corner retry on (gf_status.ts gfBootGlobals), packed output, the default tiers, and the uniform block sized
// from a 65536-byte limit (WebGPU's default maxUniformBufferBindingSize, the same 4096 vec4s as ANGLE's). A maze whose
// tables do not fit the block draws with the texture route (GfPass.upload), so that route's sources are listed too.
// Both look forms are listed: the halves (C, A, B; ANGLE Direct3D's default) and the whole program (every other
// GPU's), since under WebGPU the backend picks the form (docs/design/K1805_webgpu_port.md, "Program forms"). The
// quick tier is listed though it is opt-in (`gfx=quick`). The composites (plain and look, packed) and the one vertex
// shader complete the set.
// K1805 s7: the WebGPU canvas's backdrop (its vertex shader, every background effect program, the blit) and the two
// composites bent by the pluck ripple (gf_backdrop.ts). K1805 s9a: the under-weave layer's sprite (UNDER_FRAG).
// K1805 s9c: the ripple's one image (POV_FRAG lays the pluck overlay on, BEND_FRAG bends the whole).
//
// Build and test code only (it constructs a GfPass on a fake context); nothing at run time imports it.
import { effectFragment } from "../../background_shaders";
import { BEND_FRAG, BG_VS, BLIT_WG, POV_FRAG, UNDER_FRAG, bgProgramIds, fringeWg, rippleComp } from "../gf_backdrop";
import { GF_VS } from "../gf_glsl";
import { LOOK_COMP_FS } from "../gf_look";
import { COMP_FS, GfPass, packComp } from "../gf_pass";

export type GfShaderStage = "vertex" | "fragment";

export interface GfSource {
  /** A readable name: the set, then the tier or half (diagnostics; the table is keyed by the text). */
  name: string;
  stage: GfShaderStage;
  src: string;
}

/** A WebGL2 stand-in: getParameter answers MAX_UNIFORM_BLOCK_SIZE (the only number GfPass's constructor reads). */
function fakeGl(maxBlock: number): WebGL2RenderingContext {
  return new Proxy({}, {
    get: (_t, p) => {
      if (p === "MAX_UNIFORM_BLOCK_SIZE") return 0x8a30;
      if (p === "getParameter") return (k: number) => (k === 0x8a30 ? maxBlock : 0);
      return typeof p === "string" && /^[A-Z_0-9]+$/.test(p) ? 1 : () => ({});
    },
  }) as unknown as WebGL2RenderingContext;
}

interface ProgView { tier: { p: number; k: number } | null; part?: 0 | 1 | 2; when?: unknown; src: string }
interface PassView { progs: ProgView[] | null; rprogs: ProgView[] | null; lprogs: (ProgView[] | null)[]; quick: ProgView[] | null }

export interface GfSourceOpts {
  /** The uniform block's byte limit (0: the texture route only). Default 65536. */
  maxBlock?: number;
  /** The look sets' full programs as passes C, A, B. Default true. */
  halves?: boolean;
  /** The quick tier (`gfx=quick`). Default true. */
  quick?: boolean;
}

/** One configuration's fragment sources, in compileSources() order, named. */
export function gfPassSources(o: GfSourceOpts = {}): GfSource[] {
  const maxBlock = o.maxBlock ?? 65536;
  const saved = [GfPass.halves, GfPass.ubo];
  GfPass.halves = o.halves ?? true;
  GfPass.ubo = maxBlock > 0;
  try {
    const pass = new GfPass(fakeGl(maxBlock), false, undefined, undefined, false, { home: true, pack: true, kRetry: true, quick: o.quick ?? true });
    const order = pass.compileSources().map(([, fs]) => fs);
    const v = pass as unknown as PassView;
    const names = new Map<string, string>();
    const sets: [string, ProgView[] | null][] = [["look", v.lprogs[0]], ["plain", v.progs], ["reveal", v.rprogs], ["lookReveal", v.lprogs[1]], ["quick", v.quick]];
    for (const [set, progs] of sets) {
      (progs ?? []).forEach((g, i) => {
        const what = g.part !== undefined ? "CAB"[g.part] : g.tier ? `tier${i}.p${g.tier.p}k${g.tier.k}${g.when ? ".when" : ""}` : "full";
        if (!names.has(g.src)) names.set(g.src, `${set}.${what}`);
      });
    }
    pass.dispose?.();
    return order.map((src) => ({ name: (names.get(src) ?? "unnamed") + (maxBlock > 0 && /uniform GfU/.test(src) ? ".ubo" : ""), stage: "fragment" as const, src }));
  } finally {
    [GfPass.halves, GfPass.ubo] = saved;
  }
}

/** Every source of the default configurations, distinct by text: the vertex shader, the pass's sets on the block
 *  route and on the texture route, each with the look as halves and as one program, and the two packed composites. */
export function gfDefaultSources(): GfSource[] {
  const out: GfSource[] = [{ name: "vs", stage: "vertex", src: GF_VS }];
  const seen = new Set<string>([GF_VS]);
  const add = (s: GfSource): void => { if (!seen.has(s.src)) { seen.add(s.src); out.push(s); } };
  for (const halves of [true, false]) {
    for (const s of gfPassSources({ halves })) add(s);
    for (const s of gfPassSources({ halves, maxBlock: 0 })) add(s);
  }
  add({ name: "comp", stage: "fragment", src: packComp(COMP_FS) });
  add({ name: "lookComp", stage: "fragment", src: fringeWg(packComp(LOOK_COMP_FS)) });
  add({ name: "rippleComp", stage: "fragment", src: rippleComp(packComp(COMP_FS)) });
  add({ name: "rippleLookComp", stage: "fragment", src: rippleComp(fringeWg(packComp(LOOK_COMP_FS))) });
  add({ name: "bgVs", stage: "vertex", src: BG_VS });
  add({ name: "bgBlit", stage: "fragment", src: BLIT_WG });
  add({ name: "under", stage: "fragment", src: UNDER_FRAG });
  add({ name: "pov", stage: "fragment", src: POV_FRAG });
  add({ name: "bend", stage: "fragment", src: BEND_FRAG });
  for (const id of bgProgramIds()) add({ name: `bg-${id}`, stage: "fragment", src: effectFragment(id) });
  return out;
}
