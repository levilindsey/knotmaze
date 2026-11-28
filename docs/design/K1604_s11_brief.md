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
