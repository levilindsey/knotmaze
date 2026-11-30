# K1635 stage 1: the soft fade's two leftover faults (rp=gf)

Read first: `K1604_s16_brief.md` with its handoff (the taper flag `mc`, the approved places) and the lore
entry THE TAPER FLAG in `.claude/rules/render-gpu-field.md`.

## Levi

He chose the gradual fade (2026-11-28: "In all cases, the right column seems better"). Two faults of it were
seen in real captures and are his named kind (borders at junctions and crossings): (a) a border fades out and
then returns solid a little further on; (b) a grey dashed hairline is left where a wedge was. Binding looks:
never remove a thread's border; never trade a hook for a point; the under pass keeps its width and heading;
tight turns keep today's ball; the old renderer is not a bar.

## Known

Seen on the Nov 28 build (k1604-s11 worktree, `.claude/probes/K1604/s11/out/pages/diff_1.png`,
`newfail_1.png`, untracked): (a) A_4 x106, A_3 x298, A_4 x61, A_3 x348; (b) A_6 x42, A_5 x17, x286. The mazes
moved on 2026-11-29 (K1636, K1626) and K1632 (f8699df0d) lengthened key windows at crossings beside arm
ends, so some may be gone: `pwsh scripts/preview.ps1 -Port <p> -Ref a547b40e0^` serves the old mazes.

## This stage

1. A numeric finder for each fault on real captures (say what it counts; the existing checker does not see
   grey feathers): (a) along one border, ink that drops below half and returns to full within 1.5 thread
   widths with no crossing gap there; (b) isolated ink of 1 to 2 px width, grey, longer than 4 px, off every
   border. Count on today's master: A_3, A_4, A_5, A_6. Check ten of each by eye.
2. The cause at the three clearest of each, observed (switch terms off or dump the field).
3. Fix in `src/render/gpu_field/`. You own the technique; a general rule only. No `discard` inside a
   value-returning GLSL function; the bake stays split. If a fault has under three real places in all, say so
   and leave it.
4. **Done:** each finder's count down by at least half per maze, none worse; stage 16's approved places keep
   their pixels (0 px over 6 levels within 60 px, where they still exist) and 0 px against master away from
   the found places (floor first: master against master); `gwMs` p50 and builds per 30 s on A_4 within 3% of
   master; `npm test`, `npm run build` green; pages viewed by you, `master | stage 1`, x3 and x8: one page
   for Levi of at most 4 rows (the clearest of each fault, plus any place that got worse), further pages for
   the rest, a one-line reading each.
## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1635-s1`,
branch `k1635-s1`, from `origin/master`; `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1635/`. Other agents are
working tonight: K1637 in `src/core/`, a Muse run in `src/physics/`, a capture-only agent. Hands off their areas. Read code through the shell in line ranges and write long
outputs to files (print only the lines you need); the Read tool only just before an Edit, and for images.
Real-time Chrome only (never `--virtual-time-budget`); every timing under the perf lock
(`scripts/perf_lock.ps1`; expect to wait inside the call; never delete another owner's), ports 5780 to 5784;
refuse a busy port and check the listener is your build; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); leave any Chrome or server that is not yours alone; kill yours before
you stop. Commit WIP at every milestone, the first within 30 minutes, and after any compaction (`git add -f`
for probe tools, never their outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch
the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read
this brief and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and give the Done report:
verdict first (ready to land, yes or no), cause, rule, tables, absolute page paths with a one-line reading
each, numbers, tests, what is left, a `Ledger items` list and the handle fields.

## Handoff

Stopped 2026-11-30 ~02:00 (started 00:40), before the fix step: not ready to land. No `src/` change.

**Tools** (`.claude/probes/K1635/`; outputs in its untracked `out/`): `find.py` (finders a and b),
`cmp.py` (a run against a base at the base's hits), `pair.py`, `page.py` (master | run at x3 and x8),
`dist.py` (centreline distances of grey pixels), `rows.mts` (baked inherited rows near points), `ovl.py`,
`sheet.py`, `run.ps1` / `cap.ps1` (K1627's runner, `-Then tag:patch.json`), and the term switches
`p_noinh` (p1, the K1604 inherited window off: `lkInhAt` not called), `p_nofar` (p2), `p_notaper` (p3),
`p_nonear` (p4), `p_fr0` (p5, lkFringe ink 0), `p_frnogap`, `p_ownink0` (p7, the label site's `lab = own`
through-corner path drawn with no ink). Captures: `out/m1` master 2a0bb5907, `out/m2` master again
(0 px against m1), `out/p1` A_3..A_6, `out/p2`, `out/p3` A_3.

**Counts** (finder a | finder b | the recount's item3 smudges), master m1 -> p1 (window off):
A_3 2|1|6 -> 1|1|1; A_4 4|0|21 -> 3|0|1; A_5 1|4|14 -> 0|0|2; A_6 3|0|10 -> 2|0|2.

**Fault (a)**: no real place on A_3..A_6. Every hit is a stub end's approved fade or cap, antialiasing at a
hook, or the inherited window's cross-width grade (A_3 1488,940; A_4 1868,915; A_5 1926,1072; A_6 1329,901,
all gone with p1). None is a border that drops below half and comes back to full. Under three places: left.

**Fault (b) and the recount's smudges are one term**: the K1604 inherited window (`gf_inherit.ts` rows,
`lkInhAt` in `lkGap`). Where the end chain beside a crossing keeps a wide piece, its grade across the width
reads as a gradient strip (the recount's smudge); where it keeps only a narrow wedge, the grade leaves a grey
line where the wedge was (A_5 1186,505 and 974,1215). p1 removes 45 of the 51 smudges and all four A_5
finder-b hits; the wedges come back as hard, ragged black blocks. Two places are not this term:
A_3 1762,971 (unchanged by p1, p2, p3; 46 px from j143, where c74 ends on c66) and A_6 2138,1651 (a ~5 px
spur at a faded hook tip, unchanged by p1).

**Next**: (1) p7 and p5 on A_3 under the perf lock, to test whether A_3's line is through-corner ink
labelled `own` (the label site sets `lkKb = BIG` there, so no gap cut applies) or an uncut fringe;
(2) a rule for the inherited window on a narrow wedge (candidate, untested: where E's ink beside the cut is
narrower than the grade width `uLkF * max(sinT, 0.2)`, cut it whole instead of grading it), run against
p1's wedge places and the 51 smudges, then the Done bar. Pages: `out/v/page1_levi.png` (4 rows),
`page2_a_hits.png`, `page3_rest.png`, `page4_rest.png`.

**Process**: p1 A_4..A_6 and p2/p3 ran without the perf lock after K1538 took it at 01:34 (pixel captures
only, no timings; the capture logs report `lost 0`). The coordinator flagged a `git worktree remove --force`
at 00:51 that followed a preview's node_modules junction; afterwards previews were removed junction-first.
