# K1456 S30: make S29's lean first look land-ready

Levi, 2026-12-08: "We've really got to fix the initial load time."
2026-12-11: the target is 6 s cold (K1795). Bar: the picture does not
change (0 px at rest on A_4, D_1, L and the daily).

## Where S29 stopped (docs/design/K1456_s29_brief.md on branch `k1456-s29`, Handoff)

`cbc9e72d6` compiles gf's first program set with the explore flag fixed
at 0 when the scene starts without an explore feature, and the explore
set in the background. 0 px everywhere, tests green, drag not worse,
about 1 s faster cold (faster in 18 of 20 interleaved pairs, median
paired difference -0.95 s). Two things kept it from landing:

1. Turning the thread reveal on from the panel before the explore set is
   ready: the camera's explore fit and the markers move at once while the
   threads stay in the lean look at the old place, for 15-37 s.
2. The explore set's first program linked 22.8 s after its compile call,
   though it was issued right after the first set.

S29 proposed showing today's renderer during the wait. **Not allowed**:
the old renderer is never shown (Levi) and is being deleted (K1745).

## This stage

Start from `k1456-s29` (branch `k1456-s30` off it, in S29's worktree
`.claude/worktrees/k1456-s29`; its kit is `.claude/probes/K1456/s29/`).

1. **Hold the whole turn-on.** While the explore set is not ready, a
   lean scene that is asked for explore stays exactly as it is: no
   explore camera fit, no marker move, no explore pieces, nothing
   detached. When the set is ready, everything switches in the same
   frame. Find the one place where the app learns "explore is on"
   (`gfExploring`, `explorePieces`' writers, the camera fit) and gate
   there, so no part can run ahead. During the hold show the app's
   existing loading cue (the loader trefoil, `ui/loader.ts`) or nothing
   if that is not a small change; do not design a new one. The panel's
   control keeps the state the player chose.
2. **The 22.8 s link.** Save the whole `compileLog.pass` in
   `exwin29.mjs`, then find from the records what the explore set waits
   for (queued behind the first set's link in the worker? compiled one
   program at a time? started late?). Observed, not inferred. Fix it if
   the fix is small and exact: the goal is the explore set ready as soon
   as three compiles after the first set allow, without slowing the first
   full look (check with the cold kit).
3. Re-measure: the explore-on window cold and warm (n >= 3 each) with
   what is on screen during it (a capture mid-wait: threads, markers and
   camera agree), A_4t's 0 px after the switch, the four links' 0 px, the
   cold load against master interleaved n >= 5 on A_4 and the daily in
   `PRE=6000` mode (count the paired differences too: ranges that overlap
   with the change faster in at least 8 of 10 pairs is accepted as a
   saving), the A_4 drag frame, `npm test`.

Land-ready: step 1 holds on a capture, 0 px as above, the cold saving as
above, drag not worse, tests green.

Test links: A_4 `?4.FGH1HtvQeDjm6e4BII`, D_1 `?1&tlk=border`, L
`?3.FCBQ1H6L4-6NPbeg8HHN09w`, daily `?daily=1`.

## Rules

- PowerShell only. Commit WIP at every milestone; never push; never edit
  LEDGER.md. Probe tools tracked with `git add -f`, outputs untracked.
- Perf lock through `scripts/perf_lock.ps1`, holds under 25 min.
- Never terminate the gf compile worker mid-link. Never use Chrome's
  `--virtual-time-budget`. No physics golden changes. Never show the old
  renderer. No look change at rest.
- Stop when land-ready or at 2 h wall clock (`Get-Date` now and at each
  milestone). Then commit, append a `## Handoff` here and report: what is
  on screen during the hold, the window's seconds, the 22.8 s cause from
  the records, the cold table, what is land-ready, a `Ledger items` list
  and the handle fields.
