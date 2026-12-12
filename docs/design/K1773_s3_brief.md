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
