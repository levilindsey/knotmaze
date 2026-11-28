# K1604 stage 11: port the inherited windows to the renderer (rp=gf), with Levi's chosen end

Read first: `K1604_s10_brief.md` with its `## Handoff (stage 10)` on branch `k1604-s10` (4e11b1b30; your base:
the bake and the mirror in `.claude/probes/K1604/s10/`, the port list in the handoff). Pages, read only:
`...\worktrees\k1604-s10\.claude\probes\K1604\s10\out\pages\rows_1.png`, `taper_choice.png`, `par_1.png`.

## Decided (Levi, 2026-11-28)

Shown `taper_choice.png` (today | exact mock-up | sharp fade | soft fade at the crossing angle), Levi chose
**column 4**: the soft fade at the crossing angle (stage 10's variant `inh`), at shallow arms too. That
variant is the target look: the renderer must reproduce the mirror's `inh` output, not improve on it.

## This stage

Port stage 10's `inh` to `src/render/gpu_field/`, following the handoff's port list:
1. Bake the inherited entries on the CPU beside the gap table (over id, side, window fade, gap index, shape,
   crossing angle), flagged per arc so only flagged arcs pay the extra fetch. Two slots per point; say what
   happens at the few points needing three (A_4, A_d) and show one of them.
2. `lkGap` reads them: a piece is cut by the slot's own over or a named inherited over, fading at the stored
   crossing angle.
3. **Do not delete or change anything else in this stage** unless the port needs it: the depth-only path,
   the fringe fallback and the "second far term" are in scope only as far as the mirror's `inh` used them.
   Away from flagged arcs the frame must be pixel-identical to master (prove it: changed pixels outside
   1.5 world of a flagged arc = 0 on A_3, A_4, A_6).

Binding: never remove a thread's border outside a gap (r3 stays 0); the under pass keeps its width and
heading; tight turns keep today's ball (K1572); K1627's specks stay gone; knot mode and the golden snapshots
stay byte-identical.

## Done

1. Renderer against mirror: real captures of A_3, A_4, A_6 with the port, differenced against the mirror's
   `inh` images; state the pixel difference and explain any above a few px per maze.
2. Checker (`chk9.py`) on real captures: master | mirror inh | port, A_3, A_4, A_6; port within noise of
   the mirror (r2 near 715, r3 0, r4l near 12, r4s near 139).
3. Tests: bake counts pinned on fixtures, the nothing-changes-off-flagged-arcs pin, existing
   `gf_gap` / `gf_look` / `gf_corner_self` tests green; full `npm test` and `npm run build` green.
4. Frame cost: one measurement under the perf lock, master against port, same maze (A_4), labelled.
5. For Levi, pages `master | port` from real captures, medium then close zoom centred on changed pixels,
   under 7000 px tall, viewed by you: his nine rows; the 12 largest changes elsewhere; the six new fails
   stage 10 listed. Report honestly every place that looks worse than master.

## How to work

`Get-Date` first. PowerShell. New worktree `...\worktrees\k1604-s11`, branch `k1604-s11`, from
`origin/master`; bring tools with `git checkout k1604-s10 -- .claude/probes/K1604` (never merge that branch);
copy stage 10's untracked outputs you need into your own probe folder. `node_modules` as a directory junction
to the main checkout's (never `npm install`). Write only inside your worktree. Read code through the shell;
the Read tool only just before an Edit, and for images. Captures with `scripts/diag_screenshot.mjs` style
real-time Chrome (no `--virtual-time-budget`), under the perf lock (`scripts/perf_lock.ps1`; read a lock
before touching it, never delete another owner's), ports 5695 to 5699; refuse a busy port and check the
listener is your build; kill your servers and probe processes before you stop. Commit WIP at every milestone,
the first within 30 minutes (`git add -f` for probe tools, never their outputs). Never push, never bare
`git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when every Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read
this brief and `git log`. Order of value if time runs short: the port and Done 1 on A_3, then tests, then
pages, then frame cost. On stopping: commit WIP, append `## Handoff (stage 11)` here, commit, and report:
verdict first (does the renderer match the mirror, is it ready to land: yes or no), the table, page paths, a
`Ledger items` list and the handle fields.

## Handoff (stage 11)

Agent run 09:04-~10:45 (2026-11-28), branch k1604-s11. The port: 40351ea8d (tables.ts inputs, gf_look.ts lkGap:
lkInhAt, lkGwSlot, the `!iF` gates), 2c75c2ae8 (gf_inherit.ts bake + pack, gf_pass.ts `uGi`, gf_app.ts gwSnap
wiring; the capture ref), 12778e5bf (test/render/gf_inherit.test.ts, capture scripts), then probe tools. Probe
dir `.claude/probes/K1604/s11/` (outputs in out/, untracked).

**Verdict: the renderer matches the mirror within noise; NOT ready to land.** Two costs block it (below): the
port's tier programs never link, and the bake on main per build triples gwMs.

Done 1 (port vs master off-arc, port vs mirror):
| | A_3 | A_4 | A_6 | A_5 | A_a | A_d |
|---|---|---|---|---|---|---|
| port vs master, changed px outside 1.5 world of a flagged arc | 0 | 0 | 0 | 0 | 0 | 0 |
| port vs mirror inh, near-arc px > 6 levels | 254 | 477 | 439 | 441 | 401 | 548 |
| port vs mirror inh, off-arc px > 6 levels | 21 | 9 | 15 | 51 | 11 | 43 |
Off-arc: the mirror applies the depth-only and FR paths everywhere; the port only on flagged arcs (by design).
Near-arc: scattered, at most 26 px per 40 px cell, against the mirror's own fidelity of meanAbs 2.24. Bake counts
equal the mirror's on every maze; gap texels changed apart from the flags: 0 (`bake11.mts`).

Done 2 (checker; fails, r2, r2f, r3, r4l, r4s):
| | A_3+A_4+A_6 | A_5+A_a+A_d |
|---|---|---|
| master | 132, 1445, 0, 0, 9, 153 | 133, 1557, 0, 0, 8, 160 |
| mirror inh | 95, 715, 154, 0, 12, 139 | 95, 743, 157, 0, 26, 199 |
| port | 96, 719, 156, 0, 14, 151 | 98, 745, 153, 0, 27, 216 |

Done 3: gf_inherit.test.ts (6 tests: fixture counts j_cross / j_hook_cross [7,7,1,1,0,0,0], seven fixtures all 0;
the off-arc pin: every texel but the flagged w unchanged; header and slots; gi 0 when nothing inherits; the shader
gates). npm test 254 files / 3239 tests pass; build exit 0. Knot mode and golden snapshots unchanged (suite).

Three-over points: two slots per border, so a vertex under three overs splits 1 + 2 over its borders; 0 dropped
on all six mazes. A_4: 27 such vertices (chain 19 at 1506,1240: over 6 left, 39 and 54 right), A_d: 50 (chains
12, 24). Both read as clean soft fades, the same in mirror and port (`pages/three_A4_1.png`).

Done 4, frame cost (A_4 perf link, desktop, warmed profiles, perf lock 09:56-10:05, rest + REDRAW=1, SEC 10,
runs M P M P; `perf11.ps1`, out/perf11_*.json): frameP50 (first draw to readPixels) master 21.1 / 20.5 ms, port
23.1 / 23.0 (+2.3 ms); intervalP50 master 61.4 / 52.7, port 120.8 / 89.6; frames drawn 165 / 182 vs 91 / 106.
NOT a like-for-like shader comparison: the port drew every pixel with the full program (below).
- OBSERVED (gwms11.mjs, lock 10:09-10:14): main's per-build gap-table time `stats.gwMs` p50 master 19.0-19.1 ms,
  port 54.2-65.7 ms; builds drawn in 30 s 908 / 903 vs 427 / 431. The bake (gfInheritGw) runs on main in
  install() per build (Node: 38.8 ms A_4, 28.2 ms A_d) and returns a new array (73,728 texels vs 26,624), so the
  gwPool reuse is lost. Inferred: this halves the build rate and explains the interval doubling.
- OBSERVED (gwms11.mjs, k11src.mjs, lock 10:11-10:27): in the port the compile worker links source 0 (full look
  program) and then sits on source 2 (the look tier "3/2", 106,047 chars) for the whole load: 150 s, no context
  loss; compileIssued stays 1 (master: 12 of 12 linked by 3.2 s, warm). A direct link of that source on a fresh
  context in the page (k11src.mjs, LINK=1, lock 10:23-10:28) succeeded after 249 s: a cold compile, not a hang. Master's same source differs only by the inh text (71 lines added, 4 removed,
  the same diff as the full program, which does link). No load lasts that long, so the tier programs never reach the cache and gf draws with the full program alone; on the
  Pixel the tier is what keeps the pass in budget. Inferred: the inh text makes the tier's cold compile several
  times master's (K1456 measured whole cold visits at 55-123 s; master's single tier was not timed cold). Cause not
  isolated (candidates: FXC unrolling lkInhAt's slot loops, or the new `j < np` scan, inside the tier).

Done 5, pages (out/pages/, each viewed, all under 7000 px): rows_1-2 (Levi's nine rows), diff_1-3 (the 12 largest
changes elsewhere), newfail_1-2 (stage 10's six new fails), mirport_1-5 (master | mirror | port), new5ad_1-3 and
ponly5ad_1 (A_5, A_a, A_d), three_A4_1.

Worse than master (all inh's own look, the same in mirror and port): A_4 x301 fleck; A_6 x42 hairline;
fade-then-solid at A_4 x106, A_3 x348, A_4 x61, A_3 x298; A_6 x151 sliver; A_4 x314 patch; A_a x142, x144 grey
crescents; A_5 x44 broken sliver with specks; A_5 x17, x286 dashed hairline; A_d x352 faded notch; A_d x307 grey
sliver; A_d x246 a 1 px diagonal of pinholes at 1748-1752, 593-597 (master 20, mirror 113 / 229 / 235, port 83 /
239 / 234: the checker flagged it on the port only, but the mirror lightens it too; mirror label "no label (AA
fringe): lkFringe"). Port-only checker fails A_5 x166, A_d x307, x333, x352 look the same in the mirror (edge
noise).

Next: (1) cut the tier's cold compile (time master's tier cold as the control with k11src.mjs, then bisect the inh text
in it; or leave the inh code out of the tier and route flagged-arc pixels to the full program); (2) move the bake
off main (into the gf build worker) and pool its array; re-measure gwMs and frame cost with the tiers linked;
(3) Levi's look call on the worse-than-master list; then land.
