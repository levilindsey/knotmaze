// K1805 s2: port + naga-translate program texts dumped by wg1.mjs (DUMP=<dir>), in Node, one line per file.
//   node scripts/run_node.mjs .claude/probes/K1805/s2/nagacheck.ts <dumpDir> [--write]
// --write keeps <name>.450.glsl and <name>.wgsl beside each input.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
import { init, translate } from "naga-wasm";
import { wgPort } from "../../../../src/render/gpu_field/gf_wgpu_port";

const [dir, flag] = process.argv.slice(2);
const req = createRequire(import.meta.url);
await init({ module_or_path: readFileSync(req.resolve("naga-wasm/naga_bg.wasm")) });
for (const f of readdirSync(dir).filter((n) => /^src\d+\.glsl$/.test(n))) {
  const src = readFileSync(join(dir, f), "utf8");
  const t0 = performance.now();
  try {
    const { glsl450, layout } = wgPort(src);
    if (flag === "--write") writeFileSync(join(dir, f.replace(".glsl", ".450.glsl")), glsl450);
    const wgsl = translate({ from: "glsl", to: "wgsl", source: glsl450, parseOptions: { stage: "fragment" } });
    if (flag === "--write") writeFileSync(join(dir, f.replace(".glsl", ".wgsl")), wgsl);
    console.log(`${f}: ok ${(performance.now() - t0).toFixed(0)} ms, ${src.length} -> ${wgsl.length} chars, loose ${layout.size} B, tex ${layout.tex.map((x) => x.name).join(",")}`);
  } catch (e) {
    console.log(`${f}: FAIL ${(performance.now() - t0).toFixed(0)} ms: ${(e instanceof Error ? e.message : String(e)).slice(0, 1500)}`);
  }
}
