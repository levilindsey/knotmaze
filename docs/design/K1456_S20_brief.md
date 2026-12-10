# K1456 S20: compile the first programs without the HLSL optimizer (a fast first picture), swap to optimized later

Levi's target for a cold first picture is 12 s; it is 19.4 s on A_4 on master and 17.6 s with S17's stack
(branch `k1456-s19`, 6f3e1c329). S19 measured that the Direct3D shader optimizer is about 82% of each first
program's compile: pass B is 8.4 s with /O2 and **1.5 s with optimization skipped** (offline FXC). No exact
rewrite, loop bound or table move gets B under about 8.1 s. So the lever is the optimizer itself.

Read first: `git show k1456-s19:docs/design/K1456_S19_brief.md` (its Handoff: tools, the attribution table),
and `.claude/rules/` lore on gf's compile path as it attaches.

## This stage

1. **Can a page turn the optimizer off?** ANGLE's D3D11 backend is believed to honour
   `#pragma optimize(off)` (and/or `#pragma debug(on)`) in the GLSL source by compiling with
   D3DCOMPILE_SKIP_OPTIMIZATION: verify in the browser, not from memory. On a cold profile, time one first
   program's link with and without each pragma (same text otherwise; mind the shader cache: salt the text as
   earlier stages did). Check Chrome stable on this machine, and `--use-angle=gl` (the pragma must be harmless
   there). If neither pragma changes the time, look for any other page-reachable switch (a WebGL extension, a
   source form ANGLE compiles unoptimized), report what you found with evidence and stop: do not go on.
2. **What does the unoptimized program cost per frame?** gf pass time at rest and mid-drag on A_4 and L with
   all first programs unoptimized against master (`.claude/probes/K1771/t71.ps1` style, default links, 5 runs
   interleaved), and its pixels against the optimized ones (0 px or the exact diff count and where).
3. **If step 1 works: two tiers.** The first picture draws from unoptimized builds of the programs it needs
   (compiled first); the optimized builds compile behind them (the existing worker/parallel path, idle time)
   and each replaces its unoptimized twin when ready, between frames, with no blank or changed frame if the
   pixels are equal; if they differ by float noise, say how much and where, and swap anyway behind the flag
   for the coordinator to view. Keep it behind a default-off switch (`__knotGfOpts` / `gfx=`-style, as the
   other gf switches) unless every check below passes, then default on for Direct3D only. The cache must
   hold both tiers so a warm load is as fast as today (measure warm too).
4. Cold table on A_4 and the daily, 3 cold loads each, interleaved, master against the two-tier build: each
   program's ready time, first pass, loader gone, and when the last optimized program replaced its twin; the
   frame rate between first picture and that moment.

Branch from `origin/master` (S17's stack lands separately; your change should not depend on it). Files: the
compile path in `src/render/gpu_field/` (`gf_pass.ts`, `gf_app.ts`, the compile worker, the program set
lists); do not edit shader text beyond the pragma line (`gf_glsl.ts`, `gf_look.ts`, `gf_halves.ts` are another
stage's). Another agent (K1745 b) is deleting the OLD renderer's files and editing `shader_warmup.ts`,
`program_registry.ts`, `src/app/scene.ts`: keep out of those; if you need a line there, say so.

**Checks:** steps 1, 2 and 4's tables; 0 px at rest after the swap on A_4, L, D_1, the daily against master
with a control (`.claude/probes/K1745/a/cap_a.mjs`, ONE capture at a time: parallel captures hang); a 60 s
frame capture across the swap with no blank frame; `gfx=nokhr` and `--use-angle=gl` still draw; warm load
level; `npm test` (only under the perf lock) and `npm run build` green; pins moved named; no golden re-frozen.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1456-s20 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s20 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1456/s20/`. Ports 5980 to 5984.

**The perf lock is shared with other agents and goes stale at 30 minutes:** hold it at most 20 minutes at a
time (`scripts/perf_lock.ps1`), release between batches; wait for it inside ONE blocking command, polling every
2 to 3 s, for as long as it takes (a busy lock is a wait, never a reason to skip a check).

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

Stop when step 1 says no (with evidence), or the two-tier build has every check run, or after 2 h of wall
clock, whichever first; keep the last 45 minutes for the checks. A compaction is not a stop: re-read this brief
and `git log`. On stopping: commit, append `## Handoff` here, commit, and report in under 45 lines: verdict
first (does the pragma work; landable, yes or no, which commit, default on or behind the switch), the tables,
each check, pins moved, what is left; then `Ledger items` and the handle fields.