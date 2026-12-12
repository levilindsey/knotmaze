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
import { GF_VS } from "../../../src/render/gpu_field/gf_glsl";
import { GfComposite, GfPass } from "../../../src/render/gpu_field/gf_pass";
import { gfDefaultSources, gfPassSources } from "../../../src/render/gpu_field/wgsl/sources";
import { gfWgslRows, type GfWgslRow } from "../../../src/render/gpu_field/wgsl/table_build";
import { wgCheck, wgKey, wgPort, wgResolve, wgTranslate } from "../../../src/render/gpu_field/wgsl/translate";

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
  return srcs;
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
    // re-count it.
    expect(rows.filter((r) => r.entry.stage === "vertex").length).toBe(1);
    expect(rows.length).toBe(26);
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
      for (const t of L.tex) expect(t.sample).toBe(t.u ? "uint" : "unfilterable-float");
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
});
