# K1456 S32: what would 6 s take? Measure the first set's compile, then try the split

Levi, 2026-12-11: "Can we not get more improvement? 6 would really be
better than 12..." (K1795). Bar: the picture does not change (0 px).

## Where things stand

Branch `k1456-s31` (tip b2cbd44bb, not on master; S29-S31 Handoffs in
`docs/design/K1456_s29..s31_brief.md` there): the first picture needs
the lean program set, about 12.5 s cold on A_4 (master 13.25 s). Earlier
stages observed: three FXC compiles at once cost about 1.3x each; alone
the three programs took C 6.56, A 8.92, B 8.46 s; B's `lkGap` is about
5.0 s of B. So today's floor with three parallel links is about 9 s plus
startup, and 6 s needs the programs themselves to get cheaper or to be
cut into more, smaller ones.

## This stage (measure first, then one prototype)

Branch `k1456-s32` off `k1456-s31`, worktree
`.claude/worktrees/k1456-s29` (kits `.claude/probes/K1456/s29..s31/`).

1. **Where the seconds are, on the lean set, cold.** A timeline of one
   cold A_4 load from navigation to the first full picture: page and
   worker start, scene build, each program's compile call, link start
   and end, first draw. Then per program, alone: the link time with each
   large function removed or stubbed in turn (a measurement build, not a
   look), so the table says which functions cost what (the gap search,
   the corner code, the paint library, the junction code, the loops'
   bounds). Say how link time scales with parallelism at 2, 3, 4, 6
   links at once on this machine.
2. **Pick the cheapest exact route from the table and prototype it.**
   Candidates, in the order to consider: (a) cut each first-picture
   program into more programs or passes that link in parallel, if the
   scaling in step 1 allows; (b) remove what the first picture provably
   never runs (fixed flags, as S29 did for explore) for the other
   features that are off at start; (c) restructure the costliest function
   so FXC has less to unroll (loop bounds, branches to selects), exact
   same result. No route that changes the picture, and no cheaper first
   look that is later swapped for the full one (Levi: quick stays off).
3. Measure the prototype: cold first full picture on A_4 and the daily
   against `k1456-s31` and master (interleaved, n >= 5, `PRE=6000`), 0 px
   on A_4, D_1, L, the daily, the A_4 drag frame, `npm test`.

Report the table even if no prototype reaches land-ready: the numbers
decide the next stage. State plainly whether 6 s looks reachable, and by
what.

Test links: A_4 `?4.FGH1HtvQeDjm6e4BII`, D_1 `?1&tlk=border`, L
`?3.FCBQ1H6L4-6NPbeg8HHN09w`, daily `?daily=1`.

## Rules

- PowerShell only. Commit WIP at every milestone; never push; never edit
  LEDGER.md. Probe tools tracked with `git add -f`, outputs untracked.
- Perf lock through `scripts/perf_lock.ps1`, holds under 25 min.
- Never terminate the gf compile worker mid-link. Never use Chrome's
  `--virtual-time-budget`. No physics golden changes. Never show the old
  renderer. No look change. Delete only Chrome profiles your own kit
  created, by their exact names.
- Stop when the prototype is land-ready or at 2 h wall clock (`Get-Date`
  now and at each milestone). Then commit, append a `## Handoff` here and
  report: the timeline, the per-function table, the parallel scaling, the
  prototype's cold table, whether 6 s is reachable and how, a `Ledger
  items` list and the handle fields.
