# K1424 stage 1: the gold route bands at junctions under rp=gf

The default gate's first open check (K1708). Today's renderer draws the walked route as a gold band that
turns through each junction (K81, `src/render/junction_routes.ts`). Under rp=gf the band at junctions does
not match: Muse run 26C baked fan membership and landed bands on it (e820cadd) but missed its bars.

## Known (ledger K1424; Handoff 26C in `docs/design/K1464_muse_batch26.md`; tools `.claude/probes/K1414/`)

- Seed 7 walk: gf band 721 px against today's 747, IoU 0.366 against the 0.7 bar; every junction failed.
- Crops then (today | gf before | gf 26C): ji80 closer to today's; ji156 unchanged, a hard seam breaks the
  band; ji0 and ji157 show a new dull patch on the band.
- 26C's inference, not checked: off the route gf reads its nearer arm only, where today's renderer blends
  the two bracketing arms by angle (`lkRoute` in `src/render/gpu_field/gf_look.ts`).
- Both renderers changed a lot since (shadow gaps, twist rule, jag, light-on pulses landed today): re-measure
  before believing any of the above.

## This stage

1. Re-measure on today's master: the 26C walk on seed 7 and one walk each on A_4 and L (pulses pinned or
   `pr=0`, `&snd=none`, `am=instant`), per junction on the route: band px in each renderer, IoU of the gold
   band, and a crop triple at x4 (today | gf). A table and a sheet of the worst ten.
2. Cause per failing kind, observed from the scene and a debug capture, apart from what is inferred.
3. Fix in gf so the band through a junction matches today's band: the bar is today's route band (which arms
   it joins, its corner, its width), not today's border strokes. Do not move gf's border strokes, gaps or
   shadows toward today's renderer.
4. Every place the fix changes with no route walked must be 0 px (A_4, L, D_1 at rest, gf, against master).

**Done:** IoU at least 0.7 at every route junction on the three walks and the total band px within 3 % of
today's; step 4 holds; no dull patch or hard seam on any crop (view every crop sheet yourself); `npm test`,
`npm run build` green with no golden re-frozen (name any shader budget pin the change moves); gf pass time on
A_4 with a route walked level against master under the perf lock. A page
`.claude/probes/K1424/s1/out/page/index.html` (untracked): per junction, today | gf before | gf after at x4,
worst first.

## Done report

Verdict first: ready to show Levi, yes or no. The table (before and after IoU per walk: min, median, count
under 0.7), cause in three sentences, the change in three, the page's path, what you saw on the sheets, what
is left. Then `Ledger items` and the handle fields.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree before anything else:**
`git worktree add -b k1424-s1 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1424-s1 origin/master`,
then work ONLY there (not in the folder you start in); `node_modules` as a directory junction to the main
checkout's (never `npm install`). Probe tools in `.claude/probes/K1424/s1/`. Ports 5940 to 5944. No other
agent edits `src/render/` now; one line of `lookForm` in `gf_look.ts` (K1646's corner cap, branch `k1646-s2`
commit 34061c361) may land later: keep your diff narrow and say which functions you changed.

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
first within 30 minutes, and after any compaction, with a short `.claude/probes/K1424/s1/notes.md`
(`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never edit
LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.
