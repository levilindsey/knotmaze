// K1773 s3: does the committed binary build the same from an LF checkout (CI on Linux) as from a CRLF one (this
// Windows worktree)? Compiles both line endings of wasm/collision.ts with wasm/build.mjs's flags and compares each
// with src/physics/collision.wasm.
//   node .claude/probes/K1773/s3kit/lf_check.mjs   (from the checkout)
import asc from "assemblyscript/asc";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

const src = readFileSync("wasm/collision.ts", "utf8");
const committed = readFileSync("src/physics/collision.wasm");
const dir = mkdtempSync(join(tmpdir(), "k1773s3-lf-"));
for (const [name, text] of [["lf", src.replace(/\r\n/g, "\n")], ["crlf", src.replace(/\r?\n/g, "\r\n")]]) {
  const file = join(dir, `collision_${name}.ts`);
  writeFileSync(file, text);
  const out = {};
  const log = [];
  const res = await asc.main([file, "-O3", "--runtime", "stub", "--noAssert", "--outFile", "c.wasm"], {
    stdout: { write: (s) => void log.push(String(s)) },
    stderr: { write: (s) => void log.push(String(s)) },
    writeFile: (n, c) => { out[n.replace(/^.*[\\/]/, "")] = c; },
  });
  if (res.error) throw new Error(log.join(""));
  const b = Buffer.from(out["c.wasm"]);
  console.log(`${name}: ${b.length} bytes, ${b.equals(committed) ? "SAME as" : "DIFFERS from"} the committed ${committed.length}`);
}
console.log(`temp dir (delete it by name): ${dir}`);
