// K1456 s1: dump the 12 compile-worker sources the app links (gf_app.ts: home, pack, kRetry as with gfh=1), no GPU.
//   npx vitest run --config .claude/probes/K1456/s1/vitest.probe.config.ts   (env OUT=<dir>)
import { it } from "vitest";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { GfPass } from "../../../../src/render/gpu_field/gf_pass";

function fakeGl() {
  const polls = new Map<object, number>();
  const gl = {
    VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, COMPILE_STATUS: 3, LINK_STATUS: 4,
    createShader: () => ({}), shaderSource: () => {}, compileShader: () => {}, getShaderParameter: () => true,
    getShaderInfoLog: () => "", createProgram: () => ({}), attachShader: () => {}, deleteShader: () => {}, deleteProgram: () => {},
    linkProgram: (p: object) => { polls.set(p, 0); },
    getProgramParameter: (p: object, k: number) => { if (k === 0x91b1) { const n = (polls.get(p) ?? 0) + 1; polls.set(p, n); return n > 2; } return true; },
    getProgramInfoLog: () => "", getUniformLocation: () => ({}), getExtension: () => ({}),
    createVertexArray: () => ({}), deleteVertexArray: () => {}, createTexture: () => ({}), deleteTexture: () => {}, deleteQuery: () => {},
  };
  return gl as unknown as WebGL2RenderingContext;
}

it("dump", () => {
  const out = process.env.OUT ?? join(__dirname, "out", "src");
  mkdirSync(out, { recursive: true });
  const pass = new GfPass(fakeGl(), false, undefined, undefined, false, { home: true, pack: true, kRetry: true });
  const s = pass.compileSources();
  s.forEach(([vs, fs], i) => { writeFileSync(join(out, `${i}.frag`), fs); writeFileSync(join(out, `${i}.vert`), vs); });
  console.log(s.map(([, fs], i) => `${i}:${fs.length}`).join(" "));
  pass.dispose();
});
