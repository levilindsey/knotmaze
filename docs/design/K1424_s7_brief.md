# K1424 stage 7: junction 109's outline under the route band, without seed 7's notches

Levi, 2026-12-09, on junction 109 (A_4): "Try again. This is important." Read `docs/design/K1424_s6_brief.md`
first (the fault, Levi's words, the walks, the bars, the tools), then stage 6's record:
`C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1424-s4\.claude\probes\K1424\s6\notes.md` (49 lines; read
it whole) and its crops in `s6\out\crop_*.png` (look at `crop_A4_ji109.png` and `crop_s7_ji151.png`).

Where it stands (branch `k1424-s4`: c5 = 740f2b732, c6 = 61944fb41, c8 = 1c3214d7f, none landed):
- c5's cover fixes junction 109 (the over thread's outline is restored across the route band) but dents the
  gold at seed 7's junctions 151 and 153 (14 px) and moves ji16 on A_4 by 7 px.
- c6 (skip the cover where the pixel's own fan already painted gold) returns seed 7 to 0 px but drops the 109 fix.
- c8 (skip only where the cover would lower the gold) does neither.
- Stage 6's last sentence, NOT tested: what tells the two apart is which thread is on top at the pixel (at 109
  the cover paints the OVER thread, whose outline belongs there; at seed 7 it paints over the routed thread
  itself).

## This stage

