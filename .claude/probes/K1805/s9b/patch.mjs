// K1805 s9b (patch.mjs): a probe-only rewrite of pass A's output in a scratch source tree (never in src/ of a branch):
// gfHA's three float lanes carry three GLSL expressions in pass A's main() scope instead of (ink, cov, hz), so the
// kit's raw `half` capture reads them back bit for bit on both backends. w (the label record) is kept, so pass B
// still routes as before. The files are restored from git first, so runs do not stack.
//   node patch.mjs <srcDir> <exprX> <exprY> <exprZ>        (exprs: GLSL floats, e.g. "x" "y" "ink"; "-" keeps the lanes)
//   node patch.mjs <srcDir> --restore
// Extra file edits: env WGSL_EDIT=<file.mjs> exports edit(src) -> src for src/render/gpu_field/wgsl/translate.ts
// experiments, and optionally `extra`: { "<repo-relative path>": (src) => src } for other files (gf_pass.ts here). All
// of them are restored from git first.
import { execFileSync } from "node:child_process";
import { writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const [srcDir, ...ex] = process.argv.slice(2);
const show = (rel) => execFileSync("git", ["-C", srcDir, "show", `HEAD:${rel}`], { encoding: "utf8" });
const rel = "src/render/gpu_field/gf_halves.ts";
const trRel = "src/render/gpu_field/wgsl/translate.ts";
const RESTORE = [rel, trRel, "src/render/gpu_field/gf_pass.ts", "src/render/gpu_field/gf_glsl.ts"];
for (const r of RESTORE) writeFileSync(join(srcDir, r), show(r));
if (ex[0] === "--restore") { console.log("restored"); process.exit(0); }
const orig = show(rel), trOrig = show(trRel);
const [X, Y, Z] = ex;
if (X !== "-") {
  const from = "gfHA = uvec4(floatBitsToUint(ink), floatBitsToUint(cov), hz, ";
  if (orig.split(from).length !== 2) throw new Error("patch: gfHA line not found once");
  const to = `gfHA = uvec4(floatBitsToUint(${X}), floatBitsToUint(${Y}), floatBitsToUint(${Z}), `;
  writeFileSync(join(srcDir, rel), orig.replace(from, to));
  console.log(`patched: x=${X} y=${Y} z=${Z}`);
}
if (process.env.WGSL_EDIT && existsSync(process.env.WGSL_EDIT)) {
  const m = await import(pathToFileURL(process.env.WGSL_EDIT).href);
  if (m.edit) writeFileSync(join(srcDir, trRel), m.edit(trOrig));
  for (const [r, fn] of Object.entries(m.extra ?? {})) {
    if (!RESTORE.includes(r)) throw new Error(`patch: ${r} is not in the restore list`);
    writeFileSync(join(srcDir, r), fn(show(r)));
    console.log(`${r} edited`);
  }
  console.log(`edits from ${process.env.WGSL_EDIT}`);
}
