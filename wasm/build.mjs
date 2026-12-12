// K1773: builds wasm/collision.ts (AssemblyScript) into src/physics/collision.wasm, the committed module the
// physics hosts load (src/physics/collision_wasm.ts). `npm run build:wasm` writes it; the agreement test
// (test/physics/collision_wasm.test.ts) builds in memory and fails when the committed binary differs, and the
// K108 test reads the text form's float ops. One place for the flags: -O3, the stub runtime (a bump allocator,
// nothing freed), no asserts, and never --fast-math (it would reassociate floats).
import asc from "assemblyscript/asc";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const SOURCE = fileURLToPath(new URL("./collision.ts", import.meta.url));
export const BINARY = fileURLToPath(new URL("../src/physics/collision.wasm", import.meta.url));

// The module's bytes and its text form, built from the source on disk.
export async function buildCollision() {
  const out = {};
  const log = [];
  const stream = { write: (s) => void log.push(String(s)) };
  const res = await asc.main(
    [SOURCE, "-O3", "--runtime", "stub", "--noAssert", "--outFile", "collision.wasm", "--textFile", "collision.wat"],
    {
      stdout: stream,
      stderr: stream,
      writeFile: (name, contents) => {
        out[name.replace(/^.*[\\/]/, "")] = contents;
      },
    },
  );
  if (res.error) throw new Error(`asc failed: ${res.error.message}\n${log.join("")}`);
  const binary = out["collision.wasm"];
  const text = out["collision.wat"];
  if (!(binary instanceof Uint8Array) || typeof text !== "string") {
    throw new Error(`asc wrote ${Object.keys(out).join(", ") || "nothing"}`);
  }
  return { binary, text };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { binary } = await buildCollision();
  writeFileSync(BINARY, binary);
  console.log(`wrote ${BINARY} (${binary.length} bytes)`);
}