1. New branch from origin/master (below); re-apply c5 and c6's change to today's `gf_look.ts` by hand or
   cherry-pick (K1456 S16 has since merged lkGap's loops and the inherit table there; expect small conflicts).
2. Test stage 6's sentence with a debug read at the 109 pixels and the seed 7 notch pixels: which thread is on
   top there, by the shader's own depth or order value. State it as observed, per pixel group.
3. Gate the cover on it (or on what the read shows really separates them). The technique is yours.
4. Bars: junction 109 on the A_4 walk shows the fix as c5 did (crop master | c5 | new at x8, same view);
   seed 7's walk 0 px against master at ji151 and ji153; ji16 on A_4: 0 px, or a crop that shows the change is
   not worse; off the route at rest 0 px on A_4, L, D_1; every OTHER junction the change moves on both walks
   listed with a master | new crop. Never remove a border; the under pass keeps its width and heading.

Other agents are editing nearby: one in gf's border code at sharp corners (K1762), one cutting pass A's compile
cost (K1456 S17: `gf_glsl.ts`, `gf_halves.ts`). Keep your change inside the route/cover code of `gf_look.ts`
and its tests; if it must go wider, say so in the report.

**Checks:** the bars; gf pass time at rest with routes on within 3% of master (stage 6's `time_ab`); offline
compile of pass B no more than 2% up (`.claude/probes/K1456/s14/`); `npm test` (only under the perf lock) and
`npm run build` green; pins moved named; no golden re-frozen.

**Done:** 109 fixed, seed 7 clean, checks hold. If two attempts fail, stop and report with the crops: this is
the fourth stage on this junction, so say plainly what a fifth would need.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1424-s7 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1424-s7 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Copy the
stage 6 tools you need from the k1424-s4 worktree into `.claude/probes/K1424/s7/`. Ports 5995 to 5999.

**The perf lock is shared with other agents and goes stale at 30 minutes:** hold it at most 20 minutes at a
time (`scripts/perf_lock.ps1`), release between batches; wait for it inside ONE blocking command for as long as
it takes (a busy lock is a wait, never a reason to skip a check). Captures for pixel diffs at rest do not need
the lock; timings and `npm test` do.

**Keep your context small:** long output to a file, read at most 40 lines; never read a json, log, trace or
shader dump whole. Read code ONLY through the shell; the Read tool only just before an Edit, and for images.
Real-time Chrome only (never `--virtual-time-budget`); wait for `__knotGf.stats.passes > 0`; refuse a busy port
and check the listener is your build. Kill your servers and Chromes and delete your preview builds and profiles
under `$env:TEMP` before you stop (never `$env:TEMP\k1482s27live-profile-20548`). **Never force-remove a git
worktree or recursively delete a folder that holds a `node_modules` junction.** Commit WIP at every milestone,
the first within 30 minutes and then at least every 30 minutes, on YOUR branch (`git add -f` for probe tools,
never outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on
sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. On stopping: commit, append `## Handoff` here, commit, and report in under 45 lines:
verdict first (landable, yes or no), what the read showed, the gate, each bar's numbers, the crop paths, other
junctions moved, checks, pins; then `Ledger items` and the handle fields.

## Handoff (2026-12-10, stage 7, 01:01-02:40)

Verdict: landable. Branch `k1424-s7` (worktree `.claude/worktrees/k1424-s7`), on 25d18a37a: 101bd6b9c re-applies
c5 (clean), 1210b09c7 gates its cover. Only `src/render/gpu_field/gf_look.ts` changes (+31 lines on the base);
origin/master has not touched that file since, so the two commits cherry-pick cleanly. No test changed.

THE READ (debug builds: where the cover fires, raw bytes replace the look; `dbg7read.py`, out/dbg7_*.txt,
out/dbgb_*.txt). Key `depth()` read 0 for both threads at every pixel, so "which thread is on top" by depth
separates nothing. What does is the band thread's gap slot at the tube's nearest point (`lkGwSlot`):
- A_4 ji109, 151 px: ji1's band on chain 39; label 65 (ji109's routed arm, uncrossed); the band's thread passes
  UNDER another pass there: chain 39's own over pass (109 px) or chain 38 (42 px).
- A_4 ji16, 7 px: ji107's band (39/72); label 4; band thread under chain 36.
- seed 7 ji151, 8 px: ji152's band on chain 63, label 70; seed 7 ji153, 6 px: ji159's band on chain 66, label
  63. Both: the band's thread is uncrossed (no over chain), on fan pixels the junction's own band had already
  painted gold; c5's cover painted them non-gold (the dent).
THE GATE: the neighbour-fan cover fires only where that slot names an over chain that is not the label (c5 also
fired where the slot named no chain).

BARS (same-state captures, BIG 2400x1600, s7 1200x800, PRELOAD warm profiles, view x/y/s bit-equal, walks equal):
- ji109 (A_4 walk): new = c5 exactly (c5 vs new 0 px on the whole frame); master vs new 152 px there.
  Crop master | c5 | new x8: `.claude/probes/K1424/s7/out/z/A4_ji109_m_c5_new_x8.png`.
- seed 7 walk: master vs new 0 px on the whole frame (ji151, ji153 included).
- ji16 (A_4 walk): 7 px, max 68 levels, at the inner corner of ji107's band shadow; no border moves; the corner
  reads the same or cleaner (master has a light step there). Crops: out/z/A4_ji16_m_new_x8.png, _x12.png, and the
  diff mask in out/z/jd_A4_m_new.png.
- Off route at rest: A_4, L, D_1 0 px in the maze (the only differing pixels are the panel's build SHA text, x>2080).
- Other junctions moved: none (A_4 walk: ji109, ji16 only; seed 7: none).

CHECKS: gf pass GPU time on A_4 (time_ab, 2 rounds): routes on m 17.505/17.504 ms vs new 17.555/17.544 (+0.3%);
at rest 17.142/17.116 vs 17.116/17.139 (level). FXC pass B (6 files in one parallel batch, out/cmp/fxc7.jsonl):
look_b m 13108/14495 ms vs new 13428/14071 (-0.4%), lookrev_b m 14726 vs new 14376; FXC slots +2.6%
(6350 -> 6518), compile time not up. `npm test` 266 files / 3352 tests green (under the lock); `npm run build`
green. Pins moved: none; no golden re-frozen.

NOTES: (1) on 25d18a37a gf without `gfh=1` fails to compile (gf_halves.ts uses `KXT`, defined only by
`retryForm`), so cap.mjs's s7 and L links take `gfh=1`; moot after K1745 (gfh on everywhere). (2) jobs.ps1 writes
out/<build>/<maze>/<mode>, so the rest captures overwrote the A_4 walk captures; the walk diffs and crops above
were taken first. Re-capture a walk under an alias (`5995|m@w|A_4|gf|8`). (3) `dbg7_apply.py` anchors on c5's old
line; point it at the new `if (gw.x >= 0.0 && ...)` line to re-run the read.