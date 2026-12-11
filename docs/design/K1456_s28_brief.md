# K1456 S28: pass B's compile seconds, and why a program compiles slower inside the load

Levi, 2026-12-08: "We've really got to fix the initial load time."
Target: full look 12 s cold on the desktop; it is 14.9 s (S27,
docs/design/K1456_s27_brief.md, Handoff). Bar: the picture does not
change (0 px at rest on A_4, D_1, L and the daily).

## What is known (observed)

- Inside a cold load A and B finish together at 13.1-13.7 s, C at about
  10 s; the full look follows the last link by 0.4 s. Cutting one of A
  and B alone gains at most the gap to the other (0.7-1.5 s).
- Compiled ALONE, cold (S25, S26): A 9.47 s, B about 8.9-9.5 s, C
  6.86 s. So each program takes about 1.4x as long inside the load as
  alone, and 1.6-1.7x more again with the quick tier on (S27).
- Pass A (S25): rearranging loops gives nothing, only removing code;
  S26's uniform block gave A 1.0 s and C 2.4 s and B nothing.
- Pass B (S17/S19, offline): `lkGap` is about 5.7 s of B.

## This stage

1. The 1.4x. Find where the extra seconds go when three programs
   compile together: is the GPU process compiling them on separate
   threads at one core each, or sharing fewer (count busy threads in the
   GPU process during the compile window; ETW or per-thread CPU time
   through `Get-Process`/`Get-CimInstance`, or Chrome tracing's gpu
   categories); is the main thread or the worker blocking a link call;
   does it scale with the number of programs (time 1, 2 and 3 of the
   same program started together with S25's harness)? Report the
   mechanism as observed, then try what it suggests (for example
   compile order or stagger, fewer programs at once, a different
   compile entry point) and time the whole cold load with S27's kit.
2. Pass B's attribution, as S25 did for A (stub one part at a time with
   S25's harness: `lkGap` and its inner loops, the paint library, each
   helper inlined at several sites). A table of seconds per part.
3. For B's costliest part, variants that REMOVE code while drawing the
   same picture (not loop rearrangements: S25 showed those give
   nothing). If none exists, say what the part's code is for, so the
   coordinator can put a look question to Levi with a picture.

Land-ready for any src change: its whole-cold-load range clears
master's (S27's kit, n >= 5, interleaved, perf lock), 0 px at rest
against master on A_4, D_1, L and the daily, 0 px mid-drag on A_4 (S26's
kit), drag frame time not worse, `npm test` green.

Test links: A_4 `?4.FGH1HtvQeDjm6e4BII`, D_1 `?1&tlk=border`, L
`?3.FCBQ1H6L4-6NPbeg8HHN09w`, daily `?daily=1`.

## Rules

- Branch `k1456-s28` in its own worktree off origin/master, PowerShell
  only. Commit WIP at every milestone; never push; never edit LEDGER.md.
  Tools under `.claude/probes/K1456/s28/` (`git add -f`, outputs
  untracked); reuse the s25, s26 and s27 kits.
- Never terminate the gf compile worker mid-link. Never use Chrome's
  `--virtual-time-budget`. No physics golden changes. No look change and
  no removed border: a cheaper picture is Levi's call.
- Stop when land-ready with steps 1-3 done, or at 2 h wall clock
  (`Get-Date` now and at each milestone). Then commit, append a
  `## Handoff` here and report: the mechanism, the tables (observed, n
  and ranges; inferred marked so), what is land-ready, a `Ledger items`
  list and the handle fields.
