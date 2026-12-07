# K1424 stage 3: make stage 2's route-band fix landable (pass time), then the corner

Continue branch `k1424-s2` (worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1424-s2`, last
commit 6621aa6e8; fixes a60879da0 and e9112a3ed). Read `docs/design/K1424_s2_brief.md` there (its `## Handoff`)
and `.claude/probes/K1424/s2/notes.md` first; reuse its tools (`time_ab.ps1`, `outside.py`, `lossmap.py`, the
capture and sheet tools).

Stage 2 fixed the cause of the paper wedges and the dull stripes (raw against kept sample indices). The
coordinator viewed its sheets: the wedges are gone on A_4 except ji109, the stripes are gone on seed 7 and L.
It did not land because the gf pass on A_4 with a route rose from p50 7.64 / 7.71 ms to 9.01 (mean 11.48 to
11.94, p95 19.7 to 18.9), not attributed between its two commits.

## This stage, in order

1. **Pass time.** Under the perf lock, A B A B: master, a60879da0 alone, branch HEAD. Attribute the rise. If
   it is e9112a3ed's per-arm two-fetch extension check in `lkMat`, compute the offset on the CPU and store it
   in the table (the unused `H5.y` / `H5.z`, or wherever fits). Bar: p50 and mean within the A-A spread of
   master's, with a route walked AND with none (A_4, gf, border look).
   **When this bar holds and stage 2's results still hold (re-shoot the three walks), commit and say so in
   your notes at once: that commit is landable on its own.**
2. **Then the corner**, as far as the cap allows, each as its own commit:
   a. ji109's paper notch on the outer side of the turn.
   b. Observed by the coordinator on stage 2's A_4 sheets: at some junctions the band's outer side meets the
      paper with NO black border stroke (a pale edge, e.g. sheet0 row 3, sheet1 row 3). The band is a
      thread: its border must run whole round the turn. Never remove a border; fix a notch by making the
      border whole. Do not move gf's strokes toward today's renderer.
   c. The 8 % shortfall beside the turn and the stem-colour notch at seed 7 151 to 153 and 159: report cause;
      fix only if it falls out of a or b.

**Done:** step 1's bar; seed 7, L and A_4 not worse than stage 2 at any junction; with no route walked 0 px
in the scene against master on A_4 and D_1; `npm test`, `npm run build` green, no golden re-frozen (name any
budget pin moved). Page `.claude/probes/K1424/s3/out/page/index.html` (untracked), today | master | after at
x4, worst first; view every sheet yourself.

## Done report

Verdict first: landable, yes or no, and at which commit. The timing table, what changed, what you saw on
the sheets, what is left. Then `Ledger items` and the handle fields.

## How to work

`Get-Date` first. PowerShell. Work ONLY in the worktree above (`git status` must be clean; do not rebase
it). Probe tools in `.claude/probes/K1424/s3/`. Ports 5950 to 5954. No other agent edits `src/render/` now.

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
first within 30 minutes, and after any compaction, with notes in `.claude/probes/K1424/s3/notes.md`
(`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never edit
LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds and step 2 is finished, or after 2 h of wall clock, whichever first. A compaction is
not a stop: re-read this brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here
(copy this file into your branch first), commit, and report as under Done report.

## Handoff

Stopped 2026-12-06 21:24 at the 2 h cap (started 19:31). Branch k1424-s2, worktree
`.claude/worktrees/k1424-s2`. Notes: `.claude/probes/K1424/s3/notes.md`. Commits, oldest first:

- cf5261b95 step 1: lkMat reads kept samples directly (no per-arm extension fetches). 0 px against stage 2
  on s7, A_4, L, A_4f; pass time level with master (t1, t2); rest 0 px. **Landable on its own.**
- 317d08e7b (b) the band's own border stroke and edge fade round the turn.
- d7c9c01bd (a) within the turn, an arm pixel outside the band's tube loses the arm's gold (H5.y = turn arc d).
- d29c8e989 (b) a disc arm's mouth under the tube past the fan disc joins the band.
- 0fe1b61d0 (b) no band stroke inside the turn's sector (the inner wedge).
- 324172ba8 (b) no band stroke on the band polyline's end cap (b4 drew one across the gold at A_4 ji108).
  Checked at 324172ba8: A_4 better than stage 2 (borders whole on the outer sides; ji108's stroke and
  glint gone), s7 0 px in the scene, rest 0 px on A_4 and D_1, t3 level with master, npm test and build
  green, no golden or budget pin moved. **Not done: L quietly** (its capture ran under npm test load).

Left:
1. Re-shoot L at 324172ba8 under the lock (batch_m.ps1 -Mazes L) and pxdiff against `fix`: 0 px outside
   the bands, the band edges viewed. If clean, cf5261b95..324172ba8 lands as one.
2. (a) ji109's wedge: its pixels are labelled with a chain that is none of the disc's arms and sit in a
   NEIGHBOURING disc's fan (debug colours, `out/z/A4f_ji109_dbg*.png`), so the gate rejects them and the
   gold stops on a hard vertical edge. Decide whether gold may cover another disc's fan under the tube.
3. (c) causes (no fix): the 8 % shortfall is the tube (half-width uH round the polyline) against today's
   fill to the junction's outer outline; s7 151-153 / 159's stem notch is the third arm's pixels between
   the tube's inner edge and the outline keeping their colour (same family as 2).
