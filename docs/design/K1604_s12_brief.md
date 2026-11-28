# K1604 stage 12: make the port landable (rp=gf): the tier programs' cold compile and the bake on main

Read first: `K1604_s11_brief.md` with its `## Handoff (stage 11)` on branch `k1604-s11` (a93d4d8d2; your base:
the port in `src/render/gpu_field/` (`gf_inherit.ts`, `lkGap`/`lkFringe` reads), `test/render/gf_inherit.test.ts`,
tools in `.claude/probes/K1604/s11/`: `gwms11.mjs`, `k11src.mjs`, the capture and difference scripts).

## Known (stage 11, measured in the browser)

The port's look matches the mirror within noise and changes 0 px off the flagged arcs; tests and build pass.
Two costs block landing:
1. **The look tier programs never link in a load.** A direct link of the port's tier source on a fresh
   context took 249 s; on master all 12 programs link from cache by 3.2 s. So gf draws every pixel with the
   full program. Cause not isolated; the only difference from master's tier is the inherited-window text.
   Master's own cold tier link time was not measured (the control).
2. **The bake runs on main once per build.** `stats.gwMs` p50 19 ms on master, 54 to 66 ms on the port;
   builds drawn in 30 s fell from about 905 to about 430; the bake returns a new, larger array so the pooled
   one is not reused.

## This stage (the look is fixed: do not change what the port draws)

1. **Tier compile.** Measure the control first (master's tier, cold, fresh profile, same method). Then find
   what in the inherited text costs the compile (bisect the text: loops, the extra fetches, branches the
   compiler unrolls) and fix it, or keep the inherited read out of the tiers and route flagged-arc pixels to
   the full program, whichever keeps the port's pixels. Done when every program links within master's time
   plus 20% on a cold fresh profile and the load reaches the same tier state as master.
2. **Bake cost.** Move the bake off main's per-build path (the gf build worker, or bake once per topology
   and update only what moves: say which and why it stays correct while threads move), and pool the array.
   Done when `gwMs` p50 and builds per 30 s on A_4 are within 10% of master's.
3. **Prove the pixels did not move**: port after against stage 11's port captures, same frozen states:
   0 px over 6 levels on A_3, A_4, A_6; and still 0 px against master off the flagged arcs.
4. Frame cost, A_4, desktop, under the perf lock, master and port alternated, with the tiers linked: time per
   frame and frame interval, p50.
5. `npm test` and `npm run build` green; knot mode and the golden snapshots byte-identical.

## Done

Verdict first: ready to land, yes or no. The two tables (compile times master | s11 | now; gwMs, builds,
frame time, interval master | s11 | now), the pixel-identity numbers, test and build results, and what is
left. No pages are needed unless pixels moved; if they did, pages `s11 port | now` at the moved places, viewed.

## How to work

`Get-Date` first. PowerShell. New worktree `...\worktrees\k1604-s12`, branch `k1604-s12`, from
`origin/master`; bring stage 11's work with `git cherry-pick` of its src and test commits or
`git checkout k1604-s11 -- src test .claude/probes/K1604` (check `git diff origin/master --stat` shows only the
port's files; never merge that branch); copy the untracked outputs you need from the k1604-s11 worktree.
`node_modules` as a directory junction to the main checkout's (never `npm install`). Write only inside your
worktree. Read code through the shell in line ranges; the Read tool only just before an Edit, and for
images. Real-time Chrome only (no `--virtual-time-budget`); every timing under the perf lock
(`scripts/perf_lock.ps1`; read a lock before touching it, never delete another owner's), one measurement at a
time, ports 5700 to 5704; refuse a busy port and check the listener is your build; kill your servers and
probe processes before you stop. Cold-compile runs use a fresh throwaway Chrome profile each (never the kept
profile `$env:TEMP\k1482s27live-profile-20548`). Commit WIP at every milestone, the first within 30 minutes
(`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never edit
LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only. Keep context small: short tables,
no dumps.

## Stop rule

Stop when every Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read
this brief and `git log`. Order of value: the tier compile (control, cause, fix), then the bake, then the
identity proof, then frame cost. On stopping: commit WIP, append `## Handoff (stage 12)` here, commit, and
report as under Done, plus a `Ledger items` list and the handle fields.
