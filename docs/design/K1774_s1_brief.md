# K1774 stage 1: gf_look.ts's CPU side is 57% of the main thread in a drag: find the caller, cut it

This week is perf (Levi, 2026-12-08). K1771 measured a drag on A_4 on master (worker host, default link):
gf pass 13.6 ms, about 54 fps; its profile (`.claude/probes/K1771/prof71.mjs`, sourcemapped build) puts
57% of the main thread's time in `src/render/gpu_field/gf_look.ts`'s CPU functions (`dAt`, `values`,
`gapWindow`). Those look like the per-pixel look's CPU mirror, which nothing should need every frame.

Read first: the Handoff of `docs/design/K1771_s1_brief.md` (the tools, how the profile was taken, the lost71
findings), and `.claude/rules/render.md`'s gf topic files only where you need them.

## This stage

1. Reproduce the profile on current master (sourcemapped build, the K1771 drag, perf lock): self and total
   time per function, and the CALLERS of the gf_look CPU functions: who runs them per frame, how many calls
   per frame, for what (a pick or hit test, an indicator, a table rebuild, a census left on, a probe hook).
   State what the main thread's frame is made of in a drag and at rest, in ms.
2. Cut it at the cause: stop the per-frame call if its result is unused or unchanged, cache it on the inputs
   that really change, or move it to where it is needed (a pointer event, not a frame). No change to what
   is drawn and none to physics.
3. Table: main-thread ms per frame, gf pass ms, fps and sim/wall in the drag and at rest, master against
   yours, `.claude/probes/K1771/t71.ps1` style (interleaved, 2 ABBA rounds or more), A_4 and the default link.

Scope: `src/render/gpu_field/` (not the shader text: K1456 S21 is working in `gf_app.ts` and `gf_pass.ts`'s
compile ordering; touch those two files only at the call site you are cutting, smallest change, named in the
report), plus the caller wherever it is.

**Checks:** the tables; 0 px at rest and after the K1771 drag's release and settle on A_4 and the daily
against master with a control (`.claude/probes/K1745/a/cap_a.mjs`, ONE capture at a time); a walk, a pluck,
explore mode and the edge indicators still behave (name what you exercised); `npm test` (only under the perf
lock) and `npm run build` green; pins moved named; no golden re-frozen.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1774-s1 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1774-s1 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1774/`. Ports 5970 to 5974.

**The perf lock is shared with other agents and goes stale at 30 minutes:** hold it at most 20 minutes at a
time (`scripts/perf_lock.ps1`), release between batches; wait for it inside ONE blocking command, polling every
2 to 3 s, for as long as it takes (a busy lock is a wait, never a reason to skip a check).

**Keep your context small:** long output to a file, read at most 40 lines; never read a json, log, trace or
profile whole. Read code ONLY through the shell; the Read tool only just before an Edit, and for images.
Real-time Chrome only (never `--virtual-time-budget`); wait for `__knotGf.stats.passes > 0`; a bare URL is the
daily; never add `phw=0` (it runs physics in-thread and is not what players run); a fresh `--user-data-dir`
(never `$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and check the listener is your build. Kill
your servers and Chromes and delete your preview builds and profiles under `$env:TEMP` before you stop.
**Never force-remove a git worktree or recursively delete a folder that holds a `node_modules` junction.**
Commit WIP at every milestone, the first within 30 minutes and then at least every 30 minutes, on YOUR branch
(`git add -f` for probe tools, never outputs). Never push, never bare `git stash`, never edit LEDGER.md, never
touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when the table shows the cut with every check run, or step 1 shows the calls are needed every frame (say
then what needs them and what a cheaper form would be), or after 2 h of wall clock, whichever first; keep the
last 45 minutes for the checks. A compaction is not a stop: re-read this brief and `git log`. On stopping:
commit, append `## Handoff` here, commit, and report in under 45 lines: verdict first (landable, yes or no,
which commit), the caller and why it ran per frame, the change, the tables, each check, pins moved, what is
left; then `Ledger items` and the handle fields.