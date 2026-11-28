# K1604 stage 13: the port's tier program stalls on its first draw (rp=gf)

Read first: `K1604_s12_brief.md` with its `## Handoff (stage 12)` on branch `k1604-s12` (c16023259; your base:
the port, the bake split, the tier edits, tools in `.claude/probes/K1604/s12/`: `draw12.mjs`, `diag12.mjs`,
`trace12.mjs`, `ctime.mjs`, `run12*.ps1`, `cmp12.py`, `load12.mjs`).

## Known (stage 12, observed)

- Link times are within master +20%. The bake split works in node (0 differing values; main's part ~1 ms).
- **The blocker:** on warm profiles the port's tier program takes 31,465 ms on its FIRST DRAW (master 0.4 ms;
  the full program 111 ms against 109). The GPU process spins, frames stop (17 frames, 5 gf draws in 420 s),
  and only 2 of 12 programs ever link. No error, no context loss.
- Not known: which edit causes it. Candidates: stage 12's tier discard/route edit, the merged far loop,
  stage 11's inherited text in the tier, a uniform or sampler the tier declares but the driver recompiles for
  at draw (state-dependent recompile: a sampler type/unit clash, an unbound texture, a changed vertex layout).
  One variant (`36a081570`, off the branch) did not link in 360 s: inconclusive.

## This stage (the look is fixed: do not change what the port draws)

1. **Find the cause by first-draw timing**, not link timing. Bisect with `draw12.mjs` on warmed profiles:
   master's tier; s11's tier (a93d4d8d2); s12's tier; s12 without the tier discard; s12 without the merged far
   loop; the tier with the inherited uniforms/samplers declared but unused. State what is observed for each
   in one table (link s, first draw ms). Check the draw-time state too: texture units and sampler types bound
   when the tier first draws against the full program's.
2. **Fix it** so the tier's first draw is under 100 ms and a warm load reaches master's program count
   (9 of 12 by about 3 s) and keeps drawing. If no tier variant with any inherited text draws fast, keep the
   tier text identical to master's and send every pixel of a flagged arc's cell to the full program by a
   means that needs no new tier text; say what that costs.
3. Then stage 12's unfinished measurements, in this order: pixel identity against stage 11's port captures
   (0 px over 6 levels on A_3, A_4, A_6; 0 px against master off the flagged arcs); `gwMs` p50 and builds per
   30 s on A_4 against master (within 10%); frame time and interval, master and port alternated; tier link
   times with all edits.
4. Fix `load12.mjs`'s stop condition (stop at 12 linked, or at a stated timeout, never at requested = linked).
5. `npm test` and `npm run build` green.

## Done

Verdict first: ready to land, yes or no. The bisect table, the cause in one sentence (observed), the tables
master | s11 | s12 | now, the identity numbers, tests and build, what is left.

## How to work

