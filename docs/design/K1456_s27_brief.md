# K1456 S27: the whole cold load, timed on a quiet machine

Levi, 2026-12-08: "We've really got to fix the initial load time."
Target: full look 12 s cold on the desktop. No other agent runs during
this stage, so its numbers are the clean ones.

S26 (docs/design/K1456_s26_brief.md, Handoff) landed a uniform block for
passes C and A: per-program cold compiles C 9.24 to 6.86 s, A 10.44 to
9.47 s. The whole cold load was not timed. S24
(docs/design/K1456_s24_brief.md, Handoff; branch k1456-s24 at 7d4f57a04,
unlanded) measured its sequencing switches under load, within noise.

## This stage (measure; change src only in step 3)

1. Whole cold load, fresh profile each run, under the perf lock
   (`scripts/perf_lock.ps1`), interleaved, n >= 5, median and range:
   master now against the commit before S26 (`scripts/preview.ps1 -Ref`),
   on A_4, the daily and L. Report time to the full look and to the first
   picture, and each of full0/full1/full2's compile seconds inside the
   load (S24's stamps).
2. With the three programs compiling together, say which program bounds
   the load now and by how much the next one trails it (observed).
3. Rerun S24's switches that were within noise under load (the 20 fps
   cap during the intro, sending the worker its sources earlier, the warm
   1 s wait: K1783) on this quiet machine, same protocol. Land-ready for
   a switch: its range clears master's, 0 px at rest on A_4, D_1, L and
   the daily, `npm test` green. Cherry-pick from k1456-s24 only what
   clears.
4. `gfx=quick` (off by default): time to the quick picture and to the
   full look with it on, against off, same protocol (K1784).

Test links: A_4 `?4.FGH1HtvQeDjm6e4BII`, D_1 `?1&tlk=border`, L
`?3.FCBQ1H6L4-6NPbeg8HHN09w`, daily `?daily=1`.

## Rules

- Branch `k1456-s27` in its own worktree off origin/master, PowerShell
  only. Commit WIP at every milestone; never push; never edit LEDGER.md.
  Tools under `.claude/probes/K1456/s27/` (`git add -f`, outputs
  untracked); reuse S24's and S26's kits.
- Never terminate the gf compile worker mid-link. Never use Chrome's
  `--virtual-time-budget`. No physics golden changes, no look changes.
- Stop when steps 1-4 are done or at 2 h wall clock (`Get-Date` now and
  at each milestone). Then commit, append a `## Handoff` here and
  report: the tables (observed, n and ranges; inferred marked so), what
  is land-ready, a `Ledger items` list and the handle fields.
