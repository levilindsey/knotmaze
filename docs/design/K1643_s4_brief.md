# K1643 stage 4: the snapshot channel as rp=gf's path

Performance, with exact bars. No look changes.

## Known (`docs/design/K1643_perf_plan.md`, lever 2 and "The first three stages"; K1390 in LEDGER.md)

- With the opt-in channel (`__knotGfOpts.chan`, K1369 s4) A's drag goes from 14-15 to 25-26 installs a second
  at an unchanged physics rate (batch 3); the phone records point the same way.
- K1390: the channel builds every crossing, while main's path skips crossings the reveal has not shown
  (GATE_LEAD), so tables may differ during a reveal; the exactness check ran only at `am=instant`.
- Tonight's master also holds K1648 (b1d989e88: lean stays on during a pluck, full solve only on plucked
  chains) and a Muse run is changing `GfGapTable.values` in `gf_look.ts` (CPU gap code, exact): stay out of
  `gf_look.ts`.

## This stage

1. Close K1390: gate the channel's diagData by the reveal as main's gap solve does (GATE_LEAD); then K1369
   s4's exactness check (tables digest, channel against posted, frozen state) during an intro (am default on
   the daily's design) as well as at `am=instant`: 0 diffs.
2. Make the channel rp=gf's default whenever it can be open; keep the posted path for a live pluck,
   splineBend and flow > 0; `__knotGfOpts.chan = false` is the off switch.
3. **Done:** step 1's 0 diffs; 0 px against master at frozen states on A_4 and L (`cap16.ps1`, floor first);
   installs a second in the drag on A, D and L, A B A B against master, substeps a second not down, main
   busy % in the drag (k1643.mjs under the lock); say which path each of A, D, L runs at rest and in a drag
   (the daily's design keeps the posted path while its flow is on); `npm test`, `npm run build` green. No
   phone work.
## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the numbers, tests,
what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1643-s4`,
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

Stopped at the 2 h cap (claude agent, 2026-11-30 04:39-06:39), branch `k1643-s4`
(`.claude/worktrees/k1643-s4`), rebased on 751bbe613. Evidence and tools: `.claude/probes/K1643s4/` (`notes.md`
holds everything established, with the outputs' file names).

The change (`src/render/gpu_field/gf_app.ts` only):
- `chanWanted`: the channel is wanted by default (`opts().chan !== false`), and not while `r.fxLive` (the
  reveal and its FX tail), a live pluck, flow > 0 or splineBend. Closing K1390 by construction: the channel
  is never open while main's gap gate (GATE_LEAD) can hide a crossing, so the gate needs no copy in the worker
  (a deviation from "gate the channel's diagData": nothing to gate).
- `chanFrame`: `chan === false` closes an open channel ("off"); the close reason names the reveal.
- The channel install writes its samples' arc tables (`paintScene.writeGeom` + `kChain` per chain,
  `flushGeom`). Found here: main skips `renderer.update()` while the channel is open, and update() is what
  writes KGEOM and kcv, so the look's positions, gold paint and gap windows (lkSnap, ptSnap, gwSnap at install)
  sat at main's last update: same page, same frozen state, channel vs main path 300154 px on L and 24900 on A_4
  with every table equal (master's opt-in channel has the same defect). After: 0 px on both.

Established: chan_exact (tables digest, channel against posted, frozen state) 0 diffs at am=instant (rest, mid-drag,
drag as left at the freeze) and in an intro (mid-reveal and FX tail on the posted path; after fxLive the channel
opened and was exact in the run before the arc-table fix, and the run after it stayed posted for 8 s, the probe's
wait: exact either way). cap_s4 (cap16's recipe on the worker host) same-page channel vs main 0 px on L and A_4;
cap16 in-thread (phw=0) 0 px against master on A_4 and L. npm test (256 files, 3261 tests) and npm run build green.

Open:
- The overlays' under windows (`r.underWindows`, read by drawYarn, drawTunnels, setMoveProgress, fire, teleport,
  explore keep-out) are written only by update(), so with the channel open they lag a drag (uw_stale.mjs, A_4:
  56/56 chains, max 0.57 ctrl). Pixels with yarn in a drag not measured. Same class as the arc tables: the fix is
  to refresh them at channel install too, or to keep the posted path while those overlays draw.
- Cross-build A/B on the worker host cannot pin a hash (K550): ws8 reloaded 350 s without reaching master's.
- Timings (k1643.mjs under the perf lock, warm profile, `out/t/`, `out/t_table.txt`), maze L, master 751bbe613
  (5851) against the branch ec973a62e (5850), A B A B, the 15 s scripted drag. The branch's drag ran on the
  channel (302 channel builds, closed by the release pluck); master's on the posted path. Installs a second
  15.7, 15.0 -> 20.2, 20.0 (+30%); substeps a second 114, 114 -> 110, 111 (-3%: the bar "not down" fails,
  narrowly); main busy % 53.4, 54.9 -> 65.9, 65.7; install latency p50 32.0, 31.9 -> 42.3, 41.8 ms. Main's
  per-install cost rose, mostly gwSnap at install: 13.3 -> 20.6 ms an install (gwMs sums 3135/235 -> 6204/301),
  mainMs 15.2 -> 24.3 ms. Not attributed: whether the arc-table refresh or the channel's install itself
  costs it (a pre-fix build, caec55092, was not timed). L at rest: identical (asleep, no builds).
  Maze A (`4.FGH1HtvQeDjm6e4BII&xp=off&am=instant`), same batch form, drag on the channel (about 420 channel
  builds): installs a second 14.9, 14.9 -> 25.6, 26.1 (+73%); substeps 59.3, 58.5 -> 57.8, 57.9 (-1.7%); main
  busy 58.0, 57.7 -> 82.9, 81.9; latency p50 30.4, 30.6 -> 40.8, 39.2 ms; gw p50 19.3 -> 24.1, 23.5 ms. A's
  "rest" is still the load settle (awake, main 98-100% both). Maze D (`196lh5l`, the daily's design, flow on):
  the posted path at rest and in the drag on both builds (0 channel opens), identical numbers (installs 18.5 a
  second, substeps 106, main busy 56.3 / 55.8).
- Verdict at the cap: not ready to land. The look is exact now, but the channel as the default makes main
  busier in a drag (+11.6 points on L, +24.5 on A), raises install latency 10 ms, and slows the physics a
  little (-3% and -1.7% substeps). Next stage: find why main's install costs more on the channel (gwSnap +5 to
  +7 ms an install; inhRows were not recorded: check whether the channel's tables carry the inherited rows
  or main bakes them, `stats.inhRows`), time a pre-fix build to split the arc-table refresh's cost, and pace
  installs to what main can afford (the channel now installs every build main acks).
