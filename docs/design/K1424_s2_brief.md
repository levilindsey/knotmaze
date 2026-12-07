# K1424 stage 2: the gold route band at junctions in gf's border look

Stage 1 (`docs/design/K1424_s1_brief.md` and its `## Handoff`; tools and `notes.md` in
`.claude/probes/K1424/s1/`) landed an `lkRoute` fix on master (6773330b5): seed 7 and L now meet the bars.
Read both first; reuse its tools (`cap.mjs`, `analyze.py`, `dbg_patch.mjs`, `page.py`).

## Known

- Observed (coordinator, stage 1 sheets `out/an_aF/sheet0.png`): on link A_4 under `rp=gf` with the border
  look on (`gfh=1`, the tools' default), at every route junction the paper cuts a pointed WHITE WEDGE into
  the gold band's inner corner, and a black border stroke of another thread ends at the wedge. The band
  total is 12.7 % short of today's fill-look band. Unchanged by stage 1.
- Observed (stage 1's debug build that marks every `lkRoute` band pixel): no marks on A_4. Inferred, not
  tested: the route table is empty in that look, or another path draws the gold there.
- Observed on seed 7 ji0 and L (sheet 1, row 2), before and after stage 1: a dull orange-pink stripe across
  the band where a third arm's stem meets it; those pixels read arm B with no gold. Cause unknown.
- Seed 7 ji153: a sharper inner corner with a purple notch at the bend.
- A_4 with a route walked, master against stage 1: 509 px outside every junction disc differ (max 61),
  cause unknown (load noise is a guess).

## This stage, in order

1. A_4's wedge. Find what draws the gold in the border look and why the junction's inner corner goes to
   paper (print `GfRouteTable.nBands`; follow `gfHome`, `pass.lookable`, `rtSnap` in `gf_app.ts`; compare
   the same junction with no route walked: does the thread's own fill have the wedge too?). Fix it so the
   band through a junction is whole: gold from border to border, the band's own two border strokes
   continuous round the turn, no paper inside. **Never remove a thread's border; a notch is fixed by making
   the border whole.** Do not move gf's border strokes, gaps or shadows toward today's renderer.
2. The dull stripe: why arm B's samples carry no gold there; fix.
3. Seed 7 ji153's notch, if the cause is the same as 1 or 2; else report it.
4. The 509 px: two loads of the SAME build with the same walk give the size of load noise; say whether
   stage 1's change is inside it.

**Done:** on A_4 (8 route junctions) no paper pixel inside the band at any junction and band px within 3 %
of today's fill-look band; seed 7 and L not worse than now at any junction (IoU and total); no dull stripe
on any crop; with no route walked 0 px in the scene against master on A_4 and D_1; `npm test`,
`npm run build` green, no golden re-frozen (name any shader budget pin moved); gf pass time on A_4 with a
route level under the perf lock. Page `.claude/probes/K1424/s2/out/page/index.html` (untracked): per
junction, today | gf before | gf after at x4, worst first; view every sheet yourself.

## Done report

Verdict first: ready to show Levi, yes or no. The table, cause in three sentences per item, the change in
three, the page's path, what you saw on the sheets, what is left. Then `Ledger items` and handle fields.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git worktree add -b k1424-s2 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1424-s2 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1424/s2/`. Ports 5945 to 5949. No other agent edits `src/render/` now; say which
functions you changed.

**Keep your context small:** never print a tool's whole output: long output to a file, read at most 40 lines
of it; `npm test` and `npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most
60 lines; never read a json, a log or a capture whole; view composited sheets (five rows a sheet), one image
at a time. Read code ONLY through the shell; the Read tool only on the exact file just before an Edit, and
for images.

Real-time Chrome only (never `--virtual-time-budget`); wait for `__knotGf.stats.passes > 0`; every timing and
pixel-exact capture under the perf lock (`scripts/perf_lock.ps1`; never delete another owner's lock; wait
inside one blocking command); refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes and delete your
preview build directories under `$env:TEMP` before you stop. **Never `git worktree remove --force` or
`Remove-Item -Recurse` a folder that holds a `node_modules` junction.** Commit WIP at every milestone, the
first within 30 minutes, and after any compaction, with a short `.claude/probes/K1424/s2/notes.md`
(`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never edit
LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.