`Get-Date` first. PowerShell. New worktree `...\worktrees\k1604-s13`, branch `k1604-s13`, from
`origin/master`; bring the work with `git checkout k1604-s12 -- src test .claude/probes/K1604` (check
`git diff origin/master --stat` shows only the port's files; never merge or rebase that branch); copy the
untracked outputs and warmed profiles you need from the k1604-s12 worktree. `node_modules` as a directory
junction to the main checkout's (never `npm install`). Write only inside your worktree (stage 12 slipped a
probe into the main checkout: check your paths). Read code through the shell in line ranges; the Read tool
only just before an Edit. Real-time Chrome only; every timing under the perf lock (`scripts/perf_lock.ps1`;
read a lock before touching it, never delete another owner's), one at a time, ports 5705 to 5709; refuse a
busy port and check the listener is your build; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); kill your servers, Chromes and probe processes before you stop.
Commit WIP at every milestone, the first within 30 minutes, and after any compaction (`git add -f` for probe
tools, never their outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the
phone. Helpers on sonnet, mechanical work only. Keep context small: short tables, no dumps.

## Stop rule

Stop when every Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read
this brief and `git log`. Order of value: the cause, the fix, pixel identity, the timings. On stopping:
commit WIP, append `## Handoff (stage 13)` here, commit, and report as under Done, plus a `Ledger items`
list and the handle fields.

## Handoff (stage 13)

Stopped 13:50 (cap 14:08). Branch `k1604-s13`, worktree `.claude/worktrees/k1604-s13`, from origin/master 7798faec5;
s12's port brought by `git checkout k1604-s12 -- src test .claude/probes/K1604`. The fix is 798f9cb92, the tests that
pin its text 73b5500e6. Tools in `.claude/probes/K1604/s13/` (header of each says its use): `cdraw13.mjs` (cold link
plus first draw of one program on a fresh profile, the app's draw state), `bis13.ps1` (runs it on source sets),
`run13b.ps1` (gwMs/builds and frame time, alternated), `fxc13.ps1` (offline D3DCompile of a dumped HLSL),
`trace13.mjs` + `tr13.mjs` (GPU-process trace reader), `srv13.ps1`, `draw13.mjs`, `run13d.ps1`. Outputs in
`s13/out/` (untracked).

**Verdict: not ready to land as is.** The stall is fixed, pixels are identical, gwMs and builds are within 10%, tests
and build are green, tier links are at master's. One bar fails: frame interval p50 on A_4 is +15% over master (bar
10%); frame time p50 +6%. Land if the coordinator or Levi accepts that, or attribute it first (next stage).

### Bisect (observed; cold isolated link on a fresh profile, then first draw, `cdraw13.mjs`)

| program | link s | first draw ms |
|---|---|---|
| master tier idx2 / idx1 | 69.4 / 13.8 | 2.4 / 3.1 |
| master tier idx11 / idx10 | 67.9, 73.0 / 14.4, 13.7 | 2.8, 2.4 / 3.5, 2.3 |
| s11 tier idx2 | 100.8 | 1,696.8 |
| s12 tier idx2 (all edits) | 28.9 | 28,912, GL error 1282 |
| s12 tier idx11 (all edits) | 29.0 | 28,657, GL error 1282 |
| s12 tier idx1 / idx10 | 14.5 / 14.8 | 3.2 / 3.4 |
| s12 without the tier discard (v_notier) | 62.6 | 1,228.4 |
| s12 without the merged label loop (v_noloop) | 73.1 | 3.3 |
| fix (= inherited text in the tier, discard moved), idx2 / idx1 | 63.3 / 14.3 | 2.8 / 3.0 |
| fix idx11 / idx10 alone | 60.9 / 14.6 | 2.5 / 3.2 |
| fix 0, 9, 10, 11 in one browser, run 1 / run 2 | 10: 14.7 / 14.4; 11: 62.3 / 60.7 | 10: 512.5 / 2.4; 11: 1,226.9 / 2.6 |

Second draws 0.3-1.0 ms everywhere. Draw-time state: every sampler is a float 2D on its own unit in the full and tier
programs alike ("fffffffff"), and the draw-time GL state hashes the same for the full and tier programs on s12, the
fix and master: the state is not the cause (observed).

**Cause (observed):** ANGLE's D3D11 HLSL translation drops the `return` after `discard` in lkGap's TIER branch
(`if (iF) { discard; return vec2(0.0); }` becomes `if (_tiF) { discard; }`), D3DCompile rejects that pixel shader
(X3507 "f_lkGap_int: Not all control paths return a value", ~8.3 s per attempt offline), the link still reports OK, and
at the first draw ANGLE's draw-call recompile fails three times on CrGpuMain (14.5, 12.7, 9.8 s), the draw returns
GL_INVALID_OPERATION, and in the app the GPU process exits (code 34). Hand-edited HLSL with the return kept (or no
discard, or a nested if) compiles offline. **Fix (798f9cb92):** the tier sets `lkDk` in lkGap and returns; the two
callers in main run `LKDK` (`if (lkDk) discard;`) right after lkGap; non-TIER programs define LKDK empty. No pixel moves.

### Tables (A_4; master | s11 port | s12 | now)

| measure | master | s11 | s12 | now |
|---|---|---|---|---|
| gwMs p50 ms | 19.6 / 19.7 | 54.2-65.7 | no gf frames | 20.6 / 20.7 (+5%) |
| builds per 30 s | 865 / 866 | 427 / 431 | no gf frames | 846 / 840 (-2.5%) |
| frame p50 ms | 21.0 / 20.5 | 23.1 / 23.0 | no gf frames | 22.0 / 22.3 (+6%) |
| interval p50 ms | 54.1 / 51.6 | 120.8 / 89.6 | no gf frames | 62.8 / 58.7 (+15%) |
| GPU label gf:8/6:pk ms | 0.17 | | | 1.06 |
| warm load: programs linked | 9 by 2.80 s | | 2 of 12 | 9 by 2.59 s, tier first draw 0.1 ms, 400+ draws |
| cold in-app load (600 s) | not run here | | | 9 of 12 (idx0 177.7 s, idx2 372.6 s), gf switched at 178 s, no fallback |

master and now alternated, two runs each (`gw13_*`, `perf13_*`). The s11 column is s11's handoff numbers (its own run:
master 19.0-19.1 ms, 908 / 903 builds, frame 21.1 / 20.5, interval 61.4 / 52.7).

