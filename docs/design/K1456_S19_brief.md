# K1456 S19: pass B is the wall (about 17 s in the browser); find what its compile is spent on and cut it

Levi's target for a cold first picture is 12 s; it is about 19 s on A_4 (desktop, Direct3D) and shows when the
slowest of the three first programs finishes. After S17 (unlanded, branch `k1456-s17`: pass A 11.0 to 9.8 s
offline at 94b765493, pass B 8.9 to 8.43 s at cf4a5e0ed) pass B is last: in-browser time is about 0.8 + 1.96 x
offline, so B at 8.43 s is about 17.3 s. S18 found B's compile is NOT driven by its texture reads (40% fewer
reads bought 0.17 s; C gained 1.9 s and A 1.2 s from the same change). S17 put about 5.7 s of B in `lkGap`.
12 s needs B at about 5.7 s offline.

Read first: `git show k1456-s17:docs/design/K1456_S17_brief.md` (both Handoffs: the variants tried, the tools,
`drive17.ps1`), `git show k1456-s18:docs/design/K1456_S18_brief.md` (Handoff), and S16's handoffs in
`docs/design/K1456_S16_brief.md` on master.

## This stage

Branch from `k1456-s17`'s part 2 (cf4a5e0ed) so the cuts stack: its pixels are unverified, so your 0 px checks
are against master and cover it too (if they fail, bisect between master, part 1 and part 2 first and report).

1. **Attribute B's offline compile time**, by ablation with the offline compiler (stub one function or loop at
   a time to a constant, keep the rest; also FXC's own flags if any report per-phase time): a table of where
   the 8.4 s goes (lkGap's parts, the inherited windows, the route cover, the corner mix, the fan arms, the
   shared text from pass A). Observed, 2 runs each, under the perf lock.
2. **Cut the largest term** by a change that keeps the pixels: candidates, not instructions: move lkGap's
   inherited-window trips to data the tables already know (a per-cell flag that skips them), bound loops by
   table-known counts so the compiler unrolls less, split B into two programs only if each is under 5.7 s and
   the extra pass costs under 3% of frame time, or compute a term once in pass A and hand it over in the
   existing target. Target B at or under 6.5 s offline; say what would get it to 5.7.
