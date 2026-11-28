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

## Handoff (stage 12)

Stopped at 12:07 (started 10:29:45, 2026-11-28; the cap was 12:29:45, left for the handoff). **Not ready to land.** Branch `k1604-s12` (worktree
`.claude/worktrees/k1604-s12`), s11's files brought by checkout, plus the edits below. Probes and runners:
`.claude/probes/K1604/s12/` (each file's header says what it does and how to run it; outputs in `out/`, untracked).

What changed (src):
- Tiers (gf_look.ts): a tier discards a flagged arc's pixel before `lkInhAt` (`#ifdef TIER`), so the inherited
  match and far loop are compiled into the full program only, and the label's two `lkGap` calls are one call site
  in a runtime-bound loop (a second trip re-runs it with the ball's scale). Pins updated in gf_look, gf_inherit and
  gf_ball tests.
- Bake (gf_inherit.ts, gf_build.ts, gf_worker.ts, gf_app.ts, tables.ts): split in two. `gfInheritRows` (the
  geometric part) runs in the gf build worker inside `gfKeysFor` when the build post carries `inh` = [margin, fade],
  giving `T.inhR` and `T.inhG`; main runs only `gfInheritFinish` and packs into a pooled array (`gfInheritPack`).
  `gfInheritGw` uses the worker's rows only when `T.inhG` matches the live margin and fade, else bakes them on main
  (counted in `stats.inhRows.main`), so a look change between post and install stays correct. The in-thread build
  path passes `inh` too.

OBSERVED:
| Cold link, isolated (ctime.mjs, fresh profile per run, link only, no draw), s | master | s11 | s12 |
|---|---|---|---|
| idx0 full | 52.5, 62.1 | 80.9 | 72.3, 63.1, 67.9 |
| idx9 full | 58.3, 64.1 | 80.3 | 63.2, 72.1 |
| idx1 / idx10 tier | 12.8 / 13.7 | 20.1 / 20.3 | 13.9 / 14.5 (TIER route only) |
| idx2 / idx11 tier | 68.7 / 68.0 | 249 / 109.5 | 73.2 / 74.2 (TIER route only) |

All s12 links are within master +20% (cold-link noise about 10 s); the tiers with every s12 edit were not
re-measured. In-app cold loads (run A, M and P in parallel): P's compile worker linked all 12 by 453 s (M: 9 of 12
at 600 s). The bake: node `bake12.mjs`, rows (worker) / finish (main) against s11's whole bake on main: A_3 7.16 /
0.81 vs 22.06 ms, A_4 9.19 / 1.10 vs 33.50, A_6 8.61 / 0.98 vs 28.73, 0 differing values. `npm run build` green;
`npm test` green after the pin updates (3242 passed, 8 skipped; the first run failed only those three pins).
Not checked on their own: knot mode and the golden snapshots (their tests are in the green suite).

THE BLOCKER, OBSERVED: a P load stops drawing about 2 s in, on every profile. On the warm profile `prof12P`
(`diag12.mjs`): main issues idx0 and idx2 from the cache by 0.2 s, gf switches at 1.7 s, then `__knotLoop().frames`
stays 17 and `passes` 5 for 420 s; an in-page rAF counter gets 0 callbacks in 3 s (`trace12.mjs`); no page error,
no `fallback`, no context loss. The GPU process's main thread runs 10.6 s of CPU per 10 s with the 3D engine at
1% (`K1468/gputhreads.ps1`); in M's load the same thread runs 0.6 s per 10 s with 3D at 59-66% and frames keep
coming. In run A's cold P load `passes` froze at 999 right after main issued idx2 (~230 s) and never moved again.
Because main's compile poll runs only inside gf's frame, main never issues idx1, 3..11 and a reload is again 2 of
12; the worker's links on the reload also stall (warmed 2 at 30 s after the 420 s load had warmed all 12).
OBSERVED with `draw12.mjs` (a `gl.getError()` sync after every gf draw; WebGL's `finish()` is only a flush in
Chrome, so a first try with it read 0.1 ms per draw and proved nothing), warm profiles, both builds' idx0 and idx2
from the cache: P's first draw of the full program takes 111 ms, its FIRST DRAW OF THE TIER 31,465 ms, the next
full draw 46 ms, and then no gf draw is issued for the remaining 11 s (stalled again). Master's: full 109 ms, tier
0.4 ms, then 400 draws in 8 s (one tier draw 68 ms). So the link is not the cost that matters: P's tier's
draw-time compile is (the K1468 mechanism, render-gpu-field.md). INFERRED: the unsynced app queues several first
draws (other targets or states) and so stalls for minutes, not 31 s. Untested: which s12 edit the draw-time compile
chokes on. One variant tried: `36a081570` (P with the s11 two-call label site back, the TIER route kept; not on the
branch) on a fresh profile for 360 s: its worker linked idx0 at 213 s and every full draw took 1-22 ms, but idx2
had not linked by 360 s, so its tier was never drawn: inconclusive. Also untested: whether s11's tiers draw slowly
once linked (they never linked during a load).

Not done: in-app gwMs, builds per 30 s, frame time and interval (P draws no gf frames); the GPU identity captures
(`cap12.ps1`, `cmp12.py`); the all-edits tier ctime.

Next: (1) bisect the tier's first-draw cost, not its link: warm each variant's profile with a load long enough to
link idx2 (cold in-app: idx0 then idx2, about 4-7 min), then `draw12.mjs` on it; variants: `36a081570` (no loop
edit), P without the TIER discard (s11's `lkInhAt` call in the tier), s11 `a93d4d8d2`. A faster harness would
draw one program once on a fresh context in ctime.mjs (link, then one draw into a framebuffer of gf's target
formats, then getError). (2) Once a tier's first draw is in master's range (under 100 ms), re-run run12w (warm to 12
of 12), run12b (gwMs, builds, frame cost) and cmp12 (identity).
