# K1626 stage 6: physics keeps a crossing a clear distance from a junction (src/physics/)

Read first: `K1626_s5_brief.md`'s `## Handoff (stage 5)` and, by Select-String ranges, the handoffs of stages
1 to 4 (what was tried, what moved the eyes); tools on branch `k1626-s5` (`.claude/probes/K1626/`).

## Levi

2026-11-25: "Physics isn't doing a good enough job of keeping these threads apart. This is a recurring problem
in other places too" (a junction arm passing over another thread straight out of the junction).
2026-11-29, on maze A_3 `?3.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1`, capture pixel (1042,1527): "the overall shape of
the thread here. It's too fat"; to "push crossings from junctions in physics": "Do both" (the generator half
is K1636, another agent, in `src/core/`).

## Known (observed, settled scene dump of A_3; picture `hook_diag.png` and tools `.claude/probes/K1604/s17/`
in the k1604-s16 worktree, untracked)

A host chain crosses itself 31 px from a 3-way junction on it (thread width 34 px); a short bridge from that
junction lies 13 to 24 px (centrelines) from both passes of the crossing along its whole length, at depth +0.4
to +0.6 against the under pass's -0.5 to -0.8. Inferred, not tested: the quasi-3D capsule collision lets them
overlap because of that depth difference (required 2D separation sqrt(margin^2 - dz^2)), and nothing holds a
crossing's sliding binding away from a junction.

## This stage

1. **Measure first**, on A_3, A_4, A_6 and Levi's link `?3.FCBQ1H6L4-6NPbeg8HHN09w`, settled, in Node: for every
   junction, the arc distance along each arm to the nearest crossing; and every pair of passes within one
   thread width (centrelines) that neither cross there nor meet at a junction there, within 3 widths of a
   junction. Say what in the step lets A_3's spot rest that way (the depth exemption, the collision skip near
   junctions, the crossing's ordering clamp): switch each off on the frozen state and re-settle, numbers.
2. **Fix in `src/physics/`**: a crossing rests at least a clear distance (start from 1.5 thread widths along
   the arm; the census picks the value) from a junction, and passes near a junction that do not cross there
   stay a thread width apart. You own the technique. Bounds: MIN_PASS_SEPARATION / DEPTH_WINDOW / the 2.0
   corridor pitch are a measured triangle (read the constants' comments and `.claude/rules/physics*.md` before
   touching any); no perceptible deadband; the knot must still sleep; stage 5's eye tips keep their width
   (`s5_tiptab.py`: no tip narrower by more than 0.11, no eye narrower by more than 0.15 beyond stage 5's
   three); knot mode byte-identical; where the lattice leaves no room (K1636's short bridges) do not force
   it: report those places instead.
3. **Done:** the step 1 census, master | stage 6: crossings under the clear distance from a junction and
   crowded pass pairs both down by at least half on each maze, none worse by more than 0.1 width; sharp turns
   (stage 5's census) not up; sleep times within 0.5 sim s; step cost within 3% on a frozen state (perf lock);
   `npm test` (sleep, quiescence, joint_crossing) and `npm run build` green, moved pins re-frozen and named;
   one page, viewed by you, `master | stage 6` under `rp=gf&gfh=1`, medium x3: A_3's spot, Levi's phone spot
   (stage 1's brief says where), and the four places that moved most, plus any place that got worse.

## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the law in three, the census and cost
tables, pins moved, page paths with a one-line reading each, what is left. Then a `Ledger items` list and the
handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1626-s6`,
branch `k1626-s6`, from `origin/master`; bring the tools with `git checkout k1626-s5 -- .claude/probes/K1626`
(check `git merge-base --is-ancestor d39e363fe k1626-s5` exits 1 first; if 0, copy the files by hand instead).
`node_modules` as a directory junction to the main checkout's (never `npm install`). Write only inside your
worktree. Only `src/physics/`, `test/` and `.claude/probes/K1626/` (another agent is changing `src/core/`:
hands off). Read code through the shell in line ranges; the Read tool only just before an Edit, and for
images. Captures and timings: real-time Chrome only (never `--virtual-time-budget`), under the perf lock
(`scripts/perf_lock.ps1`; a Muse run is timing too, so expect to wait inside the call; never delete another
owner's lock), ports 5750 to 5754; refuse a busy port and check the listener's command line names your build
(stage 5's lesson); throwaway Chrome profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your
servers and Chromes before you stop. Commit WIP at every milestone, the first within 30 minutes, and after any
compaction (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never edit
LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only. Keep context small.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. Order of value: the measurement and cause, the law, the census, the page, the cost. On
stopping: commit WIP, append `## Handoff (stage 6)` here, commit, and report as under Done report.