3. Say, with numbers, what the cold first picture would be if B were deferred (first picture drawn from A and
   C alone, B's look arriving when ready): is there a first-picture look without B that is the same pixels
   minus something small? Only measure and describe; do not build it (it is a look question for Levi).

K1762's corner work is in `cutJoin` (`gf_glsl.ts`, `eval.ts`), `tables.ts` and `gf_pack.ts`'s corner record on
master: rebase over it, keep out of those functions. Name every function you touch.

**Checks:** 0 px at rest on A_4, L, D_1 and the daily against master with a master-vs-master control
(`.claude/probes/K1745/a/cap_a.mjs`), plus one walked path; offline compile of the three first programs before
and after (3 runs, median and min); gf pass time at rest and mid-drag within 3% (K1762's `hold_d.ps1`, 5 runs
per build, interleaved: NOT S13's drag tool, which misbehaves since the flip, K1771); one cold A_4 pair;
`npm test` (only under the perf lock) and `npm run build` green; pins moved named; no golden re-frozen.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1456-s19 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s19 cf4a5e0ed`,
then rebase it onto origin/master (S17's commits carry over; re-freeze only the pins your stack moves), work
ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe tools in
`.claude/probes/K1456/s19/`. Ports 5980 to 5984.

**The perf lock is shared with other agents and goes stale at 30 minutes:** hold it at most 20 minutes at a
time (`scripts/perf_lock.ps1`), release between batches; wait for it inside ONE blocking command, polling every
2 to 3 s, for as long as it takes (a busy lock is a wait, never a reason to skip a check). Offline compiler runs
are CPU timings: they need the lock too.

**Keep your context small:** long output to a file, read at most 40 lines; never read a json, log, trace or
shader dump whole. Read code ONLY through the shell; the Read tool only just before an Edit, and for images.
Real-time Chrome only (never `--virtual-time-budget`); wait for `__knotGf.stats.passes > 0`; a bare URL is the
daily; `rp=` and `gfh=` no longer exist (gf is the only renderer); a fresh `--user-data-dir` per cold load
(never `$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and check the listener is your build. Kill
your servers and Chromes and delete your preview builds and profiles under `$env:TEMP` before you stop. **Never
force-remove a git worktree or recursively delete a folder that holds a `node_modules` junction.** Never
terminate the compile worker mid-link. Commit WIP at every milestone, the first within 30 minutes and then at
least every 30 minutes, on YOUR branch (`git add -f` for probe tools, never outputs). Never push, never bare
`git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when B is at or under 6.5 s offline with every check run, or after 2 h of wall clock, whichever first;
keep the last 45 minutes for the checks (a cut whose checks did not run is not a result). A compaction is not a
stop: re-read this brief and `git log`. On stopping: commit, append `## Handoff` here, commit, and report in
under 45 lines: verdict first (landable, yes or no, which commit, and whether S17's parts 1 and 2 passed inside
your checks), the attribution table, the cut, the offline and cold tables, each check, pins moved, item 3's
answer; then `Ledger items` and the handle fields.
## Handoff (S19, 2026-12-10, stopped at the 2 h cap)

**Verdict: no landable cut.** No exact rewrite took B below about 8.1 s of FXC CPU, so no file under `src/` changed in this
stage. The branch carries S17's parts 1 and 2 (still unlanded), the S19 probe tools, the gf_home_glsl pin re-freeze
(f9999da96) and gf_paint's look-form text (bce82350d), which S17 part 2 moved. On the S17 stack **pass A, not B, is the
offline and cold wall**: A 9.9 s offline against B 8.6 s, and A ready at 17.14 s cold against B at 16.36 s.

**Item 1: attribution.** Times are B's FXC ps_5_0 /O2 compile-thread CPU ms, 2 runs each under the perf lock, from
`out/` (off19, fxcbatch). Base B on the stack is 8453. Each row stubs one part to a constant. The terms do not add up:
FXC's cost grows faster than the inlined text.

| stubbed | CPU ms | saved |
|---|---|---|
| lkGap, whole | 3391 | 5062 |
| routes (lkRoute) | 6359 | 2094 |
| corner mix (lkCornerMix) | 6641 | 1812 |
| lkWinSl (in lkGap) | 6828 | 1625 |
| lkInhAt (in lkGap); depth() | 6984; 6984 | 1469 |
| ball 7203, walk 7266, lkGap's non-piece path 7375, lkInhRzT 7469, lkNearOn 7594 | | 859-1250 |
| fringe 7750, carm 7781, member 7875, piece path 7891, marker 7953, xf / pulse 8000 | | 453-703 |
| fan arms 8094, noise 8141, rim 8250, inherited trips 8359 | | 94-359 |

FXC's phases: /O2 8438, /O0 8406, skip optimization 1500. The optimizer, which /O0 does not turn off, is 82% of
B's compile. The exact rewrites gave the same results with no gain:
- one lkArc call site: 8109 and 8453;
- one lkCut call site: 8719;
- both: 8594;
- loop-bound variants: 8266-8375.

**Item 2: no cut.**
- The per-cell flag that skips the inherited-window trips is worth at most 94 ms: stubbing those trips outright
  gives 8359.
- Table-known loop bounds: 8266-8375.
- A split would meet 5.7 s on each half. The gap half (every look part outside lkGap stubbed) is 2750; the rest is
  at most 3391 (lkGap stubbed). The scan and the write alone (exact19's `none`) are 625 ms (hold 6, one run: the other run's log line was lost to a write race; gapOnly 2766 and 2828 there). So the gap half is about 2.1 s of lkGap on a 0.6 s scan. But both halves re-run
  the scan, and the extra pass's frame cost is not measured.
- Handing terms over from A would move compile time into A, which is already the slowest program on this stack.

**Item 3: B deferred.** Without B, gf draws nothing. B holds the whole look and the output; pass A only writes the
look's inputs into one RGBA32UI target. So a look without B is not "the same pixels minus something small". By time:
- On master, the first picture would wait for A (18.73 s) instead of B (18.99 s), a gain of 0.26 s.
- On the stack, B is ready before A (16.36 s against 17.14 s), so deferring B gains nothing, unless A compiles
  faster without B beside it (not measured).

**Checks** (all under the perf lock):
- **Offline compile** (hold 1; 3 runs, after a 2-minute quiet gate; CPU ms, median / min). The ex_none
  translation overlapped the first few seconds.

  | Program | master | S17 stack |
  |---|---|---|
  | C | 8516 / 8438 | 8469 / 8344 |
  | A | 11891 / 11047 | 9891 / 9859 |
  | B | 9969 / 9406 | 8562 / 8438 |

- **Cold A_4 pair** (`out/cold19-h19-done`; one pair, both capped, 0 errors; seconds).

  | | C ready | A ready | B ready | pass 1 | shown |
  |---|---|---|---|---|---|
  | master | 15.24 | 18.73 | 18.99 | 19.35 | 19.38 |
  | stack | 13.98 | 17.14 | 16.36 | 17.49 | 17.60 |

- **gf pass time** (`out/dsum19.txt`; drag10, default link, 5 runs per build, interleaved; the worker host on every
  run). Master: rest 7.15 ms, drag 13.51 ms, 53.3 fps. Stack: 7.20 ms (+0.7%), 13.69 ms (+1.3%), 53.5 fps. Both
  within 3%.
- **0 px** (cap_a: rest, the 22-move walked path, no gold; tags o = master, o2 = master, s = 6f3e1c329; plain and
  start-dot masked):
  - A_4 and the daily: 0 px in every view, both master against master and master against the stack.
  - L and D_1: not run. Hold 2 ran the four links as parallel Start-Job calls beside npm test; they printed nothing
    in 14 min and were killed. Hold 4 ran them one at a time in its own process (hold4.ps1), at about 8 min a link, and
    its 19 minutes ran out after A_4 and the daily. From 07:02 the lock was K1745 b's, so they never got a turn before
    the cap. The walked path was checked on A_4 and the daily (the `on` view).
- **npm test:** hold 2 had 1 failure: gf_paint's look-form text, which S17 part 2 moved; fixed in bce82350d.
  The re-run (hold 6, 07:19) is green: 265 files and 3347 tests passed, 9 skipped.
- **npm run build:** green (hold 2).
- **Pins moved:**
  - gf_home_glsl app 0dd21d56... becomes 278af30f..., and probe c9734839... becomes 783b21a0... (f9999da96);
  - gf_paint's expected text (bce82350d).
  - No golden was re-frozen.

**Next:** A is the cold wall on the S17 stack, so attribute A's 9.9 s the same way (off19 and exact19's stubs work on
lookrev_a). For B, the only path found to 5.7 s is the split: build it behind a flag and time the extra pass at rest
and mid-drag. Tools are in `.claude/probes/K1456/s19/`:
- off19: the offline table;
- exact19: stubs and exact rewrites;
- flat19: inlined size by function;
- loops19: the HLSL loops;
- hold19 and hold4: the checks under the lock;
- dsum19: drag pass times.
