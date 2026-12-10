# K1771 stage 1: is drag slower on master since the flip (K1745 a)? Diagnose from the page's own records

Two stages on 2026-12-10 saw master's drag behave differently after K1745 a (3fece77c8, gf the only renderer):

- K1762 s1/s2, same tool (`.claude/probes/K1762/hold_d.ps1`), A_4: gf pass 19.18 ms at rest / 17.04 mid-drag
  on 25d18a37a (pre-flip, `rp=gf&gfh=1`), against 22.99 / 22.55 ms on a later master. Inferred, not isolated.
- K1456 S17 (`.claude/probes/K1456/s17/`, out in `out/drag17-h17p1drag` of worktree `k1456-s17`), base
  692347c52: the S10/S13 drag ran at 6.3 to 6.9 fps, main thread 99% busy in script, each warm-up lost its
  WebGL context, and gf's compile worker was still compiling during the drag (3 of 4 programs ready).
- K1745 a's own A/B had said drag was level, and K1764's phone drag (20 fps on the Pixel) was before the flip.

This may be a live regression for players, or it may be the probes (their links carried `rp=gf&gfh=1`, their
warm-up or ready checks may rely on things the flip removed). Find out which, from primary records. No guess
is an answer: keep observed and inferred apart.

## This stage

1. One table, A_4 (`?4.FGH1HtvQeDjm6e4BII`), headed hardware-GPU Chrome, warm profile, interleaved, at least 5
   runs per build, under the perf lock: builds 25d18a37a (`&rp=gf&gfh=1`), 3fece77c8, 692347c52 and today's
   origin/master (bare links). Per run: gf pass ms at rest and mid-drag (GPU timer), frames per second and the
   page's own frame split during a scripted drag through the page's hooks (main-thread script ms per frame,
   physics ms, sim/wall, builds/s), programs ready at drag start, context losses, and whether the physics
   worker is running (`phw`) or the in-thread fallback.
2. If the post-flip builds are slower or behave differently: say what, per frame, costs the time, with a CPU
   profile of 5 s of drag on both sides (top self-time functions, by file) and the stats above. Candidates to
   check, not to assume: the old renderer's lean path doing work every frame (`src/app/scene.ts` hides its
   children; is its update still building ribbons, uploads or textures each frame?), the loader or chrome gate
   polling, warm-up compiling the old renderer's remaining programs during the drag, a retry or context-loss
   loop, gf running full passes where it used to run partial ones, a second gf pass per frame.
3. If the difference is in the probes only (same numbers once the probe is fixed), say exactly which probe
   assumption broke, fix the shared tools (`hold_d.ps1` users, S13's drag tool in `.claude/probes/K1456/s13/`,
   `drag10`) in your branch, and show the four builds level.
4. If it is real and the fix is small and provable with the same table, make it in its own commit with every
   check below; if it is not small, stop at the cause with the evidence.

**Checks for a fix:** the table before and after; 0 px at rest on A_4 and L against master with a control
(`.claude/probes/K1745/a/cap_a.mjs`); a 60 s capture after a cold load with no blank frame; `npm test` (only
under the perf lock) and `npm run build` green; pins moved named.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1771-s1 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1771-s1 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1771/` (copy what you need from the other stages' tracked tools; their untracked
outputs are in their worktrees under `.claude/worktrees/`). `pwsh scripts/preview.ps1 -Port <p> -Ref <commit>`
builds any commit. Ports 5950 to 5954. Other agents are editing shader text (`gf_glsl.ts`, `gf_look.ts`,
`tables.ts`, `gf_pack.ts`) and the table upload in `gf_app.ts` / `gf_pass.ts`: a fix of yours belongs in
`src/app/` or the renderer selection; if it must touch those files, make it minimal and say so.

**The perf lock is shared with two other agents and goes stale at 30 minutes:** hold it at most 20 minutes at a
time (`scripts/perf_lock.ps1`), release between batches; wait for it inside ONE blocking command, polling every
2 to 3 s, for as long as it takes (a busy lock is a wait, never a reason to skip a check).

**Keep your context small:** long output to a file, read at most 40 lines; never read a json, log, trace or
profile whole (summarize it with a script). Read code ONLY through the shell; the Read tool only just before an
Edit, and for images. Real-time Chrome only (never `--virtual-time-budget`); wait for
`__knotGf.stats.passes > 0`; a bare URL is the daily; never use `$env:TEMP\k1482s27live-profile-20548`; refuse
a busy port and check the listener is your build. Kill your servers and Chromes and delete your preview builds
and profiles under `$env:TEMP` before you stop. **Never force-remove a git worktree or recursively delete a
folder that holds a `node_modules` junction.** Commit WIP at every milestone, the first within 30 minutes and
then at least every 30 minutes, on YOUR branch (`git add -f` for probe tools, never outputs). Never push, never
bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when the cause is named with its evidence (and fixed, if small) or after 2 h of wall clock, whichever
first; keep the last 30 minutes for the checks. A compaction is not a stop: re-read this brief and `git log`. On
stopping: commit, append `## Handoff` here, commit, and report in under 40 lines: verdict first (real regression
or probe artifact; landable commit if any), the four-build table, the cause with its evidence, the fix and its
checks, what is left; then `Ledger items` and the handle fields.
## Handoff (2026-12-10, 05:59, claude K1771 s1)

