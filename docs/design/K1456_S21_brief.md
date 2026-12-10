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