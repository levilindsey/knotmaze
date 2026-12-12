# K1773 s3: ship the WASM collision (exact, about 1.24x sim/wall in A_4's drag)

Levi, 2026-12-08: "Let's focus on perf this week". s2 (Handoff in
`docs/design/K1773_s2_brief.md` on branch `k1773-s2`, tip b746725d9; kit
`.claude/probes/K1773/s2kit/`) observed: an AssemblyScript port of
`applySegmentCollision` is byte-equal to the JS on every call and at all
16 digest checkpoints on A and L (Node and a browser worker), and a
substep in the app's drag drops from 14.0-14.2 to 11.2-11.4 ms (sim/wall
0.57 to 0.70-0.72). This stage makes it production code.

## This stage

Worktree `.claude/worktrees/k1773` (on `k1773-s2`): `git checkout -b
k1773-s3` there, then `git rebase origin/master` if master moved.

1. **Source and build.** The AssemblyScript source under `src/physics/`
   (or `wasm/`), AssemblyScript as a pinned devDependency, an npm script
   that builds the `.wasm`. Pick committed-binary or build-at-build-time
   by what keeps `npm test`, `npm run dev`, `npm run build` and the CI
   deploy (`.github/workflows/deploy.yml`) working with no extra manual
   step; if the binary is committed, a test fails when it is stale
   against its source. The module ships once (one asset or one shared
   chunk), not copied into three chunks. The K122 notices build must
   still pass (a new bundled package needs its license entry; a
   build-only tool does not).
2. **Wiring.** The worker and the in-thread host (`phw=0`, and the
   worker-cannot-start fallback) both use the WASM collision when
   WebAssembly is available and the module is ready, else the JS, with
   identical results either way (so a switch mid-run is harmless, but
   keep it simple: decide once before the first step if that costs no
   load time, otherwise switch when ready). Keep s2's per-call copies
   (snapshot layout and the host seam unchanged). Load time must not
   grow: measure the module's compile and the first step's start.
3. **Tests.** A vitest agreement test: JS against WASM on real scenes (A
   and L, settle and drag), byte-equal state at checkpoints. The goldens,
   `physics_host.test.ts`, K87 and K108 pins untouched and green, run
   with the WASM path on and with it off. Extend the K108 determinism
   test to the port's source (no engine-rounded math).
4. **Measure** (interleaved with master, n >= 3, under the perf lock):
   ms per substep and sim/wall in A_4's and L's drag, drag fps, first
   sleep time on load, cold first full picture on A_4 (must not be
   later), 0 px at rest on A_4 and the daily after a settle, `npm test`,
   `npm run build`.
5. Lore: a short entry in `.claude/rules/physics-worker.md` (or a new
   narrow rules file with its index row) on the two implementations and
   the agreement test; the structure list in CLAUDE.md gets the new
   files' lines.

Land-ready: byte-equal everywhere tested, faster in every run, load not
slower, all tests and the build green.

Test links: A_4 `?4.FGH1HtvQeDjm6e4BII`, L `?3.FCBQ1H6L4-6NPbeg8HHN09w`,
daily `?daily=1`.

## Rules

- PowerShell only. Commit WIP at every milestone; never push; never edit
  LEDGER.md. Probe tools tracked with `git add -f`, outputs untracked.
- Perf lock through `scripts/perf_lock.ps1`, holds under 25 min.
- Never use Chrome's `--virtual-time-budget`. No physics golden, pin or
  snapshot changes. Never run wrangler scaffolding. Delete only Chrome
  profiles your own kit created, by their exact names.
- Stop when land-ready or at 2 h wall clock (`Get-Date` now and at each
  milestone). Then commit, append a `## Handoff` here and report: what
  was built, the before/after table, the load numbers, what is untested
  (other engines, the phone), a `Ledger items` list and the handle fields.

## Handoff (s3, 2026-12-11, 18:37-19:35)

The land-ready bar held on everything measured. Branch `k1773-s3` (worktree
`.claude/worktrees/k1773`) is s2's commits plus s3's; origin/master
d53d5c110 is an ancestor (a fast-forward), and the branch does not hold
the pre-K1493 history. Nothing was pushed.

**Built.**
- `wasm/collision.ts`: s2's port. `wasm/build.mjs` and `build.d.mts`:
  the asc flags (`-O3 --runtime stub --noAssert`). `npm run build:wasm`
  writes `src/physics/collision.wasm` (9721 bytes, committed;
  `.gitattributes` has `*.wasm binary`).
- `src/physics/collision_wasm.ts`: the dispatcher, with the same
  signature as forces.ts.
  - It runs the JS until the module is ready.
  - A failed load, or a trap, falls back to the JS.
  - `loadCollisionWasm` (browser, never rejects) and
    `initCollisionWasm` (Node).
  - `globalThis.__knotCollision` is the probe.
- **Wiring.**
  - `particle_system.ts` imports from it.
  - `physics_worker.ts` loads the module before its core.
  - `InThreadHost` loads it in its constructor (`phw=0` and the fallback
    when the worker cannot start).
  - s2's per-call copies are kept; the snapshot layout and the seam are
    unchanged.
