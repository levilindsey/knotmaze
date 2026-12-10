# K1456 S9: cut pass A's own compile (the first program), exactly (rp=gf cold wait)

Levi, 2026-12-08: "We've really got to fix the initial load time. Let's focus on perf this week". S7
(branch `k1456-s7`, code 3969571f2, handoff in `docs/design/K1456_S7_brief.md` there, tools
`.claude/probes/K1456/s7/` incl. the offline FXC harness) measured the program the first gf picture waits
for: pass A of the look+reveal set (idx 10, 128,638 chars) links in 30.2 s alone; offline FXC 24.7 s, of
which `cutJoin` with its loop and the vertex cap is 55% (11.1 s without them), the corner faces loop 27%,
`vtx` 21%. S7's compile gate (pass A and B first, nothing beside them) brought A_4's cold first picture
from 43.7 to 38.0 s; S8 (`docs/design/K1456_S8_brief.md`) is finishing that gate's checks on `k1456-s8`
and touches no shader text.

## This stage

Cut pass A's own compile so the first picture comes sooner still, drawing the same pixels. You own the
technique. S7's lead: move `cutJoin`, its loop and `vtx` out of pass A (into pass B or a third pass that
compiles beside A); both run per surface inside `layers()` within the configuration loop, so results would
be carried between passes: first count in the CPU mirror (`eval.ts`) how many (configuration, surface)
pairs per pixel carry a nonzero `cutJoin` or vertex value on A_4, L and D_1, to size what must be carried.
Other routes are open (a cheaper form of the loop for FXC, a function split FXC compiles faster, the corner
faces loop): time candidates offline first (minutes each), then in Chrome.

Off Direct3D (`GfPass.halves` false) nothing may get slower or change.

**Checks:** offline FXC time of each program before and after; cold first gf picture on A_4
(`?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1`) and the daily (`?daily=1&rp=gf&gfh=1`), five fresh profiles each for
`k1456-s7` (the gate) and the change, interleaved; the total time until every program is linked (no
worse than +10%); warm return no slower; 0 px against master at rest on A_4, L
(`?3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1`) and D_1 (`?1&tlk=border&rp=gf&gfh=1`), `PRELOAD=1`, `&phw=0`,
master-vs-master control (`.claude/probes/K1456/s6/px6.ps1`), and 0 px with the traveled-path highlight
shown on A_4 (`.claude/probes/K1734/cap.mjs` on branch `k1734-s2`); gf pass time mid-drag on A_4 within 5%
of master (S6's `drag.ps1`); GPU memory of any new target stated.

**Done:** A_4's cold first gf picture at least 4 s sooner than `k1456-s7` the same hour (median of five),
the daily no slower, the checks above, `npm test` and `npm run build` green, every pin moved named (no
golden re-frozen). Otherwise nothing lands: report the offline table and what a next stage would need.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1456-s9 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s9 k1456-s7`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1456/s9/`. Ports 5980 to 5984. S8 edits only the compile worker / loader side if
anything: stay in the shader text, `gf_halves.ts` and the pass code.

**The perf lock goes stale at 30 minutes and another agent (S8) shares it:** hold it at most 20 minutes at a
time (`scripts/perf_lock.ps1`), release between batches, wait for it inside ONE blocking command. Never
delete another owner's lock. Offline FXC timings also take the lock.

**Keep your context small:** long output to a file, read at most 40 lines; test and build output to a file,
last 15 lines; Get-Content ranges of at most 60 lines; never read a json, log, trace, capture or shader
source whole. Read code ONLY through the shell; the Read tool only just before an Edit, and for images.
Wait for a batch inside ONE blocking command; do not end your turn while one runs.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0`; every
timing and pixel-exact capture under the perf lock; a fresh `--user-data-dir` per cold load (never
`$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and check the listener is your build. Kill your
servers and Chromes and delete your preview builds and profiles under `$env:TEMP` before you stop. **Never
force-remove a git worktree or recursively delete a folder that holds a `node_modules` junction.** Never
terminate the compile worker mid-link. Commit WIP at every milestone, the first within 30 minutes, and
after any compaction (`git add -f` for probe tools, never outputs). Never push, never bare `git stash`,
never edit LEDGER.md, never touch the phone. Do not change any look. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report:
verdict first (landable, yes or no), the mirror count, the offline table, the change, the cold and warm
tables, the pixel counts, the pass times, pins moved, what is left; then `Ledger items` and the handle
fields.

## Handoff (S9, 2026-12-09 00:28, stopped at the 2 h cap; not landable yet)

The change (9fb51566f): pass C (carrier) runs the scan and the cfg loop and stores, per (cfg, entry), M = max of
cutJoin over the corners and vtx in an RGBA32UI target (`gfCJ`, w x h x 16 B, ~33 MB at 1920x1080); pass A' reads M
in place of VTX_LINE (`v = max(v, cjM(e) * ss(-aa, aa, D))`, exact: max_k fl(a_k s) = fl(max(a) s) for s >= 0).
Draw order C, A', B. Halves-off (non-D3D) programs are untouched (gfHalves runs only when halves is true).
Mirror count: at most 2 (cfg, entry) pairs per pixel on A_4, L, D_1 (capacity 3, overflow bit 31).

Offline FXC (ms, two runs): base A 27040 / 24392; A' 11271 / 11421; C 8834 / 8635; B 11774 / 11649 (unchanged).

Cold first gf picture, five fresh profiles each, interleaved, same hour (pass1 s; g = k1456-s7 058b60579, s = 9fb51566f):
- A_4: g 35.89 36.83 37.88 38.24 39.94 (median 37.88); s 30.81 30.83 31.27 32.57 32.99 (median 31.27): -6.6 s.
- daily: g 37.61 38.17 38.54 39.04 40.02 (median 38.54); s 30.00 30.48 31.22 32.06 32.64 (median 31.22): -7.3 s.
- Warm return A_4: g 1.58 1.58 1.58 1.60 1.86 (median 1.58); s 1.59 1.63 1.64 1.86 2.00 (median 1.64): +0.06 s, the
  one link more (13 at 0.67-1.06 s). Needs a longer warm series before it can be called no slower.

Pixels: px6 warm A_4 fill: m vs m2 0 px, m vs b 0 px (hashes same). The fill (L) and border (D_1) runs were stopped at
the lock's 20 min cap mid-run (slow, not stalled: L m finished at 00:26). K1734 path highlight (cap9.ps1), drag.ps1,
the all-linked check (cap 600 s: at 300 s neither build had linked every program; s 15 of 16 by 272 s, g 13 of 14 by
288 s, one sanity run each) and npm test + build were NOT run.

Next (one stage): from 9fb51566f, under the lock in batches of at most 20 min each: px6 `-Only fill` then
`-Only border` (each on its own lock), cap9.ps1, r9 with WAITALL=1 -Cap 600 (g:a4, s:a4 at least), drag.ps1
-Tags m=265c12f03,s=9fb51566f, a longer warm series (r9 a4/a4w x10), then npm test + build (batch3.ps1 -Parts test).
Land if all hold. Tools: `.claude/probes/K1456/s9/` (r9.ps1 + t9.mjs, cap9.ps1, batch2.ps1, batch3.ps1).
