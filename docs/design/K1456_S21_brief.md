# K1456 S21: why do three compiles in parallel take twice as long as one? Get the first picture to the lone-compile time

Levi's target for a cold first picture is 12 s; it is 19.4 s on A_4 on master (17.6 s with S17's stack).
Observed: pass B linked ALONE in a fresh Chrome takes 9.1 to 9.4 s (S20's step 1 table), about its offline
compile time (8.4 to 9.5 s). In the real cold load the three first programs become ready at 15.2 s (C), 18.7 s
(A), 19.0 s (B) (S19's cold table), though offline they are 8.5, 11.0 to 11.9 and 9.5 s: in the page each
costs about twice its lone time. If the three compiled truly in parallel with nothing else competing, the
first picture would be near A's lone time, about 12 s, with no shader change at all. S20 closed the optimizer
route (a page cannot switch it off); S19 found no exact rewrite. So: find where the factor of two goes.

Read first the Handoffs of `git show k1456-s19:docs/design/K1456_S19_brief.md` and
`git show k1456-s20:docs/design/K1456_S20_brief.md` (S20's probe `pragma20.mjs` links one salted program in a
fresh Chrome: reuse it), the Handoff of `docs/design/K1764_s1_brief.md` (which programs are routed first), and
K1775 in the ledger text below: on a warm profile the compile worker is still warming programs 51 s after
load (14 warmed).

## This stage

1. **Measure the contention, in a bare page first** (S20's probe, fresh profile per launch, perf lock): link
   time of 1, 2, 3 and 6 salted copies of B started together (KHR_parallel_shader_compile, poll
   COMPLETION_STATUS), and of A, B and C together. That gives the GPU process's real parallelism on this
   machine (CPU cores and logical threads: note them) and whether a program's vertex and fragment shaders or
   its link serialize.
2. **Then the real cold load on A_4:** a timeline of every compile and link from navigation to first picture:
   which programs (gf's 12, the page's other shaders: backgrounds, markers, pluck, pixi's own, the old
   renderer's if any remain), on which context (the main one, the compile worker's), when each starts and
   ends, and what else is busy (main-thread script, the physics worker's settle, table builds). Name what
   runs beside A, B and C before the first picture.
3. **Cut the competition**, by ordering only: nothing but the first picture's programs compiles until they
   are ready (the rest, the worker's warm-up and every non-essential shader start after first picture, or
   when a mode needs them); if step 1 shows the GPU process runs fewer compiles at once than we submit,
   submit in the order that shows the picture soonest (and say what order that is and why). If physics settle
   or table builds starve the GPU process of cores, say so with numbers (do not change physics).
4. Cold table: A_4 and the daily, 3 cold loads each, interleaved, master against yours: each first program's
   ready time, first pass, loader gone; and when the LAST program of the full set is ready (warm-up must not
   get much slower overall), plus a warm-load pair (level).

Branch from `origin/master`. Files: the compile ordering in `src/render/gpu_field/gf_app.ts`, `gf_pass.ts`,
the compile worker and its warm-up list; no shader text. Another agent (K1745 b) is editing
`shader_warmup.ts`, `program_registry.ts`, `src/app/scene.ts` and deleting the old renderer's files: if the
competition is there, report it with numbers and make the smallest change, named in your report, or leave it.

**Checks:** the tables of steps 1, 2 and 4; 0 px at rest on A_4 and the daily against master with a control
(`.claude/probes/K1745/a/cap_a.mjs`, ONE capture at a time); entering explore, fire and minotaur modes and a
pluck right after first picture each draw (no blank frame, no failure card: a mode whose program is not ready
must wait or compile on need as `gfx=nokhr` already does); `gfx=nokhr` and `--use-angle=gl` still draw;
drag pass time within 3% (`.claude/probes/K1771/t71.ps1`, default links); `npm test` (only under the perf
lock) and `npm run build` green; pins moved named; no golden re-frozen.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1456-s21 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s21 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1456/s21/`. Ports 5980 to 5984.

**The perf lock is shared with other agents and goes stale at 30 minutes:** hold it at most 20 minutes at a
time (`scripts/perf_lock.ps1`), release between batches; wait for it inside ONE blocking command, polling every
2 to 3 s, for as long as it takes (a busy lock is a wait, never a reason to skip a check). Compile timings
are worthless without it.

**Keep your context small:** long output to a file, read at most 40 lines; never read a json, log, trace or
shader dump whole. Read code ONLY through the shell; the Read tool only just before an Edit, and for images.
Real-time Chrome only (never `--virtual-time-budget`); wait for `__knotGf.stats.passes > 0`; a bare URL is the
daily; `rp=` and `gfh=` no longer exist; a fresh `--user-data-dir` per cold load (never
`$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and check the listener is your build. Kill your
servers and Chromes and delete your preview builds and profiles under `$env:TEMP` before you stop. **Never
force-remove a git worktree or recursively delete a folder that holds a `node_modules` junction.** Never
terminate the compile worker mid-link. Commit WIP at every milestone, the first within 30 minutes and then at
least every 30 minutes, on YOUR branch (`git add -f` for probe tools, never outputs). Never push, never bare
`git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when the cold table shows the gain with every check run, or steps 1 and 2 show there is no competition
to cut (say then exactly where the factor of two is), or after 2 h of wall clock, whichever first; keep the
last 45 minutes for the checks. A compaction is not a stop: re-read this brief and `git log`. On stopping:
commit, append `## Handoff` here, commit, and report in under 45 lines: verdict first (landable, yes or no,
which commit), the three tables, the cause of the factor of two with its evidence, the change, each check,
pins moved, what is left; then `Ledger items` and the handle fields.
## Handoff

2026-12-10, agent K1456 S21 (branch `k1456-s21`), stopped at 08:30 on the stop rule's second branch: **there is
no competition to cut**, so no `src/` change and no step 4 table. Tools in `.claude/probes/K1456/s21/` (headers
say how to run each); outputs stay untracked in its `out/`. All numbers are on the desktop (Ryzen 9 5900X, two
CCDs of 6 cores / 12 logical each, 32 MB L3 per CCD; RX 6800 XT; ANGLE D3D11), fresh profile or salted sources
per run, under the perf lock.

### Step 1: a bare page's link times (par21, KHR + COMPLETION_STATUS)

| run (sources) | link times, s |
|---|---|
| B alone (old master) | 10.08, 9.98 |
| BB | 11.2 / 11.75; once 24.8 / 25.0 (outlier, not repeated) |
| BBB (separate contexts / one context) | 14.4-16.5 / 14.7-16.8 |
| 6 x B | 18.6-28.3 |
| ABC (old master) | C 10.1, B 12.0, A 13.5; C 10.0, B 12.1, A 14.0 (alone: C 8.7, A 11.4) |
| 1b, 4596d50d1 sources: C / A / B alone | 9.2 / 10.1 / 8.8-9.4 |
| 1b: ABC | C 10.7, B 12.6, A 13.3 |
| 1b: BBB in three browsers, one B each | 15.8-17.5 (same as one browser) |

Observed: the GPU process runs every link we submit at once, one D3DCompile (FXC) per program on its own
ThreadPoolForegroundWorker thread at 100% (busy threads = N, up to 6); one program's FXC run is serial and
cannot spread. Each run slows as more run beside it.

### Where the per-run slowdown is (step 1c, clk21 per-CPU busy share and clock)

| run (GPU process affinity) | link times, s | busy CPUs, clock vs 3.7 GHz base |
|---|---|---|
| B alone | 10.5; 9.0 | 132% |
| BBB, free (as users run) | 14.1 / 15.7 / 17.0 | cpus 0, 1, 6, 10, 11 (all CCD0), 131% |
| BBB, CCD0 only / CCD1 only | 16.4 / 14.1 / 17.4 ; 11.9 / 16.0 / 17.7 | 131% / 128% |
| BB on two cores of one CCD (cpus 0, 2) | 13.5 / 11.8 | 130% |
| BB on one core per CCD (cpus 0, 12), twice | 10.0 / 9.8 ; 9.9 / 9.8 | 128% |
| BBB on three cores of one CCD (0, 2, 4) | 17.8 / 17.5 / 16.2 | 130% |
| BBB, one on CCD0, two on CCD1 (0, 12, 14) | 11.1 / 12.9 / 9.7 | 128% |

Observed: FXC runs that share a CCD slow each other (2-way 1.2-1.35x, 3-way 1.6-1.8x), on separate physical
cores (no SMT sharing in the masked runs) and at an unchanged clock; on different CCDs they run at their lone
time. Free, Windows puts the GPU process's busy threads on CCD0. Inferred, not separable without hardware
counters: the CCD's shared L3 (or its fabric link) is what they contend for.

### Step 2: timeline of a real cold A_4 load (4596d50d1, trace21/tl21 + cpu21), s from navigation

0.79 the compile worker posts the first set (C, A, B; nothing else is submitted) -> exactly three D3DCompile
runs (11.7, 16.0, 15.6 s; cpu/wall 0.99), no fourth compile until all three are done -> C linked 12.5, B 16.5,
A 16.8 -> main's cache links one at a time after each worker link (full2 waits 0.3-0.4 s behind the gated
full1) -> first pass 17.3 (its frame 0.2 s). Beside the compiles (1.0-12.4 s): GPU process 3.18 cores (the three
FXC threads), renderer 0.12-0.24 cores, browser 0.05, whole machine 3.7-4.1 of 24. Long tasks before first pass:
1.1 s in all, mostly before 2 s. Physics and table builds do not starve the GPU process: 20 logical processors
sit idle.

### Step 3: what ordering could still do (interleaved cold A_4 loads, 4596d50d1)

| run | full0 / full1 / full2 worker-linked (s from nav) | first pass | last of the set |
|---|---|---|---|
| step 3x real r1, r2 | 13.66 / 17.85 / 15.51; 15.65 / 19.69 / 19.33 | 18.28; 20.19 | 17.85; 19.69 |
| step 3x real, `&phy=0` | 14.89 / 18.44 / 20.34 | 20.72 | 20.34 |
| step 3x bare ABC (from issue, same sources) | C 10.7, 11.4; last 15.68, 15.54 | - | - |
| step 3y free r1, r2 | 15.78 / 15.20 / 19.54; 13.53 / 20.27 / 19.14 | 19.89; 20.72 | 19.54; 20.27 |
| step 3y GPU process held to 0x5005 (cpus 0, 2, 12, 14) r1, r2 | 11.54 / 14.77 / 14.05; 11.58 / 13.61 / 13.29 | 15.15; 14.00 | 14.77; 13.61 |

Inferred: ordering cannot cut it. On master only the first set compiles until it is ready, so there is
nothing to move out of its way; all three at once (about 16-20 s) beats two then one (about 11.5 + 9-11 = 21 s)
and one at a time (28-30 s). `phy=0` was no faster. Spreading the three FXC runs over both CCDs cut the first
pass by about 5.7 s (20.3 -> 14.6 s, n = 2 each, no overlap), but a page cannot place the GPU process's threads.

### The factor of two, accounted

About 0.6-0.8 s of boot before the worker posts its sources; each FXC run at 1.2-1.9x its lone time because
the three share one CCD (the bulk); 0.45 s from the last worker link to first pass (serial cache links on main,
then the frame). Unexplained: free real loads ran 1.3-3.2 s behind bare ABC linked minutes apart (not physics:
`phy=0` kept it; the page used about 0.13 cores); inferred to be thread-placement variance, not isolated.

### Left

- On single-CCD CPUs (most players) three FXC runs always share one L3 (inferred, unmeasured): the levers left
  are FXC's per-program cost and how many programs the first picture needs, which are shader text and out of
  S21's files.
- gf_pass's KHR issue path (`priority().find(spec)` then the compile gate) waits on a gated head even when a
  later program's worker link is done: issuing the first spec program whose gate is open saves about 0.1-0.3 s,
  below cold-load noise; not made.
- Cold numbers on this desktop swing 17.3-20.7 s across five free loads of one build: interleave and take n >= 3.
