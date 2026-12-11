# K1774 stage 2: bake the gap table in the gf build worker (16 ms of main per install in a drag)

Stage 1 (Handoff in `docs/design/K1774_s1_brief.md`, read it first): in a drag, `GfGapTable.values`
(gf_look.ts 987) runs on the main thread at every tables install (`gwSnap`, gf_app.ts 854): 18 installs a
second, 16.1 ms each (p95 21), 54% of main's task time, taken as one block about every third frame. No
exact skip exists (every chain moves at every install). The other tables (lk, pt, dyn, rt) are snapped when
the flight starts and built in the gf build worker; the gap table is the only one baked on main at install.

Decision (coordinator, a technical variant, not a look): the worker bake may pair the gaps with the same
moment's positions as the other tables. Master pairs flight-start positions with gaps from install-time
samples; one moment for both is the consistent form. At rest the two are identical, and that is the pixel
bar. In motion the bar is: gaps sit on their crossings at least as well as on master.

## This stage

1. Move the gap bake into the gf build worker beside the other tables, K1604 s12 style (`GfTables.inhR`,
   `gfKeysFor`): the worker bakes it from the flight's snapshot; `gwSnap` takes the worker's table when the
   look's inputs (fillHalf, margin, fade, whatever else the bake reads) still match, and bakes on main as
   today otherwise (the fallback stays, and `phw=0` / no-worker hosts keep working). The worker needs the
   inputs main uses (`junctionArcCtrls`, `gfJointClear`'s inputs, KData's float32 arc rounding): the worker's
   table must equal main's bit for bit for the same snapshot (a test proves it on real-scene fixtures).
2. Table, master against yours, `.claude/probes/K1774/t74.ps1` style, interleaved, 2 ABBA rounds or more,
   A_4 and the default link: fps, main ms per frame, main's longest task and p95 frame time in the drag, gf
   pass ms, sim/wall, installs per second, build-worker ms per build (it grows by the bake: say by how much
   and whether builds per second drop), and the same at rest.
3. In motion: freeze the same mid-drag moment on master and yours (the K1771 drag, stop the page's clock at
   a fixed sim step or capture at the same install count), 3 moments, x4 crops at 4 crossings each, side by
   side in one PNG per moment under `.claude/probes/K1774/out/` (untracked); look at them and say whether
   any gap sits off its crossing on either side.

Scope: `src/render/gpu_field/` (gf_look.ts's gap bake, gf_app.ts's `gwSnap`/install, the build worker and
its messages) and tests. Another agent (K1456 S22) is adding a quick first tier in `gf_app.ts` / `gf_pass.ts`
/ the COMPILE worker and a new shader file: keep your gf_app.ts edits to `gwSnap` and install, and do not
touch shader text.

**Checks:** the bit-for-bit test; the tables; the motion sheets; 0 px at rest and after the drag's release
and settle on A_4, L, D_1 and the daily against master with a control (`.claude/probes/K1745/a/cap_a.mjs`,
ONE capture at a time); a walk, a pluck and explore mode still draw their gaps (name what you exercised);
`npm test` (only under the perf lock) and `npm run build` green; pins moved named; no golden re-frozen.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1774-s2 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1774-s2 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1774/` (stage 1's are on master). Ports 5970 to 5974.

**The perf lock is shared with other agents and goes stale at 30 minutes:** hold it at most 20 minutes at a
time (`scripts/perf_lock.ps1`), release between batches; wait for it inside ONE blocking command, polling every
2 to 3 s, for as long as it takes (a busy lock is a wait, never a reason to skip a check).

**Keep your context small:** long output to a file, read at most 40 lines; never read a json, log, trace or
profile whole. Read code ONLY through the shell; the Read tool only just before an Edit, and for images.
Real-time Chrome only (never `--virtual-time-budget`); wait for `__knotGf.stats.passes > 0`; a bare URL is the
daily; never add `phw=0` to a timing run; a fresh `--user-data-dir` (never
`$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and check the listener is your build. Kill your
servers and Chromes and delete your preview builds and profiles under `$env:TEMP` before you stop. **Never
force-remove a git worktree or recursively delete a folder that holds a `node_modules` junction.** Commit WIP
at every milestone, the first within 30 minutes and then at least every 30 minutes, on YOUR branch
(`git add -f` for probe tools, never outputs). Never push, never bare `git stash`, never edit LEDGER.md, never
touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when the tables and sheets exist with every check run, or after 2 h of wall clock, whichever first; keep
the last 45 minutes for the checks. A compaction is not a stop: re-read this brief and `git log`. On
stopping: commit, append `## Handoff` here, commit, and report in under 45 lines: verdict first (landable,
yes or no, which commit), the change, the tables, the sheet paths and what they show, each check, pins
moved, what is left; then `Ledger items` and the handle fields.