- **Tests.**
  - `test/physics/collision_wasm.test.ts`:
    - the stale-binary check;
    - A_4 and L, settle, drag and release, JS against WASM at every
      15-substep checkpoint;
    - the WASM taking over mid-settle and mid-drag.
  - `test/collision_setup.ts`, plus two vitest projects: "wasm" (the
    whole suite) and "js" (`KNOT_COLLISION=js`: test/physics, quiescence,
    K87, K108, daily_link).
  - K108 is extended to the port: a source scan and a binaryen scan of
    the module's float ops (exact ops only, no SIMD, the only import is
    `env.abort`).
- **Build.** One asset, `assets/collision-<hash>.wasm` (9.72 kB, 4.28 kB
  gzip). AssemblyScript is a build-only devDependency (pinned 0.27.31),
  so it needs no credits entry, and the notices build passes.
- **Lore.** `.claude/rules/physics-wasm.md` with its `docs/lore_index.md`
  row, physics.md's list line and WASM-lever note, and CLAUDE.md's
  structure and Running Locally lines.
- **Kit.** `.claude/probes/K1773/s3kit/`:
  - `t3.ps1` + `k3.mjs`: drag batches;
  - `sum3.mjs`;
  - `run3.ps1 -What cold|rest` (`cold3.mjs`, `rest3.mjs [block=1]`,
    `compare3.py`);
  - `lf_check.mjs`.

  The outputs in `out/` are untracked.

**Before/after.** All runs observed, desktop Chrome 158, worker host, the
perf lock held, master and WASM interleaved, n = 3 each:

| | master d53d5c110 | WASM 00e29bb43 |
|---|---|---|
| A_4 drag ms/substep | 14.25, 13.82, 14.17 (med 14.17) | 11.50, 11.46, 11.33 (med 11.46) |
| A_4 drag sim/wall | 0.565, 0.581, 0.568 | 0.696, 0.697, 0.707 |
| A_4 drag fps | 55.0, 55.5, 55.3 | 55.3, 55.2, 55.2 |
| A_4 first sleep (s, warm profile) | 11.92, 11.87, 11.96 | 10.12, 10.36, 10.27 |
| L drag ms/substep | 6.98, 6.83, 6.91 | 5.91, 5.85, 5.94 |
| L drag sim/wall | 0.986, 0.986, 0.985 | 0.985, 0.982, 0.985 |
| L drag fps | 55.8, 55.8, 55.6 | 55.8, 55.6, 55.6 |
| L first sleep (s) | 6.16, 6.17, 6.21 | 6.06, 6.07, 6.07 |

Every WASM run is faster than every master run on both links. L already
ran at real time, so there the gain is idle worker time, not sim/wall.

**Load.** A_4 `&am=instant&snd=none`, a fresh profile per load, two
interleaved batches, n = 7 each.

- **First full picture** (gf passes > 0):
  - master 12.59-14.14 s (median 13.35);
  - WASM 12.22-13.88 s (median 13.40);
  - the WASM load was earlier in 4 of 7 rounds.

  The 0.05 s median difference is inside the 1.5 s spread: no difference
  shows at this n.
- **First stepped state on main** (`__knotPerf().substeps` > 0, second
  batch, n = 4):
  - master 0.64-0.69 s after the picture;
  - WASM 0.17-0.24 s after.

  Inferred, not tested: the JS collision's first calls run unoptimized.
- **The module.** The fetch starts 0.30-0.42 s into the page, compile
  takes 0.4-0.6 ms and it is ready at 0.36-0.49 s. The first collision
  call (WASM in every load) comes after the first picture.

**Rest.** `phw=0`, A_4 and `?daily=1` with probe params. Those params
make the daily an ordinary design: daily 1's design, not daily mode.
Each load is aligned to sim 40.017, clocks pinned, and the view gate
passed.

- **Physics hashes.** a9cff973 (A_4) and 47e9c2f3 (daily) on every load
  of both builds.
- **Pixels.** 0 px between master and WASM in the thread area and the
  frame. The exception: a profile's first, cold load differs from the
  warm loads by 1 px (max 20). That happened twice, in master's r1 and
  in the blocked run, and against its own build too, so it is the floor.
  The two cold loads match each other at 0 px.
- **Fallback.** With every `.wasm` request aborted (`block=1`), the
  in-thread host ran the JS (`js/js`, error "Failed to fetch"), with the
  same hashes and 0 px against master's cold load.

**Checks.**
- `npm test`: 289 files and 3520 tests passed, 2 files and 9 tests
  skipped.
- `npm run build`: green.
- `lf_check.mjs`: LF and CRLF copies of the source both build the
  committed bytes (Node 23.7.0).

**Untested.**
- Other engines (Firefox, Safari) and the phone (Chrome on the Pixel
  11). The K108 op scan is the guard.
- CI: Linux, Node 22, and the freshness test there.
- The in-thread host's drag timing.
- A trap mid-call. No test makes the module trap.
- A failed fetch in the worker (only the in-thread fetch was blocked).
- A switch mid-run in a browser: in every measured load the module was
  ready before the first step. Node's switch test covers it.

**node_modules.** `npm install` in this worktree replaced its
`node_modules` junction with a real directory, so the main checkout's
`node_modules` still lacks assemblyscript, binaryen and long. After the
merge, run `npm ci` in the main checkout, or its `npm test` fails at the
setup file and the freshness test.
