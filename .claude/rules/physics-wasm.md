---
paths:
  - "wasm/**"
  - "src/physics/collision_wasm.ts"
  - "src/physics/forces.ts"
  - "test/physics/collision_wasm.test.ts"
  - "test/collision_setup.ts"
---

# The WASM collision (K1773)

THE WASM COLLISION (K1773 s3, 2026-12-11; design and measurements in
`docs/design/K1773_s2_brief.md` and `K1773_s3_brief.md`, their Handoffs).
`applySegmentCollision` (`src/physics/forces.ts`), the narrow phase that
was about 40% of a drag's physics, has a SECOND IMPLEMENTATION:
`wasm/collision.ts`, AssemblyScript (0.27.31, a pinned devDependency),
built by `npm run build:wasm` (`wasm/build.mjs` holds the flags: `-O3
--runtime stub --noAssert`, never `--fast-math`) into
`src/physics/collision.wasm`, which is COMMITTED and ships as one hashed
asset (`new URL("./collision.wasm", import.meta.url)`, shared by the
index and physics_worker chunks). `particle_system.ts` calls the
dispatcher in `src/physics/collision_wasm.ts`. K1816 (2026-12-11) ported
`applyRepulsion` the same way (`repulse()` in the module, the dispatcher's
`applyRepulsion` with forces.ts's signature); its grid build is the
module's `buildGrid`, which collide() already used. Every other function
of the substep was under 2% of A_4's drag (K1816's profile), so the rest
stays JS.

- **BINDING: the two give the same bytes.** A change to the JS collision
  (or to anything it inlines) gets the same change in the port and a
  `npm run build:wasm`, in one commit. `test/physics/collision_wasm.test.ts`
  fails on drift (A_4 and L, settle and drag, the dump hashes every 15
  substeps), on a stale binary (it builds in memory and compares bytes;
  the module holds no paths, LF and CRLF sources build the same bytes,
  and `.gitattributes` keeps `*.wasm` binary) and when the WASM taking
  over mid-settle or mid-drag changes anything. No test makes the WASM
  trap; the blocked-fetch fallback was checked once in Chrome (s3's
  Handoff).
- **Exact by construction:** f64 in the JS's order; f32 reads promote,
  stores demote round-to-nearest-even like a `Float32Array`; core wasm
  has no FMA. K108 binds the port: `test/core/deterministic_math.test.ts`
  scans its source and the module's float ops (binaryen): exact ops only,
  no SIMD, no import but `env.abort`. Other engines are untested
  in a browser (Firefox, Safari, the phone): the K108 scan is the guard.
- **Loading never waits.** Both hosts call `loadCollisionWasm()` at start
  (the worker before its core, `InThreadHost` in its constructor); the
  steps run the JS until the module is ready, then the WASM. No
  WebAssembly, a failed fetch or compile, or a trap: the JS from then on
  (a trap copies nothing back, so the JS rerun of that call starts from
  the same state). Each call copies the inputs in and positions, zPos and
  the collector and violation rows back (about 0.05 ms a substep on A_4),
  so ParticleSystem's arrays, the snapshot layout and the host seam are
  unchanged.
- **Copies stay per call (K1816, measured).** A per-substep "hold" (the
  topology rows, rest material, covers, anchors and kink loops copied once
  a substep, keyed by source array, pointer and length; commit 6172147cb)
  was byte-equal but SLOWER in the app: A_4's drag 10.87-11.00 ms a
  substep without it, 11.12-11.38 with it (n = 3 each, interleaved),
  though a single sampled profile put `collideWasm`'s self time at 2.0%
  of the worker without it and 0.8% with it. Why it lost is not known.
  Retry it only with a measured gain, not a profile.
- **Tests run both.** `vitest.config.ts` has two projects: "wasm" (the
  whole suite; `test/collision_setup.ts` loads the module) and "js"
  (`KNOT_COLLISION=js`: test/physics, quiescence, K87, K108 and
  daily_link on the JS). The goldens hold on both. K1816: the agreement
  test also runs each port alone (`setWasmFunction("collide" |
  "repulse", false)` puts one back on its JS), and checks that a scene
  with kinks (repulsion's `kinkOf` path) is among them. A drifted port
  fails it (checked by mutation for `repulse`).
- **Probe:** `globalThis.__knotCollision` on the thread that steps (the
  physics worker's global; main's with `phw=0`): `impl`, `compileMs`,
  `loadStartMs`, `readyMs`, `firstCallMs`, `firstCallImpl` (ms on that
  thread's clock, zero at `origin` = its `performance.timeOrigin`) and
  `error`. Kit: `.claude/probes/K1773/s3kit/` (t3.ps1 + k3.mjs drag
  batches, sum3.mjs, run3.ps1 cold | rest).
- **Measured (s3, interleaved with master d53d5c110, n = 3, desktop
  Chrome, worker host):** A_4's drag 14.17 -> 11.46 ms a substep, sim/wall
  0.568 -> 0.697, first sleep 11.92 -> 10.27 s wall, drag fps 55.3 ->
  55.2 (main draws; the worker steps). L's drag 6.91 -> 5.91 ms a
  substep; L already ran at real time (sim/wall 0.986 both), so there
  the gain is idle worker time. Every WASM run beat every master run.
  The module compiles in 0.3-0.6 ms and is ready about 60 ms after its
  fetch starts (about 0.4 s into a cold page), long before the first
  step. Cold first full picture on A_4 (fresh profile, n = 7): median
  13.35 s master, 13.40 s WASM, inside the 1.5 s spread; the first
  stepped state reached main 0.17-0.24 s after the picture with the
  WASM against 0.64-0.69 s on master (n = 4; inferred, untested: the
  JS collision's first calls run unoptimized). At rest (`phw=0`, A_4
  and daily 1's design): the same physics hashes and 0 px between the
  builds. K1816's `repulse` on top (interleaved with master 709270c8d,
  n = 3, same setup): A_4's drag 11.42-11.64 -> 10.87-11.00 ms a
  substep, sim/wall 0.69-0.70 -> 0.73-0.74, first sleep 10.33-10.67 ->
  10.27-10.31 s; L 5.94-6.01 -> 5.36-5.43 ms a substep (already real
  time); drag fps unchanged. Its cold load and rest pixels: K1816's
  Handoff.
