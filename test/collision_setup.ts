// K1773: every test file runs with the WASM collision loaded, as the app runs once its module is ready
// (src/physics/collision_wasm.ts). The "js" project in vitest.config.ts sets KNOT_COLLISION=js and reruns the pins
// (the goldens, the host lockstep, K87, K108) and the physics tests on forces.ts's JS; the module is loaded there
// too (so no host's loadCollisionWasm tries a fetch) and switched off.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { initCollisionWasm, setCollisionWasm } from "../src/physics/collision_wasm";

// happy-dom's files see an http import.meta.url; vitest runs from the repo root.
if (!initCollisionWasm(readFileSync(resolve(process.cwd(), "src/physics/collision.wasm")))) {
  throw new Error("collision.wasm did not instantiate");
}
setCollisionWasm(process.env.KNOT_COLLISION !== "js");
