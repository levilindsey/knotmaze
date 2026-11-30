# K1643 stage 5: the snapshot channel as rp=gf's default, the two blockers

Performance, with exact bars. No look changes. Continue on branch `k1643-s4` in its worktree
`C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1643-s4` (stage 4's handoff is in
`docs/design/K1643_s4_brief.md` there, notes and tools in `.claude/probes/K1643s4/`). Read both first.

## Known (stage 4, 387f5d046, not landed)

- The channel is exact now (arc tables written at install, ec973a62e; closed during the reveal, a pluck, flow,
  splineBend) and gives A's drag 14.9 -> 25.6-26.1 installs a second, L's 15.0-15.7 -> 20.0-20.2.
- Blocker 1, correctness: the overlays' under windows (`r.underWindows`) go stale in a drag with the channel
  open (56 of 56 chains, up to 0.57 ctrl; `uw_stale.mjs`). Gameplay's yarn and markers read them.
- Blocker 2, cost: main's gap-window build costs 5-7 ms more per install on the channel (L 13.3 -> 20.6 ms),
  main busy 54 -> 66 % on L and 58 -> 82 % on A, substeps a second down 1.7-3 %. Not separated: the arc-table
  write's share (time caec55092 against ec973a62e), and whether main rebakes inherited gap rows
  (`stats.inhRows`).

## This stage

1. Blocker 1: with the channel open, everything main's overlays read from the renderer equals the posted
   path's at the same frozen state (`uw_stale.mjs` at 0, and list what else `fabric_maze_renderer` and the
   markers read; check each). Pixels with a walked trail drawn mid-drag: 0 px channel against posted.
2. Blocker 2: find the extra install cost by measurement and remove what is avoidable, exactly (tables digest
   0 diffs).
3. **Done:** steps 1 and 2; stage 4's exactness checks still 0 diffs and 0 px; in the drag on A and L, A B A B
   against master: installs a second up at least 20 %, substeps a second within 1 % of master, main busy % not
   above master's by more than 5 points; D unchanged; `npm test`, `npm run build` green. If the cost bar is not
   reachable, report the measured split and stop: do not trade it away.
## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the numbers, tests,
what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. Existing worktree (see above),
branch `k1643-s4`, from `origin/master`; `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1643s4/`. Another agent (K1653) edits src/render/ribbon_renderer.ts and pluck_host.ts; a Muse run edits gf_look.ts: stay out of both. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; a Muse run and another agent also take it, so do exactness work first and timings in few,
short batches); ports 5850 to 5854; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1643s4/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.


## Handoff

Stage 5 agent, 06:21-07:58, branch `k1643-s4` (worktree `.claude/worktrees/k1643-s4`), notes and tools in
`.claude/probes/K1643s4/` (notes.md, Stage 5 entries at the end).

**Verdict: not ready to land.** Blocker 1 is fixed and blocker 2 is fixed on L, but on A the drag's main busy %
is 12.4 points above master's (bar: 5). The cost bar is not reachable on A without moving work off main, so per
this brief nothing was traded away.

**Cause.** Blocker 1: main skips `renderer.update()` while the channel is open, so the crossing pass the
overlays read (under windows, chainCuts, slot cuts, binding points, emergent, marker and explore windows) stayed
at the last posted update (uw_stale 56 of 56 chains stale). Blocker 2: the channel acks before main installs, so
the worker's next build (the gf worker plus 8 slice workers) runs during main's install and slows main's gap-window
build (`values()`) about 45 % by CPU contention (an ack after install gave the posted path's 10.5 ms per call,
and the posted path's rate).

**Change** (`src/render/gpu_field/gf_app.ts` only, commit 81bc1df2b). New `chanGaps()` runs update()'s steps
after sampling (`computeGapSlot` per crossing with update()'s fxLive gate, emergent and marker windows, gap ids,
explore windows, gaps upload, root tables) on the channel's installed samples at each channel install, before
`fabricFollow()`; it leaves sampling, extrude, g3, reveal tips and `updateCount` alone. `chanOpen` posts
`pool: false` unless the new `GfOpts.chanPool` is set, so channel builds run in the gf worker alone.
ribbon_renderer.ts, pluck_host.ts, gf_look.ts and gf_worker.ts are untouched.

**Numbers** (perf lock, A B A B, master 7e0e2b975 on 5851 vs the branch built on 5853, `out/t5/`):

| drag | installs/s | main busy % | substeps/s | main ms/install |
|---|---|---|---|---|
| L master | 18.0, 18.2 | 50.8, 50.8 | 118.2, 118.4 | 12.6 |
| L branch | 25.3, 26.0 (+42 %) | 55.2, 52.4 (+4.4, +1.6) | 117.9, 118.3 | 14.4, 13.6 |
| A master | 15.4, 15.2 | 59.0, 58.8 | 59.4, 59.1 | 21.2 |
| A branch | 23.5, 24.0 (+55 %) | 71.0, 71.7 (+12.4) | 60.4, 59.5 | 22.8, 22.7 |
| D master / branch | 18.3 / 18.4 | 56.1 / 56.9 | 105.8 / 104.5 | 15.2 / 15.3 |

A's measured split: master 15.3 installs x 21.2 ms (32 points) + 27 points other; branch 23.75 x 22.7 ms
(54 points) + 17 points other (no update()). `values()` is about 19.5 of the 22.7 ms. With the contention gone,
the cost is A's install itself at the higher rate.

**Exactness:** uw_stale 0 of 56 (control 56 of 56). trail_px (A_4, a walked trail, a held drag, frozen, clocks
pinned): 0 px channel against posted, but its stale control also read 0 px, so the windows check is the
discriminating one. Stage 4's checks hold: chan_exact instant on A_4 and L exact, intro exact; cap_s4 MAINSHOT
same page 0 px on L and A_4, digests differ only at `r.updateCount`. chan_exact's default link b.FMKB4DIQ never
switched in 257 s on a cold profile, master's build too (gf's compile worker still "compiling" after 100 s,
gfdiag.mjs): environment, not this change.

**Tests:** `npm test` 256 files, 3261 tests passed; `npm run build` green.

**Left:** (1) build the gap windows (`values()`) in the worker beside the channel's samples, so main's install
stops scaling with the higher rate (the only route to A's busy bar found); (2) fold `chanGaps` into
ribbon_renderer.ts as update()'s second half (it copies update()'s fxLive gate and casts private fields) once the
renderer is open to edits; (3) a pixel check that sees stale windows (trail_px does not); (4) the channel's
slice-free builds on the phone (not measured).