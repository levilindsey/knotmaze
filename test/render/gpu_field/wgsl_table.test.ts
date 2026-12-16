// K1805 s3: every gf source the default configurations build has a WGSL table entry that naga validates.
// Two enumerations: sources.ts (what the build table is made from, via compileSources()) and an independent one
// that records each shaderSource call while the app's pass flushes every set and the packed composite is built.
// A source the second finds and the table lacks fails the suite, so a new program form cannot ship untranslated.
import { createHash } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as naga from "naga-wasm";
import { build } from "vite";
import { gatherNotices } from "../../../notices/notices";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { gfWgsl } from "../../../src/render/gpu_field/wgsl/vite_plugin";
import { allBackgroundProgramIds } from "../../../src/render/background";
import { effectFragment } from "../../../src/render/background_shaders";
import { BEND_FRAG, BG_VS, BLIT_WG, POV_FRAG, UNDER_FRAG, bgProgramIds, fringeWg, rippleComp, underQuad } from "../../../src/render/gpu_field/gf_backdrop";
import { GF_VS } from "../../../src/render/gpu_field/gf_glsl";
import { LOOK_COMP_FS } from "../../../src/render/gpu_field/gf_look";
import { COMP_FS, GfComposite, GfPass, packComp } from "../../../src/render/gpu_field/gf_pass";
import { gfDefaultSources, gfPassSources } from "../../../src/render/gpu_field/wgsl/sources";
import { gfWgslRows, type GfWgslRow } from "../../../src/render/gpu_field/wgsl/table_build";
import { WG_FC_H, WG_FMA_GLSL, WG_ROLL_ZERO, wgCheck, wgFmaMap, wgKey, wgPort, wgResolve, wgRollLoops, wgRolls, wgShortCircuit, wgTranslate } from "../../../src/render/gpu_field/wgsl/translate";

// The GF_* switches are read at module load (tables.ts); pin a clean environment as gf_home_glsl.test.ts does.
const savedGfEnv = vi.hoisted(() => {
  const saved: Record<string, string | undefined> = {};
  for (const k of Object.keys(process.env)) if (k.startsWith("GF_")) { saved[k] = process.env[k]; delete process.env[k]; }
  return saved;
});
afterAll(() => { for (const [k, v] of Object.entries(savedGfEnv)) if (v !== undefined) process.env[k] = v; });

/** A WebGL2 stand-in recording shaderSource; getParameter answers MAX_UNIFORM_BLOCK_SIZE. */
function recordingGl(srcs: string[], maxBlock: number): WebGL2RenderingContext {
  return new Proxy({}, {
    get: (_t, p) => {
      if (p === "shaderSource") return (_s: unknown, src: string) => { srcs.push(src); };
      if (p === "MAX_UNIFORM_BLOCK_SIZE") return 0x8a30;
      if (p === "getParameter") return (k: number) => (k === 0x8a30 ? maxBlock : 0);
      return typeof p === "string" && /^[A-Z_0-9]+$/.test(p) ? 1 : () => ({});
    },
  }) as unknown as WebGL2RenderingContext;
}

/** What the app's pass hands GL when every set is built and flushed (gf_app.ts makePass's options). */
function compiled(maxBlock: number, quick: boolean, halves: boolean): string[] {
  const srcs: string[] = [];
  const saved = [GfPass.halves, GfPass.ubo];
  GfPass.halves = halves; GfPass.ubo = maxBlock > 0;
  try {
    const gl = recordingGl(srcs, maxBlock);
    const pass = new GfPass(gl, false, undefined, undefined, false, { home: true, pack: true, kRetry: true, quick });
    const p = pass as unknown as { rplan: () => unknown; lplan: (reveal: boolean) => unknown; rprogs: unknown; lprogs: unknown[]; flushPrograms(): void };
    p.rprogs = p.rplan(); p.lprogs[0] = p.lplan(false); p.lprogs[1] = p.lplan(true);
    p.flushPrograms();
    new GfComposite(gl, { packed: true });
  } finally { [GfPass.halves, GfPass.ubo] = saved; }
  // K1805 s9a (K1839): WebGPU draws the look composite with its fringe rows in GL's screen order (fringeWg)
  const look = packComp(LOOK_COMP_FS);
  return srcs.map((s) => (s === look ? fringeWg(s) : s));
}

