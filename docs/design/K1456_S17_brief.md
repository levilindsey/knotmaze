# K1456 S17: pass A's compile cost (and the pass C cut that moved pixels)

Levi, 2026-12-09: "Let's say 12 seconds. Idk. We really need to improve this." The cold first picture on the
desktop (Direct3D, FXC) is about 19.5 to 22 s after S16; the cost is the compile of the three first-picture
programs, which link side by side, so the wall time follows the slowest one. Read `docs/design/K1456_S16_brief.md`
with its three handoffs first (the cost table, what was cut, what was dropped, the tools), and S14's cost table
it points to.

After S16 (offline FXC, seconds): pass A about 11.0 (untouched), pass B 8.84 (was 11.44), pass C 8.31. Pass A is
now the slowest, so it sets the wall time: nothing else helps until A comes down.

## This stage

1. **Pass A**: from S14's per-function costs, cut what the compiler pays most for (the named suspects: the
   `layers` loop, the side-face and corner-loop copies): merge duplicated loops, hoist table reads, replace
   unrolled copies with one loop, as S16 did for pass B. Each cut must be 0 px. Target: A at or under 8.5 s
   offline. If A falls below B, go on with whichever is slowest.
2. **Pass C's dropped cut** (`1f450623a` on `k1456-s16`, 8.31 to 7.34 s, moves A_4 by about 1,300 px: dark blobs
   beside outlines): only if time remains after 1. Find the difference in the generated HLSL near `cjPut` (the
   S16 handoff's inference, untested) and either make the cut exact or say why it cannot be.
3. Say, with numbers, what the next largest lever is after this stage (a different split of the passes, a
   cheaper first-picture program, the uniform-buffer route), so the next stage can be briefed toward 12 s.

Other agents are editing nearby: gf's border code at sharp corners (K1762) and the route cover in `gf_look.ts`
(K1424 s7). Keep each cut a pure restructuring and name every function you touch in the report, so the merges
can be ordered. Do not touch `gf_app.ts`, `frame_loop.ts`, `gf_status.ts`, `lifecycle.ts` (the K1745 flip is
landing there).

**Checks (S16's tools, `.claude/probes/K1456/s16/`):** 0 px at rest against master on A_4, L and D_1, start dot
masked, with the master-vs-master control (`hold2.ps1`, `hold10.ps1`); gf pass mid-drag within 3% and no slower
at rest (`hold3.ps1`); cold first picture on A_4, three fresh profiles per build, interleaved (`hold9.ps1`);
offline times for A, B, C before and after; `npm test` (only under the perf lock) and `npm run build` green; pins
moved named.

**Done:** A at or under 8.5 s offline with every check passing, or the best exact cut you found with its
numbers. A stage that ends with unrun checks is not done: budget the last 45 minutes for the checks.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1456-s17 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s17 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1456/s17/`. Ports 5970 to 5974.

**The perf lock is shared with other agents and goes stale at 30 minutes:** hold it at most 20 minutes at a
time (`scripts/perf_lock.ps1`), release between batches; wait for it inside ONE blocking command for as long as
it takes (a busy lock is a wait, never a reason to skip a check). Offline compile timing needs the lock too.

**Keep your context small:** long output to a file, read at most 40 lines; never read a json, log, trace or
shader dump whole. Read code ONLY through the shell; the Read tool only just before an Edit, and for images.
Real-time Chrome only (never `--virtual-time-budget`); wait for `__knotGf.stats.passes > 0`; a fresh
`--user-data-dir` per cold load (never `$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and check the
listener is your build. Kill your servers and Chromes and delete your preview builds and profiles under
`$env:TEMP` before you stop. **Never force-remove a git worktree or recursively delete a folder that holds a
`node_modules` junction.** Never terminate the compile worker mid-link. Commit WIP at every milestone, the first
within 30 minutes and then at least every 30 minutes, on YOUR branch (`git add -f` for probe tools, never
outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet,
mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. On stopping: commit, append `## Handoff` here, commit, and report in under 45 lines:
verdict first (landable, yes or no, and which commit), the offline table before and after, each cut and the
functions it touched, each check's numbers, pins moved, the next lever with its numbers; then `Ledger items`
and the handle fields.

## Handoff (2026-12-10 02:50, stopped at the 2 h cap)

**Verdict: not landable yet.** The change (src at 67c790428, pin re-frozen in c124f34e1) is a pure restructuring
of pass A. It is 0 px on A_4 and L and green in the build, but D_1 and the drag are unrun. A missed 8.5 s: it now
compiles in 9.83 s offline (min), against 11.03 s before.

**Cuts, all in pass A only.** The B and C HLSL are byte-identical before and after.
- C1, in `gf_glsl.ts`: `foldCorner` walks both legs in one segment pass. `footNear` became `footNear2`.
- C2, in `gf_halves.ts`: `oneFace` runs pieces, arcs and tangents as one loop over `fj < np + 3*nk`, with
  `fillBur` inlined (FACES_NEW).
- M3, in `gf_halves.ts`: the home (K1482 s28) and end-arm (s34) burials now run inside `oneFace`'s m loop.
- M1, in `gf_halves.ts`: `foldD`'s two segment passes run as one `2*nr` loop (FOLDD_NEW). `loneFold()` matches
  foldD by its exact text, so foldD changed only there.
- Why it is exact: burial is a max of terms in [0, 1], and the faces keep their order.

**Offline, t5.** FXC compile-thread CPU s over 3 reps, quiet gate, under the lock (`out/t5.log`):

| Program | Median (s) | Min (s) |
|---|---|---|
| A, base | 11.59 | 11.03 |
| A, C1+C2 | 10.64 | 10.42 |
| A, all four cuts | 9.95 | 9.83 |
| B, base (unchanged) | 9.27 | 8.89 |
| C, base (unchanged) | 8.45 | 8.25 |

An earlier run, t2, had A at 12.86 base and 10.21 after C1+C2 (−21%). t4 was hit by another agent's unlocked
Chrome and is void. Take t5.

**Cold A_4.** r11, three fresh profiles per build, interleaved m s s m m s (`out/h17-cold.log`).

| Build | Shown (s) | Median (s) |
|---|---|---|
| m | 18.11, 20.10, 19.23 | 19.23 |
| s | 17.86, 19.22, 19.08 | 19.08 (−0.15 s) |

Per-program ready times:
- **A (program 12):** was last on m, at a median of 19.19 s. On s it is ready at 17.18 s (−2.0 s).
- **B (13):** now last. Median 18.79 s on m, 19.03 s on s, so it did not get faster.
- **C (11):** about 13 s.

**Pixels.**
- A_4: 0 px with the start dot masked; the master-vs-master control was 0.
- L: 0 px in pre, on and nogold; control 0.
- D_1: unrun. Beside capL, its cap12 sat 10 min without launching Chrome and was killed. Its fallback step was
  over the hold budget, and then K1762 s2 took the lock.

**Drag:** unrun.

**Suite and build at 67c790428.** npm test: 3351 passed, 1 failed. The failure is the `gf_home_glsl.test.ts`
app source pin at line 84, which the shader text moved; it is re-frozen in c124f34e1. The probe pin at line 86
did not run and is unchecked. npm run build is green.

**Item 2 (C cut 1f450623a): not run.** `cjvM` was read statement for statement against `cutJoin` and `vtx`, and
the logic is the same. The cause of the 1,300 px is inferred to be FXC codegen and is untested. To test it, run
the A/B under `--use-angle=gl`: 0 px there points at D3D codegen.

**Next lever: pass B.**
- B now sets the cold picture, at about 19.0 s in the browser.
- In-browser time over offline time, measured: B (19.0 − 0.8) / 9.27 = 1.96, A 1.65, C 1.44.
- For 12 s, every program must be ready by about 11.2 s. That needs B at about 5.7 s offline (−38%), A at 6.8 s
  (−31%) and C at 7.8 s (−8%).
- The same kind of loop merges on B (−11 to −14% here) give B about 8.0 s, so cold is about 16.5 s.
- S14's cbuffer route (−1.8 to −2.4 s per program offline; needs `gf_app.ts`) on top gives B about 6 s, so cold
  is about 12.6 s.

**Resume (worktree `.claude/worktrees/k1456-s17`):** `pwsh .claude/probes/K1456/s17/drive17.ps1 -Chg 67c790428 -Until <HH:mm>`.
The `capD1` and `test` markers in `out/h17-done/` are cleared, so the next holds run D_1, npm test (the pin at
line 86) and the drag. The preview builds and profiles were deleted, and the cleared `build` marker makes the next hold remake them.