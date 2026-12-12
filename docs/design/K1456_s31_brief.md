# K1456 S31: the explore hold keeps the maze on screen, and gets short

Levi, 2026-12-08: "We've really got to fix the initial load time."

## Where S30 stopped (`docs/design/K1456_s30_brief.md` on branch `k1456-s30`, Handoff)

S29 + S30 (branch `k1456-s30`, tip 1f33b732e, the change at 950e78d9a):
a scene that starts without explore compiles a lean first program set
(about 1 s sooner cold, 9 of 10 pairs, 0 px), and a turn-on of the
thread reveal is held until the explore set is ready. Not landed, for
two reasons the coordinator saw in `out/win2/s_d0_r1_mid.png`:

1. During the hold the maze is gone: the full loader trefoil covers the
   screen. S30's brief asked for the scene to stay exactly as it is.
2. The hold lasts 23-30 s after the click (master: 0.43 s), warm too.

## This stage

Branch `k1456-s31` off `k1456-s30`, in the same worktree
(`.claude/worktrees/k1456-s29`; kits `.claude/probes/K1456/s29/`, `s30/`).

1. **The maze stays.** During the hold the lean picture stays on screen,
   interactive as before the click (drag, moves), with no full-screen
   loader. If a cue is cheap, reuse an existing small one (for example a
   busy state on the panel's control); no new design. The switch is still
   one frame.
2. **Shorten the window.** The explore set should be the next thing the
   compiler works on once the first lean picture is up, ahead of every
   lean tier that is not needed for that first picture (the corner tiers
   and the rest can follow), whether or not explore has been asked for.
   Goal: a click any time later than about 10 s after the first picture
   switches at once, cold and warm; say what the records show the floor
   is. It must not slow the first full look (cold kit, interleaved n >= 5
   on A_4 and the daily, `PRE=6000`; faster than master in at least 8 of
   10 pairs still holds), and the later tiers must still arrive: say when,
   against S30.
3. Re-measure: the window for clicks at 2 s, 10 s and 30 s after the
   first picture, cold and warm (n >= 3), with a mid-hold capture showing
   the maze; 0 px on A_4, A_4t, D_1, L, the daily; A_4 drag frame;
   `npm test`. Re-run the A_4x master-against-master control (S30 read
   2648 px once) and say what it is.

Land-ready: the mid-hold capture shows the maze in place, the window
numbers above, 0 px, the cold saving, drag not worse, tests green.

Test links: A_4 `?4.FGH1HtvQeDjm6e4BII`, D_1 `?1&tlk=border`, L
`?3.FCBQ1H6L4-6NPbeg8HHN09w`, daily `?daily=1`.

## Rules

- PowerShell only. Commit WIP at every milestone; never push; never edit
  LEDGER.md. Probe tools tracked with `git add -f`, outputs untracked.
- Perf lock through `scripts/perf_lock.ps1`, holds under 25 min.
- Never terminate the gf compile worker mid-link. Never use Chrome's
  `--virtual-time-budget`. No physics golden changes. Never show the old
  renderer. No look change at rest. Delete only Chrome profiles your own
  kit created, by their exact names.
- Stop when land-ready or at 2 h wall clock (`Get-Date` now and at each
  milestone). Then commit, append a `## Handoff` here and report: what is
  on screen during the hold, the window table, the cold table, when the
  later tiers arrive, what is land-ready, a `Ledger items` list and the
  handle fields.
