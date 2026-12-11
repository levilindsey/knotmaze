# K1456 S25: the three full programs' compile seconds

Levi, 2026-12-08: "We've really got to fix the initial load time." Target:
full look 12 s cold on the desktop. Bar: the picture does not change (0 px
at rest on A_4, D_1, L and the daily).

## What S24 measured (docs/design/K1456_s24_brief.md, Handoff)

A cold A_4 load is start-up 0.7-0.9 s, then the D3D compiles of full0 /
full1 / full2, started together at about one core each: 15.4 / 20.4 /
21.9 s (bare: 14.7 / 19.6 / 22.8 s), then a 0.45 s tail. Nothing in the
load's sequencing is worth more than about 1.3 s. The lever left is how
long the driver takes to compile each program, that is, the shader text.

## This stage

1. Read, through the shell, the Handoff sections of the earlier K1456 and
   K1643 briefs that touched compile time (`Select-String -Pattern
   'compile' docs/design/K1456_S*.md, docs/design/K1643*.md -List`), and
   `.claude/rules/render-gpu-field.md` and `render-shaders.md`. List in
   your report, in five lines, what was already tried and what it gave, so
   this stage repeats none of it.
2. Build (or reuse: S24's bare harness, `.claude/probes/K1456/s24/`) a
   harness that compiles ONE program's text in a cold Chrome (fresh
   profile, D3D11 ANGLE as Levi's desktop runs) and reports its seconds.
   Timings on this machine are noisy (other agents run): take the perf
   lock through `scripts/perf_lock.ps1`, interleave variants A B A B, and
   report medians of at least 4 with ranges. Call a difference real only
   when the ranges do not overlap.
3. Attribute the slowest program's seconds to its parts: compile variants
   with one part stubbed out at a time (each gap-search loop, the paint
   library, the section and FX paths, each data-table fetch helper, each
   loop with a non-constant bound, each big inlined function called from
   several sites). A stubbed variant draws wrong; it is a measurement, not
   a candidate. Deliver a table: part, seconds it accounts for.
4. For the two or three costliest parts, write a real variant that draws
   the same picture and compiles faster. Known directions, none of them
   prescribed: loops the HLSL translator unrolls (bounded `for` with
   `break`, texture fetches inside loops, which force unrolling or
   gradient fixes: use `texelFetch`/`textureLod`); the same big function
   inlined at many call sites (call it once, select inputs before the
   call); work that could move to a data table or a second cheap pass;
   splitting one slow program into programs that compile in parallel on
   separate cores (three compile at once today; the machine has more
   cores) if the split draws the same pixels.
5. Land-ready means: 0 px at rest against master on A_4, D_1, L and the
   daily (the kit's compare), drag frame time on A_4 not worse (median of
   3, under the lock), `npm test` green, and the cold full look measured
   interleaved against master. If no variant is land-ready by the cap,
   the attribution table and the measured variants are the deliverable.

Test links: A_4 `?4.FGH1HtvQeDjm6e4BII`, D_1 `?1&tlk=border`, L
`?3.FCBQ1H6L4-6NPbeg8HHN09w`, daily `?daily=1`.

## Rules

- Branch `k1456-s25` in its own worktree off origin/master, PowerShell
  only. Commit WIP at every milestone; never push; never edit LEDGER.md.
  Probe tools under `.claude/probes/K1456/s25/` (tools tracked with
  `git add -f`, outputs untracked).
- Never terminate the gf compile worker mid-link. Never use Chrome's
  `--virtual-time-budget`. No physics golden changes.
- K1456 S23 is changing the quick tier's borders in the same folder
  (`src/render/gpu_field/`): keep out of the quick program's text and of
  `gf_app.ts`'s quick sequencing; if you must touch a shared file, keep
  the edit small and say so.
- Stop when step 5 holds for a variant, or at 2 h wall clock (`Get-Date`
  now and at each milestone), whichever comes first. Then commit, append
  a `## Handoff` here, and report: the tried-before list, the attribution
  table, each variant's seconds (observed, with n and ranges; anything
  inferred marked so), what is land-ready, a `Ledger items` list and the
  handle fields.

## Handoff (S25, 2026-12-11, stopped 04:35 at the brief's Done: no variant won, so step 5 was not run)

**Nothing is land-ready; nothing in `src/` changed.** The deliverable is the attribution table and the
measured variants below. Every number is observed: one program compiled cold in a fresh-profile Chrome
(D3D11 ANGLE, salted source), under the perf lock, variants interleaved round by round, n = 4 per row, wall
seconds median [min-max] (GPU-process CPU seconds agree within 0.2 s on every row). Other agents ran on the
machine throughout. A difference counts only where the ranges do not overlap.

### Tried before (S3-S24)

1. FXC flags: optimization level, `[loop]`, `[branch]`, ANGLE's nested-break switch (S3/S4) - no gain; FXC's
   optimizer is about 82% of a compile and cannot be switched off (S20).
2. Fixed texture index, SampleLevel, more loop levels (S16); an exact-in-math merge moved about 1300 px
   through FXC's codegen (S16 c1).
3. Fewer texture load sites: 40% fewer reads bought B 0.17 s (S18); a one-member uniform block saved A
   1.17 s offline but needs a `gf_app.ts` edit (S18).
4. Loop merges in passes A and B (S17, unlanded: A 11.0 to 9.8 s, B 8.9 to 8.43 s offline); B's `lkGap`
   about 5.7 s (S17/S19).
5. Starting the compile earlier and a second worker (S2/S3) do not bring the first composite sooner: one
   program's own FXC compile bounds it.

### The three programs, cold (base1, n = 4)

