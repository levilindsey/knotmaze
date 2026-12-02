# K1643 stage 10: would a WASM collision pass pay? A measured prototype, not a landing

Performance research with numbers. NOTHING from this stage lands on master: the output is a prototype on your
branch, a measurement and a recommendation. Read first: the `## Handoff` of `docs/design/K1643_s8_brief.md` and
`docs/design/K1643_s9_brief.md`, `.claude/probes/K1643s9/notes.md`, and the 2026-10-10 audit's lever list in
`docs/design/K1643_perf_plan.md` ("The 2026-10-10 audit's levers, under gf").

## Known

- After stages 2, 8 and 9 (0fc842ce0) the exact JS levers in the collision pass are close to used up. On A the
  physics worker is still 100 % busy in a drag at about 0.7x real time; the step splits collision 77.4 %
  (its own loop about 72 %), repulsion 12.3 %, the rest under 3 % each.
- The physics must stay BIT-IDENTICAL to today's JS on every device (K108: one link builds one maze
  everywhere; `test/physics/byte_identity.test.ts`). WASM f64 add, sub, mul, div and sqrt are IEEE-exact like
  JS's; anything else (hypot, trig, fused multiply-add, a compiler's reassociation) is not allowed. Check
  what `applySegmentCollision` and `applyRepulsion` call.
- The repo has no WASM toolchain and Levi has not approved one: this stage only measures.

## This stage

1. Port `applySegmentCollision` (its whole pass: grid build, walk, rejects, solves, pushes) to WASM working
   on the particle system's existing typed arrays (shared or copied memory: measure both if copying is not
   free). Pick the toolchain by what keeps the arithmetic exact and the build small; say what it adds
   (devDependencies, build step, bytes shipped, whether the .wasm can be committed prebuilt so the build and CI
   need no new tool). Keep it out of `src/` imports on master's path: a probe build only.
2. Measure in Node with the stage 8/9 benches: positions bit-identical on A, D and L against master's JS, and
   C/M for the whole step. If it is not bit-identical, find which operation differs and whether it can be made
   exact; report that rather than a faster inexact number.
3. If exact and at most 0.75 on A in Node: one browser drag on A (k1643.mjs, A B B A, master-master control),
   substeps a second.
4. **Done:** a table (exact or not, C/M on A, D, L, the drag if run), what the port costs to own (lines, the
   toolchain, how a future forces.ts change stays in step with it: one source of truth or two), and a
   recommendation: land it in a later stage, or drop it. Also one paragraph on the alternative the profile
   suggests, if any (e.g. the same pass in JS over a struct-of-arrays copy).
## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the numbers, tests,
what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1643-s10` (`git worktree add -b k1643-s10 <path> origin/master`); `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1643s10/`. No other agent runs now. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; do exactness work first and timings in few,
short batches); ports 5850 to 5854; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1643s10/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.

## Handoff

2026-12-01, 08:04-08:22, branch `k1643-s10` (worktree `.claude/worktrees/k1643-s10`), stopped because Done
holds. Nothing in `src/` changed; everything is under `.claude/probes/K1643s10/` (`notes.md` has the details).

**Verdict: drop it.** The WASM pass is exact but buys about 6 % on A's pass and nothing on D or L, far from
the 0.75 gate, so no browser drag was run. That is not worth a second source of truth and a toolchain.

- **Port.** `wasm/collide.ts` is an AssemblyScript port (592 lines) of `buildGrid` and the whole of
  `applySegmentCollision` (forces.ts 143-819): it loads f32, does its math in f64 in JS's order and stores
  f32 again. It uses raw load and store over a layout that JS manages. The compiled module calls only f64
  sqrt, min, max, abs and floor: no hypot, trig or FMA, and binaryen ran without fast-math.
- **Probe build.** `wasm/build.ps1` runs asc `-O3 --runtime stub --noAssert` and produces 7511 bytes (3103
  gzipped). `wasm/gen.mjs` then writes a candidate copy of src whose forces.ts runs the wasm. The wasm is
  inline as base64 and instantiated synchronously, and its arrays are copied in and out on every call.
- **Toolchain.** assemblyscript 0.28.21 was installed outside the repo in `$env:TEMP\k1643s10tools`, together
  with binaryen and long (101 MB).
- **Exact.** All 144 captured passes on each of A, D and L are bit-identical: positions, zPos, emergent rows
  and violation rows, both with the copies and with the call alone. bench.ts reports "state bit-identical"
  on A, D and L.
- **Numbers.** Everything ran under the perf lock; the outputs are `out/t1.txt`, `t2.txt` and
  `t3_converge.txt`, all untracked. Columns: step = s8's bench.ts whole step; pass = pmicro10's ms per pass;
  C = wasm with its copies; S = the wasm call alone, which is what shared memory would cost.

  | link | step C/M | pass M ms | pass C ms | pass S ms | copies ms | pass C/M | pass S/M |
  |---|---|---|---|---|---|---|---|
  | A | 0.956 | 2.070 | 1.950 | 1.932 | 0.015 | 0.942 | 0.933 |
  | D | 1.010 | 0.988 | 0.969 | 0.970 | 0.015 | 0.980 | 0.982 |
  | L | 1.010 | 0.712 | 0.710 | 0.697 | 0.016 | 0.998 | 0.980 |

  Master-against-master controls read 1.012, 0.991 and 0.992 for the step and 0.999, 0.993 and 0.988 for the
  pass, so D and L are inside the noise.
- **Not a tiering artifact or a build setting.** Under `--no-liftoff` the pass reads 0.950, 1.000 and 0.981.
  An `-O3 --converge` build produced different bytes but the same C ms per pass.
- **No WASM trick reaches the gate.** s9's profile puts the entries and filters at 19.4 % of A's pass. Even
  if SIMD made them free, the pass would sit near 0.75 and the step near 0.80.
- **Cost to own.**
  - Two sources of truth: collide.ts would have to mirror every change to forces.ts by hand, with an
    exactness test (pmicro-style captures) to catch drift.
  - About 157 lines of glue.
  - assemblyscript as a devDependency (101 MB of node_modules).
  - A committed prebuilt .wasm would keep the tool out of the build and out of CI, but a drift check would
    still need the tool.
- **Alternative (unmeasured).** WASM removed what V8 adds to this loop and gained only 6 %. So the pass is
  bound by its own work: the number of candidate pairs, reject branches it cannot predict, and the serial
  Gauss-Seidel order.
  - **A JS struct-of-arrays copy:** each entry in grid order (x0, y0, x1, y1, z, chain, junction), kept
    current through `kOf` in afterPush. It would make the entries → j → next[j] → pos gathers sequential and
    stay exact. But A's arrays already fit in L2 (3014 particles: positions take 24 KB), so expect a gain of
    a few percent, like WASM's.
  - **Levers with more room** change which pairs are tested, or their order: a pair list reused across
    substeps, or a Jacobi or coarser solve. None of them can match today's walk bit for bit. Deciding
    whether physics may change, with the byte-identity goldens re-frozen as long as every device still gets
    one result per build (K108), is Levi's call.

Next: none for WASM. Close the WASM lever in `docs/design/K1643_perf_plan.md`. A stage 11 would need either
Levi's answer on whether physics may change, or a struct-of-arrays prototype measured the way this one was.