**Verdict: a probe artifact, not a regression.** Nothing to land in `src/`. The probe fix is on branch `k1771-s1`.

**Four-build table, A_4, interleaved, warm profile, headed hardware-GPU Chrome, under the perf lock.** Values are medians.
Columns are gf ms (rest/drag), fps (rest/drag), main thread during the drag (script ms per frame, busy %), physics
ms/s, sim/wall, gf builds/s, programs ready at drag start, context losses and physics host.

Default link (what players get), 5 runs per build (`out/t1`):

| build | gf rest/drag | fps r/d | scr/f, busy | phys/s | sim/wall | rb/s | ready | lost | host |
|---|---|---|---|---|---|---|---|---|---|
| a 25d18a37a +rp=gf&gfh=1 | 7.15 / 13.62 | 55.2 / 53.9 | 9.4, 55% | 966 | 0.59 | 18.0 | 3/3 | 0 | worker |
| b 3fece77c8 | 7.15 / 13.57 | 55.2 / 54.1 | 9.5, 55% | 966 | 0.58 | 18.1 | 3/3 | 0 | worker |
| c 692347c52 | 7.15 / 13.60 | 55.1 / 53.8 | 9.4, 54% | 966 | 0.59 | 18.0 | 3/3 | 0 | worker |
| d 71eaaac86 | 7.17 / 13.59 | 55.1 / 53.4 | 9.6, 56% | 966 | 0.59 | 18.0 | 3/3 | 0 | worker |

The same with `&phw=0` (what drag10 and drag11 measured), 2 runs per build (`out/p0`):

- a: gf 21.4 / 22.4, drag 6.8 fps, 146 ms of script per frame, 99% busy
- b: 20.2 / 22.3, 6.5 fps
- c: 21.0 / 22.3, 6.6 fps
- d: 20.2 / 22.4, 6.7 fps

All four builds are host in-thread and 99% busy. Rest is still settling (sim/wall 0.22), and the drag's 10 s took 38-40 s of wall time.

**Cause.** Observed first, then inferred.

- Observed: S17's 6.5 fps drag at 99% busy is `phw=0`, which drag10.ps1 and drag11.ps1 put in every query. The
  physics then runs on the main thread. On the pre-flip build a it reproduces at 6.8 fps.
  - The drag CPU profile of d with phw=0: main 99.9% busy, 82% self time in `src/physics/forces.ts`.
  - The drag profiles of a and d without phw=0 (sourcemapped builds, `prof71.mjs`) are level: main 56% busy, gf_look.ts
    56.5% vs 56.8% of self time (`dAt`, `values`, `gapWindow`), then gf_app, gf_inherit and pixi in the same order.
- Observed: the gf "+24%" does not reproduce.
  - Interleaved, a and d match on both hosts (above).
  - K1762 s2's own interleaved phw=0 round (`k1762-s2` worktree, `out/r3`) also has o = 25d18a37a at gf
    21-22 / 22.4-22.6 against m at 20.5-21.2 / 22.3.
  - Inferred: the 19.18/17.04 figure was a cross-session number taken under phw=0, where rest gf spreads 19.3-22.1 ms
    per run of the same build.
- Observed: the warm-up's "context lost" (inDoc 0, 0x0) is pixi's own `isWebGLSupported()` in `autoDetectRenderer`,
  which deliberately loses a detached test canvas at about 135 ms. `lost71.mjs` captured the stack. It happens on a
  and d alike. Pre-flip a also loses `shader_warmup.ts`'s OffscreenCanvas, by design.
- Observed: "compiles still running" is gf's compile worker staying "compiling" while the 3 programs the picture
  draws are ready (3/3).
  - Warm profile, same on a and d: 4-5 programs warmed at 1.3 s, 14 at 51 s, still running.
  - It predates the flip.

**Fix (probe tools, branch k1771-s1).**

- `K1456/s10/drag10.ps1` and `K1762/s2/drag11.ps1` drop `phw=0` from the default query. `-InThread` adds it back.
  Each run now prints its drag's host and sim/wall. `hold_d` and S17's `hold17` call drag10, so they inherit the fix.
- drag10's `$prof` was the same variable as `-Prof` (PowerShell names are case-blind), so per-build profiles collapsed
  into the first build's.
- `K1643/k1643.mjs` records, per window, `host`, `simPerWall` and `cw0`/`cw1` (compile state).
- Shown level with the fixed drag10 (`out/d10`, 2 rounds):
  - a: worker, 54.3 / 54.0 fps, gf 13.52 / 13.74
  - d: worker, 54.0 / 54.3 fps, gf 13.64 / 13.47
- Not changed: `K1456/s6/drag.ps1` (superseded by drag10), the warm-ups `warm10` and `warm12`, and the stills and capture tools
  (phw=0 is their determinism).

**Left (pre-existing on every build, not the flip).**

1. A_4's drag runs at sim/wall 0.5-0.6. The physics worker is about 97% busy (966 ms/s).
2. On the main thread, gf_look.ts is 57% of drag self time.
3. On a warm profile the compile worker is still warming programs at 51 s.

Outputs (untracked) are in `.claude/probes/K1771/out/`. The tools are `t71.ps1`, `k71.mjs`, `sum71.mjs`, `prof71.mjs`,
`sm_build.ps1` and `lost71.*`. Temp builds and profiles have been deleted.
