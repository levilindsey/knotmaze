# K1456 S26: take code out of pass A's burial loop

Levi, 2026-12-08: "We've really got to fix the initial load time." Bar:
the picture does not change (0 px at rest on A_4, D_1, L and the daily).

## What S25 measured (docs/design/K1456_s25_brief.md, Handoff)

Pass A is the slowest full program (11.5 s alone, cold). 9.4 of its
10.2 s is `layers()`, 6.7 s the burial loop inside the face loop. The
seconds follow how much code is inlined into that loop (0.8-1.5 s per
helper that loops over pieces): `armBur`/`outlineBur` 3.2 s,
`outsideArms` 1.5 s, `outlineBur`'s cell loop 1.4 s, `foldCorner` 1.1 s,
`foldPair` 1.0 s, `pieceD` 1.9 s. Moving, merging, flattening or
de-unrolling loops gave nothing (nine exact rewrites, all inside noise or
slower). Only removing code cuts the compile.

## This stage

Remove code from pass A's text without changing a pixel, by computing on
the CPU what the shader recomputes per pixel from per-scene inputs.

1. List every value in the burial loop whose inputs are fixed per
   corner, per piece or per piece pair (not per pixel). S25 named two by
   inference, not checked: a corner tip face's `outlineBur`, and
   `foldPair`'s gap test. Check each against the code; find the others.
2. For each, in order of S25's measured seconds: compute it when the
   tables are built (`tables.ts` and friends; a new column or table, with
   its row updates wherever the physics moves the inputs: the value must
   stay right in a drag), read it in the shader, delete the code it
   replaces. Measure the compile with S25's harness
   (`.claude/probes/K1456/s25/`): perf lock via `scripts/perf_lock.ps1`,
   interleaved against master's text, n >= 4, median and range. Keep a
   step only when its range clears master's.
3. Then S18's one-member uniform block on A (1.17 s offline in S18;
   `gf_app.ts` is free now).
4. Passes B and C: apply the same steps where the same helpers appear.

A value that moves with the physics every frame costs CPU time per frame
instead of compile time once: measure the drag frame on A_4 (median of 3,
under the lock) and drop a step that makes it worse by more than 0.3 ms.

Land-ready: 0 px at rest against master on A_4, D_1, L and the daily
(pre, on, nogold), 0 px mid-drag on A_4 at a fixed pose if the kit can
hold one (else say so), drag frame time not worse, `npm test` green, and
the compile seconds interleaved against master. Report the seconds saved
per program.

Test links: A_4 `?4.FGH1HtvQeDjm6e4BII`, D_1 `?1&tlk=border`, L
`?3.FCBQ1H6L4-6NPbeg8HHN09w`, daily `?daily=1`.

## Rules

- Branch `k1456-s26` in its own worktree off origin/master, PowerShell
  only. Commit WIP at every milestone; never push; never edit LEDGER.md.
  Probe tools under `.claude/probes/K1456/s26/` (`git add -f`, outputs
  untracked).
- Never terminate the gf compile worker mid-link. Never use Chrome's
  `--virtual-time-budget`. No physics golden changes. Never remove a
  thread's border or change a look to save seconds: a cheaper first
  program is Levi's call, not this stage's.
- Stop when land-ready with steps 1-3 done, or at 2 h wall clock
  (`Get-Date` now and at each milestone). Then commit, append a
  `## Handoff` here, and report: the per-value table (what moved to the
  CPU, seconds saved with n and range, drag cost), what is land-ready, a
  `Ledger items` list and the handle fields.

## Handoff (2026-12-11, 05:45; started 04:32)

