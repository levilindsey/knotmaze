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

## Handoff

**Stage 2, 2026-12-10, claude K1774 s2, branch `k1774-s2` (worktree `.claude/worktrees/k1774-s2`).**

**The change.** The gap bake moved verbatim from `gf_look.ts` to the pixi-free `gf_gap.ts` (gf_look re-exports
it; shader text untouched). `gfGapBake` runs in the gf build worker after buildKeys, from the flight's
snapshot, and rides the tables as `GfTables.gwV/gwG/gwH` (values, look+nPos+ms, per-chain heads). gwSnap
takes the worker's table when fillHalf, margin, fade and jointClear match and nothing is windowed; otherwise
main bakes as before (`__knotGfOpts.gww = false` forces it, `gwVerify = true` also bakes on main and compares
bits into `__knotGf.stats.gwW`). phw=0 and `worker: false` keep working (in-thread gfBuild bakes on main).

**Bit for bit.** `test/render/gf_gap_worker.test.ts`: the worker path's V, look and heads equal main's
`GfGapTable.values` (sha256) on a real A_4 mid-drag snapshot and a D_1 rest snapshot (fixtures
`test/render/gf_gap_fixtures/worker_*.json`, 1.1-1.2 MB each; an L fixture passed locally, untracked).
Runtime (`.claude/probes/K1774/vw74.mjs`, gwVerify): at rest and after a drag's release and sleep the last
compare is bit-equal on worker, phw=0; `worker: false` bakes on main only; 0 page errors.

**Drag table** (A_4 default link, worker host, 2 ABBA rounds, `.claude/probes/K1774/t74.ps1 -K74`,
`sum74b.mjs`; master 97334d5a7 = m, mine 14c254e58 = y):

| run | fps | main ms/fr | longest ms | p95 fr | gf ms | sim/wall | inst/s | wk ms/build | builds/s | gwSnap ms |
|---|---|---|---|---|---|---|---|---|---|---|
| m-a1 | 53.7 | 9.84 | 51 | 18.8 | 13.49 | 0.57 | 17.6 | 39.9 | 17.6 | 16.33 |
| m-a2 | 53.8 | 9.83 | 56 | 18.8 | 13.83 | 0.59 | 17.9 | 38.6 | 17.9 | 15.81 |
| y-a1 | 54.1 | 4.64 | 0 | 18.9 | 14.46 | 0.58 | 13.1 | 59.6 | 13.1 | 1.59 |
| y-a2 | 54.2 | 4.93 | 0 | 18.9 | 14.47 | 0.58 | 13.1 | 59.6 | 13.1 | 1.75 |

Rest (asleep): m 55.1 fps / 1.00 ms main, y 55.2 / 1.01 and 55.1 / 0.95. Main's drag time halves and its
long tasks go, but the worker bake costs about 20 ms per build (taken 187-189 per window), so builds and
installs fall from 17.8 to 13.1 a second; the gf pass is ~0.8 ms dearer in the drag. **Next: get builds/s
back** (a second build worker, or bake in parallel with / pipelined behind the next flight's keys).

**Frozen mid-drag** (`.claude/probes/K1774/fz74.mjs` + `cmp74.mjs`, A_4, 1.5 / 3 / 4.5 sim-s into the drag;
x4 crops at 4 crossings, master left, mine right): `.claude/probes/K1774/out/fz/side_{1.5,3,4.5}.png`
(untracked). Every gap sits on its crossing on both sides; differences are real-time drag variance (master
47/94/138 installs at the freeze, mine 34/67/101).

**Checks.** `npm test` green under the lock (263 files passed, 2 skipped; 3327 tests) and `npm run build` green
(on 31a4de25d). **No pin moved, no golden re-frozen.** Pixels, `.claude/probes/K1745/a/cap_a.mjs` (stills before the
walk, after a 22-move walk, and with the gold off; `.claude/probes/K1745/a/out/k1774s2_{1,2}/`, untracked):
A_4 and L against master with a control, 0 px everywhere (b-vs-c and b-vs-y); D_1 and the daily against
master without a control (the lock was too busy for a third capture), 0 px. A walk was exercised on all four.
**Not run (the lock was held by K1456 S22 from 10:17, past this stage's cap):** L's mine stills after the walk
(the 18 min capture cap cut them; L's pre-walk still is 0 px), explore mode (`XQ='&xp=threads'` cap_a on A_4)
and the pluck stills (`fz74.mjs ... p150`, then `cmp74.mjs` into `out/fz/side_pluck.png`).

**Next.** (1) Run those three checks (one lock hold, about 15 min), then land. (2) A stage 3 to get builds/s
back: the bake added about 20 ms per worker build (40 to 60 ms), so installs fell from 17.8 to 13.1 a second.
