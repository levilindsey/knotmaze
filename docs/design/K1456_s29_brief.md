# K1456 S29: compile without the explore code when the scene uses none

Levi, 2026-12-08: "We've really got to fix the initial load time."
Target: full look 12 s cold. Measured (S28,
docs/design/K1456_s28_brief.md, Handoff): 12.8 s in a browser that is
already open, 14.6 s right after a Chrome launch. Bar: the picture does
not change.

S28 observed: all four test links write uExLive 0. With the explore
flag fixed at 0 at compile time, alone and cold: B 8.46 to 6.87 s, A
8.92 to 8.40 s, C 6.56 to 6.12 s (`.claude/probes/K1456/s28/out/spB.*`,
`spAC.*`, `flags.txt`). Not yet checked: the 0 px, and what turns
explore on later in play (the thread reveal K76, the K1434 burn, any
other writer of uExLive).

## This stage

1. Find every writer of the explore flag and every scene, setting or
   play event that turns it on (shell search; list them in the report).
2. Build the first program set without the explore code when the scene
   starts with it off. Compile the with-explore set in the background
   once the first full look is up (never beside the first set: three
   compiles at once already cost 1.3x), and switch to it when it is
   ready or when explore first turns on, whichever is later. If explore
   turns on before that set is ready, the picture must stay correct:
   say exactly what the player sees in that window and for how long
   (measure it), and keep it to what master shows while its own
   programs compile, nothing worse. A scene that starts with explore on
   compiles the with-explore set first, as today.
3. The background set must not hurt play: measure the drag frame on A_4
   while it compiles, against master at rest of compile.
4. Land-ready: whole cold load with S28's kit (`cold28.mjs`, both right
   after launch and `PRE=6000`), n >= 5, interleaved against master
   under the perf lock, range clears master's on at least A_4 and the
   daily; 0 px at rest against master on A_4, D_1, L and the daily; 0 px
   mid-drag on A_4 (S26's kit); 0 px against master on one scene with
   explore on from the start and on one that turns it on in play, after
   the switch; drag frame not worse once the background set is done;
   `npm test` green, with a unit test for the choice of set.

Test links: A_4 `?4.FGH1HtvQeDjm6e4BII`, D_1 `?1&tlk=border`, L
`?3.FCBQ1H6L4-6NPbeg8HHN09w`, daily `?daily=1`.

## Rules

- Branch `k1456-s29` in its own worktree off origin/master, PowerShell
  only. Commit WIP at every milestone; never push; never edit LEDGER.md.
  Tools under `.claude/probes/K1456/s29/` (`git add -f`, outputs
  untracked); reuse the s25-s28 kits.
- Never terminate the gf compile worker mid-link. Never use Chrome's
  `--virtual-time-budget`. No physics golden changes. No look change.
- Stop when land-ready or at 2 h wall clock (`Get-Date` now and at each
  milestone). Then commit, append a `## Handoff` here and report: the
  writers list, the tables (observed, n and ranges; inferred marked so),
  the explore-on window, what is land-ready, a `Ledger items` list and
  the handle fields.