Land-ready: S18's one-member uniform block on passes C and A only
(`GF_UBO_PARTS` in `gf_ubo.ts`, `uboPart` in `gf_pass.ts`'s make). Nothing
moved to the CPU: step 1 found no per-scene value in the burial loop.
Branch `k1456-s26` (c369136f4, b14901460, 18731bfae, then this handoff),
2 commits behind origin/master (K931 s2: probes, LEDGER and its brief; no
file in common).

### Step 1: no per-scene value in pass A's burial loop (observed, code read)

Every looping helper takes the pixel's own state (gf_glsl.ts line numbers):

| Helper | Line | Per-pixel input that keeps it in the shader |
|---|---|---|
| `pieceD(j, p)` | 1299 | the pixel's point p |
| `foldCorner` | 1374 | Newton search from p |
| `foldPair` | 1401 | `plo[j]`/`phi[j]`, the pixel's piece ranges from its scan, then `foldCorner(.., p)` |
| `outsideArms` | 1473 | loops the pixel's np pieces, `pieceD(m, p)` |
| `outlineBur` | 1487 | the pixel's piece range, `pieceD` over its pieces, p's cell list |
| `armBur` | 1526 | one call site per pass, called with the per-pixel q |

S25's two named candidates: (a) a corner tip face's `outlineBur` goes
through `armBur`'s single call site, which the arc faces keep, so baking
the tip's value deletes no code; (b) `foldPair`'s gap test reads the
pixel's segment ranges, and even a baked test would leave `foldCorner`.
Passes C and B carry the same helpers (outlineBur 3, outsideArms 6,
foldCorner 2, foldPair 2, pieceD 9 sites in each), so step 4 has nothing to
move either. Removing code from this loop now means a look or design
change: Levi's call.

### Step 3 and 4: the uniform block per pass

One cold program per compile, interleaved against master's text under the
perf lock (`run26.ps1` on `dump26.ts`'s programs; wall seconds, median
[range]; observed):

| Pass | n | master (texture) | block | kept |
|---|---|---|---|---|
| C | 5 | 9.24 [8.58-9.64] | 6.86 [6.50-7.77] | yes, -2.38 s, ranges clear |
| A (`uboA2`) | 7 | 10.44 [10.39-10.68] | 9.47 [9.22-9.67] | yes, -0.97 s, ranges clear |
| A (`ubo1`, earlier) | 5 | 9.98 [9.82-12.32] | 9.34 [8.85-11.40] | faster every paired round, ranges overlap |
| B | 5 | 9.45 [8.66-11.32] | 8.87 [8.76-12.19] | no: ranges overlap, B keeps the texture |

The corner tiers and the quick tier keep the texture route (not timed here).
A whole cold load was not timed (inferred only: if C, A and B compile in
parallel, the slowest drops from A's ~10.4 s to ~9.5 s).

### Bars

- Rest, 0 px against master (observed): A_4, D_1, L and the daily, views
  pre, on and nogold, o-vs-o2 (master vs master) and o-vs-s (master vs
  18731bfae), masked and unmasked, over24 0, max 0. State hashes equal on
  every tag (A_4 a9cff973, D_1 0ea3e2ee, L f97b469f, daily 47e9c2f3),
  halves {a 2, b 2, n 101} on all. K1745 `cap_a.ps1` on warm profiles
  (`caps26.ps1`), captures in `.claude/probes/K1745/a/out/k26w-<link>/`.
- Mid-drag on A_4 at a fixed pose, 0 px (observed): `cap26.ps1` (drag26,
  freeze at a fixed sim time, the thread held) gave rest 18c9b2d9236a and
  drag 254f4857d78f on o, o2 and s, physics a9cff973 -> bc545e0c on all
  three; the s load reported `ubo {"route":"ubo","n":4096,"used":2228}`, so
  the block drew it. The rest captures do not record the route (inferred
  on from gf_app.ts:432 on Direct3D and the drag load).
- Drag frame on A_4, 3 rounds each, interleaved m s s m m s under the lock
  (observed): gf GPU ms 11.25/11.26/11.44 master vs 11.20/11.20/11.15
  (median 11.26 vs 11.20), interval 18.56 vs 18.51 ms, fps ~54 both. Not
  worse.
- `npm test` green on 18731bfae (265 files, 3341 tests; run started 04:53:31,
  after the commit).

### Kit notes

- A node started with `Start-Process -NoNewWindow` inside a PowerShell
  `Start-Job` hangs before any output (observed: a bare puppeteer launch,
  207 ms from a shell, nothing in 30 s from a job). That is why
  `hold26.ps1`'s pix and drag steps came back empty; `caps26.ps1` runs
  each stream as its own hidden pwsh. hold26's Start-Job steps stay broken.
- Cold-profile loads were unusable beside other work: four captures never
  reached a page load in 16 min, and one cold master load took 288 s with a
  lost context (K1468's kind). Warm a profile per build first.
- `caps26.ps1`'s first run lost its drag step to `$p` overwriting `$P`
  (case-blind names); fixed, and the drag shots were run by hand after.