A (pass A, layers side) 11.54 [11.05-11.90]; B (the look) 9.67 [8.79-11.70]; C (the scan + cutJoin)
9.07 [8.83-9.34]. A is the slowest, so A was attributed.

### Attribution of pass A (one part stubbed at a time; the pictures are wrong, timing only)

stA1 (base 10.22 [10.04-10.57]):

| Part stubbed | wall s [range] | saves |
|---|---|---|
| `layers()` whole | 0.83 [0.82-0.86] | 9.4 (the rest of the program is under 1 s) |
| the oneFace loop (piece + corner faces) | 1.61 [1.58-1.68] | 8.6 |
| the burial m loop inside it | 3.55 [3.38-3.63] | 6.7 |
| `armBur` (-> `outlineBur`) | 7.04 [6.87-7.21] | 3.2 |
| `pieceD` (its 6 sites made loop-free) | 8.30 [8.24-8.72] | 1.9 |
| the fill block after the burial loop | 8.88 [8.55-9.06] (r0 31.0 was a load spike, load 53) | 1.3 |
| `foldPair` | 9.18 [8.36-9.49] | 1.0 |
| member + depth + keyBin + tipSink | 9.21 [8.95-9.51] | 1.0 |
| `member` | 9.65 [9.56-10.07] | 0.6 (touches the base range) |

Within noise: rvM, thru, warp, depth, exAt, inSector, the insertion sort, the corner-key entry loop, cjM,
the composite, foldD, piece faces alone, corner faces alone (each face kind alone keeps the loop's code).

stA2, inside the burial loop (base 10.83 [10.54-11.33]):

| Part stubbed | wall s [range] | saves |
|---|---|---|
| `outsideArms` (both sites) | 9.31 [9.18-9.96] | 1.5 |
| `outlineBur`'s cell loop | 9.47 [9.21-10.31] | 1.4 |
| `outlineBur`'s inner piece loop | 9.67 [9.31-9.96] | 1.2 |
| `foldCorner` (5 Newton steps over `footNear2`) | 9.73 [9.22-10.07] | 1.1 |
| the fill block's `outsideArms` | 10.07 [9.55-10.30] | 0.8 |
| `outlineBur`'s `outsideArms` | 10.03 [9.65-10.65] | 0.8 (overlaps) |
| the home/end-arm branch | 10.30 | 0.5 (overlaps) |
| `outlineBur`'s foot loop; the corner jm block; the fill block's inTube | 10.58-10.82 | noise |

Reading: the seconds follow how much pieceD-loop-bearing code is inlined into the burial loop
(`outsideArms`, `outlineBur`'s two loops, `foldCorner`), about 0.8-1.5 s per helper, and the parts sum to
more than the loop (they share the unrolled context).

### Exact rewrites measured (same picture by construction; none faster)

| Rewrite (`rv25.mjs`) | what | wall s [range] | base, same run |
|---|---|---|---|
| deferArm | corner faces' own-arm `armBur` moved to a second loop after the burial loop | 10.74 [10.64-11.08] | 10.68 [10.58-10.87] |
| deferFold | piece faces' `foldPair` moved likewise | 10.90 [10.79-11.21] | " |
| deferBoth | both | 10.71 [10.48-10.81] | " |
| f0one | the burial loop's two `pieceD` sites as one (m = -1 takes f0) | 10.56 [10.55-11.20] | " |
| flatOA | `outsideArms`' piece x segment loops as one loop | 11.37 [10.74-11.73] | 10.79 [10.71-11.67] |
| flatOB | `outlineBur`'s inner loop flattened likewise | 11.00 [10.54-11.29] | " |
| flatAll | flatOA + flatOB + the fill block's inTube flattened | 11.63 [11.52-11.73] | " (slower) |
| fcDyn | `foldCorner`'s 5 steps with a runtime trip count | 10.58 [10.39-10.81] | 10.53 [10.45-10.57] |
| dynAll | every constant trip count made runtime (20 loops) | 10.83 [10.68-11.06] | " (slower, no overlap) |

Control: the preprocessed text (`pp25.mjs`) against the app's dumped pass A: 10.57 [10.50-10.66] against
10.94 [10.48-11.93], the same program.

Conclusion: moving, merging or flattening loops does not cut FXC's seconds, and stopping unrolling costs
more. Only removing code does. The routes left need the data plane:
- Precompute on the CPU what the burial loop recomputes per pixel. Candidates: a corner tip face's
  `outlineBur` (its q is the corner's T, fixed per corner, so its `outsideArms` and cell loop are per-corner
  constants); `foldPair`'s gap test (per piece pair, not per pixel).
- S18's uniform block for pass A (-1.17 s offline, needs `gf_app.ts`; S23 has landed, so that file is free).
- Or drop a helper from pass A's first program, if the look accepts it for the first frames (a look call
  for Levi, not a technical variant).

### Tools (`.claude/probes/K1456/s25/`, outputs in `out/`, untracked)

- `one25.mjs <vs> <out.jsonl> <rounds> name=frag,...`: one program per fresh profile, cold, rounds
  interleaved; a row per compile (wall ms, GPU-process CPU ms, load).
- `run25.ps1 -Tag <t> -Rounds 4 -List "a=path,b=path"`: one25 under `scripts/perf_lock.ps1`, then sum25.
- `sum25.mjs <jsonl>...`: n, median [min-max] per variant.
- `pp25.mjs <in.frag> <out.frag>`: a GLSL preprocessor (live text only), so text tools see what FXC sees.
- `flat25.mjs`: inlined-size accounting per function.
- `st25.mjs <pp a.frag> <outDir> [names]`: the stubs above; `rv25.mjs` the rewrites.
- Program text: `out/src0/` (vs.glsl, lookrev_{a,b,c}.frag dumped from the app at 90ac004ce).