Cold isolated link s (tiers with all edits, and the full programs):

| program | master | s11 | s12 | now |
|---|---|---|---|---|
| idx1 tier | 12.8 / 13.8 | 20.1 | 13.9 / 14.5 | 14.3 |
| idx2 tier | 68.7 / 69.4 | 249 / 100.8 | 28.9 (PS failed) | 63.3 |
| idx10 tier | 13.7 / 14.4 / 13.7 | 20.3 | 14.5 / 14.8 | 14.7 / 14.6 / 14.4 |
| idx11 tier | 68.0 / 67.9 / 73.0 | 109.5 | 29.0 (PS failed) | 62.3 / 60.9 / 60.7 |
| idx0 full | 52.5 / 62.1 / 50.2 | 80.9 | 72.3 / 63.1 / 67.9 | 57.9 / 63.7 |
| idx9 full | 58.3 / 64.1 / 51.0 | 80.3 | 63.2 / 72.1 | 59.9 / 59.3 |

### Pixel identity (observed)

Against s11's port captures: 0 px over 6 levels on A_3, A_4 and A_6, fill (gf.png) and border (gf_b2.png), 6 images,
frozen-state hashes equal to the pins. Against master: A_3 2,123, A_4 3,322, A_6 3,323 px differ in all, every one
inside the set where s11's port differs from master (the flagged arcs): 0 px against master outside it.

### Tests and build

`npm test`: 254 files passed, 2 skipped; 3,242 tests passed, 8 skipped. `npm run build`: OK. (The first run failed 2
tests that pinned s12's discard text, gf_look.test.ts and gf_inherit.test.ts; 73b5500e6 pins the fix's text and adds
guards against a discard inside lkGap.)

### What is left

1. Interval p50 +15% over master (bar 10%), frame p50 +6%, and the gf:8/6:pk label 0.17 -> 1.06 ms (observed; not
   attributed: inferred that the port's per-pixel inherited-window code costs there, untested).
2. Slow first draws without an error: s11 idx2 1,697 ms, v_notier 1,228 ms, and the fix's idx10 / idx11 512 / 1,227 ms
   in ONE of two one-browser sequences (the repeat and the isolated runs: 2.4-3.2 ms; master in the same sequence
   2.3 / 2.4). Not explained; inferred (untested) an ANGLE draw-time pixel-shader recompile that sometimes runs long.
   The bar (under 100 ms) held in the warm app load (0.1 ms) and in 5 of 6 cold fix runs.
3. Why the noloop variant escapes X3507: untested (inferred: the translator emits that branch differently).
4. Lore: `render-gpu-field.md`'s ANGLE line says "write `discard; return;`"; in a non-void function that return is
   dropped and the shader fails at the first draw. Set a flag and discard in main.
5. `load12.mjs`'s stop condition is fixed (250c6e631): it stops when every source replied or at SEC.
