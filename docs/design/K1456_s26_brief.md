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