const sha = (s: string): string => createHash("sha256").update(s).digest("hex");

describe("K1805 s3: the gf WGSL table", () => {
  let rows: GfWgslRow[] = [];
  let ms = 0;
  // About 2.5 s alone, but past the 10 s hook default once under the full suite on a loaded desktop (s3's measure.ps1
  // rep 2): CI's runner is slower still.
  beforeAll(async () => {
    const t0 = performance.now();
    rows = await gfWgslRows(naga);
    ms = performance.now() - t0;
  }, 120000);

  it("translates and validates every default source (naga GLSL in, WGSL out, WGSL parsed and validated again)", () => {
    const srcs = gfDefaultSources();
    expect(rows.length).toBe(srcs.length);
    const names = rows.map((r) => r.name);
    expect(new Set(names).size).toBe(names.length);
    // one vertex shader; the look (C, A, B + 2 tiers), plain (full + 2 tiers), reveal (3), look over reveal (5) and
    // quick (1) sets on the block route; the look sets' C and A on the texture route (the other programs read no
    // block, so their text is the same on both); the two look sets' whole programs (halves off: every GPU but
    // ANGLE's Direct3D; one text on both routes); the two packed composites. A new program form moves the count:
    // re-count it. K1805 s7: plus the two composites bent by the ripple, the backdrop's vertex shader (the second
    // vertex entry), its blit and every background effect program. K1805 s9a: plus the under-weave layer's sprite.
    // K1805 s9c: plus the ripple's one image (the overlay's lay-on and the bend).
    expect(rows.filter((r) => r.entry.stage === "vertex").length).toBe(2);
    expect(bgProgramIds().length).toBe(15);
    expect(rows.length).toBe(26 + 4 + 15 + 1 + 2);
    expect(rows.filter((r) => /\.full$/.test(r.name) && /^look/.test(r.name)).length).toBe(2);
    for (const r of rows) expect(r.entry.wgsl).toMatch(r.entry.stage === "vertex" ? /@vertex\s+fn main/ : /@fragment\s+fn main/);
    console.log(`[K1805 s3] ${rows.length} sources, ${Math.round(ms)} ms to translate and check; WGSL ${rows.reduce((a, r) => a + r.entry.wgsl.length, 0)} chars`);
  });

  it("keys each entry by the SHA-256 of its exact GLSL text", async () => {
    for (const r of rows) expect(r.key).toBe(sha(r.src));
    expect(await wgKey("abc")).toBe(sha("abc"));
    expect(new Set(rows.map((r) => r.key)).size).toBe(rows.length);
  });

  it("covers every source the app's pass and composite hand GL (block and texture routes, halves on and off, quick on and off)", () => {
    const keys = new Set(rows.map((r) => r.key));
    let n = 0;
    for (const maxBlock of [65536, 0]) {
      for (const quick of [false, true]) {
        for (const halves of [true, false]) {
          for (const s of compiled(maxBlock, quick, halves)) {
            n++;
            if (!keys.has(sha(s))) throw new Error(`no table entry for a source of maxBlock ${maxBlock}, quick ${quick}, halves ${halves}:\n${s.slice(0, 400)}`);
          }
        }
      }
    }
    expect(n).toBeGreaterThan(rows.length);
  });

  it("lays out the bindings a WebGPU pipeline declares", () => {
    for (const r of rows) {
      const L = r.entry.layout;
      if (r.entry.stage === "vertex") { expect(L).toMatchObject({ size: 0, tex: [], smpBinding: -1, ubo: false }); continue; }
      expect(L.size % 16).toBe(0);
      expect(L.size).toBeGreaterThanOrEqual(16);
      L.tex.forEach((t, i) => expect(t.binding).toBe(2 + i));
      expect(L.smpBinding).toBe(2 + L.tex.length);
      // a float texture the text samples is filtered (K1805 s7: the blit), and its program's sampler with it
      for (const t of L.tex) expect([t.u ? "uint" : "unfilterable-float", ...(t.u ? [] : ["float"])]).toContain(t.sample);
      expect(!!L.filter).toBe(L.tex.some((t) => t.sample === "float"));
      for (const t of L.tex) expect(r.entry.wgsl.includes(`textureSample(${t.name}_t`)).toBe(t.sample === "float");
      // every binding the layout lists is one the WGSL declares, and no other
      const decl = [...r.entry.wgsl.matchAll(/@group\(0\) @binding\((\d+)\)/g)].map((m) => +m[1]).sort((a, b) => a - b);
      const want = [0, ...(L.ubo ? [1] : []), ...L.tex.map((t) => t.binding), L.smpBinding].sort((a, b) => a - b);
      expect(decl).toEqual(want);
      if (L.ubo) expect(L.uboSize).toBe(65536);
      // std140 offsets: ascending, each aligned (arrays and vec3/vec4 to 16)
      let end = 0;
      for (const u of L.loose) {
        expect(u.offset).toBeGreaterThanOrEqual(end);
        expect(u.offset % (u.n || /vec[34]$/.test(u.type) ? 16 : /vec2$/.test(u.type) ? 8 : 4)).toBe(0);
        end = u.offset + (u.n ? 16 * u.n : /vec4$/.test(u.type) ? 16 : /vec3$/.test(u.type) ? 12 : /vec2$/.test(u.type) ? 8 : 4);
      }
      expect(L.size).toBeGreaterThanOrEqual(end);
    }
    const ubo = rows.filter((r) => r.entry.layout.ubo).map((r) => r.name);
    expect(ubo.length).toBeGreaterThan(0);
  });

  it("holds the backdrop and the ripple's composites (K1805 s7), the blit's texture filtered", () => {
    const keys = new Set(rows.map((r) => r.key));
    expect(bgProgramIds()).toEqual(allBackgroundProgramIds());
    for (const s of [BG_VS, BLIT_WG, UNDER_FRAG, rippleComp(packComp(COMP_FS)), rippleComp(fringeWg(packComp(LOOK_COMP_FS))), ...bgProgramIds().map((id) => effectFragment(id))]) {
      expect(keys.has(sha(s))).toBe(true);
    }
    // K1805 s9a (K1839): WebGPU's look composites scan the fringe window's rows in GL's screen order (bottom-up);
    // GL keeps its own text
    const look = packComp(LOOK_COMP_FS);
    expect(look).toContain("for (int dy = -2; dy <= 2; dy++)");
    for (const s of [fringeWg(look), rippleComp(fringeWg(look))]) {
      expect(keys.has(sha(s))).toBe(true);
      expect(s).toContain("for (int dy = 2; dy >= -2; dy--)");
      expect(s.replace("for (int dy = 2; dy >= -2; dy--)", "for (int dy = -2; dy <= 2; dy++)")).toBe(s === fringeWg(look) ? look : rippleComp(look));
    }
    expect(keys.has(sha(look))).toBe(false);
    const blit = rows.find((r) => r.src === BLIT_WG)!.entry.layout;
    expect(blit.filter).toBe(true);
    expect(blit.tex).toEqual([{ name: "uBgTex", u: false, sample: "float", binding: 2 }]);
    // K1805 s9a: the under-weave sprite samples its texture filtered too, by three loose vectors
    const under = rows.find((r) => r.src === UNDER_FRAG)!.entry.layout;
    expect(under.filter).toBe(true);
    expect(under.tex).toEqual([{ name: "uUnderTex", u: false, sample: "float", binding: 2 }]);
    expect(under.loose.map((u) => u.name).sort()).toEqual(["uSc", "uSu", "uSv"]);
    expect(rows.filter((r) => r.entry.layout.filter).length).toBe(2);
    // the vertex shader feeds vUV at location 0, which every backdrop fragment reads there
    expect(rows.find((r) => r.src === BG_VS)!.entry.wgsl).toMatch(/@location\(0\) vUV/);
    // the ripple's uniforms, as the filter declares them
    const rip = rows.find((r) => r.src === rippleComp(packComp(COMP_FS)))!.entry.layout.loose;
    expect(rip.filter((u) => /^(uRip|uAmp|uCount|uDpr)$/.test(u.name)).map((u) => `${u.name}${u.n}`).sort())
      .toEqual(["uAmp8", "uCount0", "uDpr0", "uRip8"]);
    // K1805 s9c (K1844): the one image's bend reads the same uniforms, its texture fetched (unfiltered), and the
    // overlay's lay-on fetches its image; the bend is rippleComp's main with gfComp8 as a fetch
    const bend = rows.find((r) => r.src === BEND_FRAG)!.entry.layout;
    expect(bend.loose.map((u) => `${u.name}${u.n}`).sort()).toEqual(["uAmp8", "uCount0", "uDpr0", "uRip8"]);
    expect(bend.tex).toEqual([{ name: "uI", u: false, sample: "unfilterable-float", binding: 2 }]);
    expect(rows.find((r) => r.src === POV_FRAG)!.entry.layout.tex).toEqual([{ name: "uP", u: false, sample: "unfilterable-float", binding: 2 }]);
    const rmain = (s: string): string => s.slice(s.indexOf("void main() {"));
    expect(rmain(BEND_FRAG).replace(/texelFetch\(uI, ([^)]+\)?), 0\)/g, "gfComp8($1)").replace("textureSize(uI, 0)", "textureSize(uC, 0)"))
      .toBe(rmain(rippleComp(packComp(COMP_FS))));
    // an integer texture cannot be sampled
    expect(() => wgPort("#version 300 es\nprecision highp float;\nuniform highp usampler2D uT;\nout vec4 o;\nvoid main() { o = vec4(texture(uT, vec2(0.5))); }\n"))
      .toThrow(/integer texture/);
  });

  it("maps an under-weave sprite's device pixels to its uvs, its colour as Pixi's batcher holds it (K1805 s9a)", () => {
    const at = (q: NonNullable<ReturnType<typeof underQuad>>, x: number, y: number): number[] =>
      [q.su[0] * x + q.su[1] * y + q.su[2], q.sv[0] * x + q.sv[1] * y + q.sv[2]];
    const quad = { minX: -64, minY: -64, maxX: 64, maxY: 64 };
    const uv = { x0: 0, y0: 0, x2: 1, y2: 1 };
    // scale 2 at (10, 20) in screen units, 1.5 device px per unit: device = 3 local + (15, 30)
    const q = underQuad({ a: 2, b: 0, c: 0, d: 2, tx: 10, ty: 20 }, 1.5, 1.5, quad, uv, 0.3, 0xffffff)!;
    at(q, 15, 30).forEach((v) => expect(v).toBeCloseTo(0.5, 12));
    at(q, -177, -162).forEach((v) => expect(v).toBeCloseTo(0, 12));
    at(q, 207, 222).forEach((v) => expect(v).toBeCloseTo(1, 12));
    expect(q.box).toEqual([-177, -162, 207, 222]);
    // Pixi floors the group alpha to 8 bits (0.3 -> 76/255) and premultiplies the tint by it
    q.sc.forEach((v) => expect(v).toBeCloseTo(76 / 255, 12));
    expect(underQuad({ a: 1, b: 0, c: 0, d: 1, tx: 0, ty: 0 }, 1, 1, quad, uv, 1, 0xff8000)!.sc).toEqual([1, 128 / 255, 0, 1]);
    // a quarter turn: local (64, -64), the texture's top right, lands at device (64, 64)
    const r = underQuad({ a: 0, b: 1, c: -1, d: 0, tx: 0, ty: 0 }, 1, 1, quad, uv, 1, 0xffffff)!;
    expect(at(r, 64, 64)[0]).toBeCloseTo(1, 12);
    expect(at(r, 64, 64)[1]).toBeCloseTo(0, 12);
    expect(underQuad({ a: 0, b: 0, c: 0, d: 1, tx: 0, ty: 0 }, 1, 1, quad, uv, 1, 0xffffff)).toBeNull();
  });

  it("ports the vertex shader's gl_VertexID and leaves the fragment programs' gl_FragCoord unflipped", () => {
    const vs = wgPort(GF_VS, "vertex").glsl450;
    expect(vs).toMatch(/gl_VertexIndex/);
    expect(vs).not.toMatch(/gl_VertexID|uniform|sampler/);
    expect(rows[0].entry.wgsl).toMatch(/vertex_index/);
    const fs = gfPassSources({ quick: false })[0];
    const live = wgResolve(fs.src).split("gl_FragCoord").length;
    expect(live).toBeGreaterThan(1);
    expect(wgPort(fs.src).glsl450.split("gl_FragCoord").length).toBe(live);
    expect(wgPort(fs.src).glsl450).not.toMatch(/\bu?Flip|1\.0\s*-\s*gl_FragCoord/);
  });

  it("K1805 s9b: writes the field pass's world map as WebGL's fused multiply-add on WebGL's row", () => {
    const from = "uMap.x * gl_FragCoord.x + uMap.y, uMap.z * gl_FragCoord.y + uMap.w";
    let n = 0;
    for (const r of rows) {
      const uses = wgResolve(r.src).split(from).length - 1;
      const L = r.entry.layout;
      if (!uses) { expect(L.loose.some((u) => u.name === WG_FC_H)).toBe(false); continue; }
      n++;
      expect(r.src).toContain(from); // WebGL's text is the source as it was
      const p = wgPort(r.src).glsl450;
      expect(p).not.toContain(from);
      expect(p).toContain(`gfFmaE(uMap.x, gl_FragCoord.x, uMap.y), gfFmaE(uMap.z, ${WG_FC_H} - gl_FragCoord.y, uMap.w)`);
      expect(p).toContain(WG_FMA_GLSL.trim());
      // the height is the block's last member, so every other member keeps the offset it had
      expect(L.loose[L.loose.length - 1]).toMatchObject({ type: "float", name: WG_FC_H, n: 0 });
      expect(r.entry.wgsl).toMatch(/fn gfFmaE\w*\(/);
    }
    expect(n).toBeGreaterThan(10);
    expect(() => wgFmaMap("float x = uMap.x * gl_FragCoord.x;")).toThrow(/another form/);
    // the drawing side sets that member and passes WebGL's map unflipped
    const passSrc = readFileSync(fileURLToPath(new URL("../../../src/render/gpu_field/gf_pass.ts", import.meta.url)), "utf8");
    expect(passSrc).toMatch(new RegExp(`v\\.${WG_FC_H} = H;`));
    expect(passSrc).toMatch(/v\.uMap = map;/);
  });

  it("K1805 s9b: gfFmaE is a correctly rounded f32 fma over the world map's operands", () => {
    const f = Math.fround;
    const emu = (a: number, b: number, c: number): number => {
      const p = f(a * b);
      const ca = f(4097 * a), ah = f(ca - f(ca - a)), al = f(a - ah);
      const cb = f(4097 * b), bh = f(cb - f(cb - b)), bl = f(b - bh);
      const e = f(f(f(f(f(ah * bh) - p) + f(ah * bl)) + f(al * bh)) + f(al * bl));
      const s = f(p + c), bb = f(s - p);
      const t = f(f(p - f(s - bb)) + f(c - bb));
      return f(s + f(t + e));
    };
    // the exact a*b + c rounded once to f32: a*b of two f32 is exact in f64, the f64 sum's error by two-sum, and a sum
    // that lands on an f32 midpoint goes the way its error says
    const buf = new Float32Array(1), bits = new Uint32Array(buf.buffer);
    const step = (x: number, up: boolean): number => {
      buf[0] = x;
      if (x === 0) { bits[0] = up ? 1 : 0x80000001; return buf[0]; }
      bits[0] += (x > 0) === up ? 1 : -1;
      return buf[0];
    };
    const ref = (a: number, b: number, c: number): number => {
      const p = a * b, s = p + c, bb = s - p, t = (p - (s - bb)) + (c - bb);
      const r = f(s);
      if (t === 0 || r === s) return r; // exact in f64, or an f32 the error cannot move off
      const o = step(r, s > r);
      if ((r + o) / 2 !== s) return r;
      return t > 0 ? Math.max(r, o) : Math.min(r, o);
    };
    let seed = 1805;
    const rnd = (): number => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 4294967296; };
    let bad = 0, n = 0;
    for (let i = 0; i < 200000; i++) {
      // a: world units per device pixel (both signs); b: a pixel centre on a canvas up to 4096 px; c: an origin
      const a = f((rnd() < 0.5 ? -1 : 1) * 2 ** (-12 + 10 * rnd()));
      const b = Math.floor(rnd() * 4096) + 0.5;
      const c = f((rnd() - 0.5) * 2 ** (1 + 8 * rnd()));
      n++;
      if (emu(a, b, c) !== ref(a, b, c)) bad++;
    }
    expect(n).toBe(200000);
    expect(bad).toBe(0);
  });

  it("builds each entry as a hashed asset, and table.ts fetches it by its GLSL text's key (and nothing else)", async () => {
    const root = fileURLToPath(new URL("../../../", import.meta.url));
    const out = mkdtempSync(join(tmpdir(), "k1805s3-"));
    const realFetch = globalThis.fetch;
    try {
      await build({
        root, configFile: false, logLevel: "silent", base: "./",
        plugins: [gfWgsl({ rows: async () => rows })],
        build: {
          write: true, outDir: out, emptyOutDir: true, minify: false, modulePreload: false, copyPublicDir: false,
          rolldownOptions: { input: { probe: join(root, "src/render/gpu_field/wgsl/table.ts") }, preserveEntrySignatures: "strict" },
        },
      });
      const assets = readdirSync(join(out, "assets"));
      expect(assets.filter((f) => /^gfw-[0-9a-f]{16}-[\w-]+\.json$/.test(f)).length).toBe(rows.length);
      const chunk = assets.find((f) => /^probe-[\w-]+\.js$/.test(f));
      expect(chunk).toBeDefined();
      const code = readFileSync(join(out, "assets", chunk as string), "utf8");
      expect(code).not.toMatch(/@fragment|@vertex/); // the map only: each entry is its own download
      const urls: string[] = [];
      globalThis.fetch = (async (u: string | URL) => {
        urls.push(String(u));
        return new Response(readFileSync(fileURLToPath(u)));
      }) as typeof fetch;
      const mod = (await import(/* @vite-ignore */ pathToFileURL(join(out, "assets", chunk as string)).href)) as typeof import("../../../src/render/gpu_field/wgsl/table");
      expect(mod.gfWgslSize()).toBe(rows.length);
      for (const r of rows) expect(await mod.gfWgsl(r.src)).toEqual(r.entry);
      expect(await mod.gfWgsl("#version 300 es\nvoid main() {}\n")).toBeNull();
      expect(urls.length).toBe(rows.length);
      expect(new Set(urls).size).toBe(rows.length);
    } finally {
      globalThis.fetch = realFetch;
      rmSync(out, { recursive: true, force: true });
    }
  }, 120000);

  it("naga-wasm passes the K122 notices check (its license and license text, were it bundled)", () => {
    const dir = fileURLToPath(new URL("../../../node_modules/naga-wasm/", import.meta.url)).replace(/\\/g, "/");
    const g = gatherNotices([{ id: `${dir}dist/index.js`, renderedLength: 1 }]);
    expect(g.problems).toEqual([]);
    expect(g.packages.map((p) => `${p.name} ${p.license}`)).toEqual(["naga-wasm MIT OR Apache-2.0"]);
  });

  it("rejects what naga rejects (the check is not a no-op)", () => {
    expect(() => wgCheck(naga, "@fragment fn main() -> @location(0) vec4f { return vec3f(1.0); }")).toThrow();
    expect(() => wgTranslate(naga, "#version 300 es\nprecision highp float;\nout vec4 o;\nvoid main() { o = undefinedThing; }\n")).toThrow();
  });

  // K1805 s6: s4's eager34.mjs count. A WGSL `let _eN = f(...)` of one of the module's own functions whose value is
  // first used right of a && or || (within 40 lines): a call the GLSL makes only when the left side holds, made
  // every time (naga's GLSL frontend hoists it).
  const eagerCalls = (wgsl: string): string[] => {
    const w = wgsl.split(/\r?\n/);
    const fns = new Set<string>();
    for (const l of w) { const m = l.match(/^fn (\w+)\(/); if (m) fns.add(m[1]); }
    const out: string[] = [];
    w.forEach((l, i) => {
      const m = l.match(/let (_e\d+) = (\w+)\(/);
      if (!m || !fns.has(m[2])) return;
      const re = new RegExp(`\\b${m[1]}\\b`);
      for (let k = i + 1; k < Math.min(w.length, i + 41); k++) {
        if (!re.test(w[k])) continue;
        const op = w[k].search(/&&|\|\|/);
        if (op >= 0 && w[k].search(re) > op) out.push(`${m[2]} at ${i + 1}`);
        break;
      }
    });
    return out;
  };

  it("keeps every call right of && / || lazy through naga (K1805 s6: s4's sc, in wgPort, so WebGPU only)", () => {
    let before = 0, rewritten = 0;
    const per: string[] = [];
    for (const r of rows) {
      const sc = wgShortCircuit(wgResolve(r.src));
      expect(sc.left, r.name).toEqual([]);
      expect(eagerCalls(r.entry.wgsl), r.name).toEqual([]);
      // the same program without the rewrite: what naga hoists when nothing is nested
      const { glsl450 } = wgPort(r.src, r.entry.stage, false);
      const mod = naga.parseGlsl(glsl450, { stage: r.entry.stage });
      const info = naga.validate(mod);
      const n = eagerCalls(naga.writeWgsl(mod, info)).length;
      info.free(); mod.free();
      before += n; rewritten += sc.rewritten;
      if (n || sc.rewritten) per.push(`${r.name} ${sc.rewritten}/${n}`);
    }
    // s4 counted 30, 30 and 32 eager calls in passes A, B and C: the count before is not trivially 0
    expect(before).toBeGreaterThan(0);
    console.log(`[K1805 s6] sc: ${rewritten} ifs rewritten, eager calls ${before} -> 0 (program ifs/eager before): ${per.join(", ")}`);
  });

  it("rewrites the three lazy forms and leaves what it cannot prove alone (K1805 s6)", () => {
    const fn = "float f(float x) { return x; }\nbool g(int i) { return i > 0; }\n#define M(i) g(i)\n";
    const sc = (body: string) => wgShortCircuit(fn + body);
    expect(sc("void main() { if (a > 0.0 && f(b) > 1.0 && c) x = 1.0; }").text)
      .toContain("if (a > 0.0) { if (f(b) > 1.0 && c) x = 1.0; }");
    expect(sc("void main() { for (;;) { if (!(a && g(i))) continue; } }").text).toContain("{ if (!(a)) continue; if (!(g(i))) continue; }");
    expect(sc("void main() { for (;;) { if (a || M(i)) break; } }").text).toContain("{ if (a) break; if (M(i)) break; }");
    // an else after the body, a ?: at the top: left, and listed
    const left = sc("void main() { if (a && g(i)) x = 1.0; else x = 2.0; if (a && g(i) ? p : q) x = 3.0; }");
    expect(left.rewritten).toBe(0);
    expect(left.left.length).toBe(2);
    // a call in the first operand only runs either way: nothing to do, nothing listed
    const first = sc("void main() { if (g(i) && a) x = 1.0; }");
    expect([first.rewritten, first.left.length]).toEqual([0, 0]);
  });

  it("K1805 s11d: rolls the passes' constant-bound loops (an opaque zero on each literal bound), WebGPU only", () => {
    const per: string[] = [];
    let total = 0;
    for (const r of rows) {
      const plain = wgTranslate(naga, r.src, r.entry.stage, false).wgsl;
      const rolled = wgRolls(r.src) ? wgRollLoops(plain) : { wgsl: plain, n: 0 };
      // the table holds exactly the rolled text (field passes) or naga's (backdrops, composites: a rolled paper drew
      // its background up to 10 levels off WebGL's), which naga parses and validates again
      expect(r.entry.wgsl, r.name).toBe(rolled.wgsl);
      if (/^bg|Comp$|^comp$|^bend$/.test(r.name)) expect(rolled.n, r.name).toBe(0);
      if (rolled.n) wgCheck(naga, rolled.wgsl);
      // only fragment programs with naga's gl_FragCoord_1 and no derivative or implicit-lod sample
      if (r.entry.stage === "vertex" || /\b(?:textureSample(?:Bias|Compare)?|dpdx\w*|dpdy\w*|fwidth\w*)\s*\(/.test(plain)) expect(rolled.n, r.name).toBe(0);
      // every rewritten bound carries the zero, and nothing else in the text moved
      expect(rolled.wgsl.split(WG_ROLL_ZERO).length - 1, r.name).toBe(rolled.n);
      const undo = new RegExp(`\\((\\d+i) \\+ ${WG_ROLL_ZERO.replace(/[().]/g, "\\$&")}\\)`, "g");
      expect(rolled.wgsl.replace(undo, "$1") === plain, r.name).toBe(true);
      total += rolled.n;
      if (rolled.n) per.push(`${r.name} ${rolled.n}`);
    }
    // the look passes (s11d's exp11d: c 21 bounds, a and b 22) are rolled
    for (const nm of ["look.C", "look.A", "look.B"]) {
      const r = rows.find((x) => x.name === nm || x.name === `${nm}.ubo`);
      expect(r, nm).toBeDefined();
      expect(r!.entry.wgsl.split(WG_ROLL_ZERO).length - 1, nm).toBeGreaterThanOrEqual(20);
    }
    // the form: `if !((_e3 < 4i)) {` -> `if !((_e3 < (4i + zero))) {`, both comparisons; a loop without a literal bound
    // and a program without gl_FragCoord_1 are left alone
    const fc = "var<private> gl_FragCoord_1: vec4<f32>;\n";
    const one = wgRollLoops(`${fc}fn f() {\n    loop {\n        let _e3 = i;\n        if !((_e3 < 4i)) {\n            break;\n        }\n    }\n    loop {\n        if !((_e4 <= 1i)) {\n            break;\n        }\n    }\n    loop {\n        if !((_e5 < n)) {\n            break;\n        }\n    }\n}\n`);
    expect(one.n).toBe(2);
    expect(one.wgsl).toContain(`if !((_e3 < (4i + ${WG_ROLL_ZERO}))) {`);
    expect(one.wgsl).toContain(`if !((_e4 <= (1i + ${WG_ROLL_ZERO}))) {`);
    expect(one.wgsl).toContain("if !((_e5 < n)) {");
    expect(wgRollLoops("fn f() {\n    loop {\n        if !((_e3 < 4i)) {\n            break;\n        }\n    }\n}\n").n).toBe(0);
    expect(wgRollLoops(`${fc}fn f() {\n    let d = fwidth(x);\n    loop {\n        if !((_e3 < 4i)) {\n            break;\n        }\n    }\n}\n`).n).toBe(0);
    expect(total).toBeGreaterThan(60);
    console.log(`[K1805 s11d] rolled ${total} loop bounds: ${per.join(", ")}`);
  });
});
