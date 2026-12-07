# K1646 stage 3: the spike on A_4 at (1838,661)

Levi, 2026-12-06: "Spike again" (a third stage, named by him). Under rp=gf on link A_4
(`?4.FGH1HtvQeDjm6e4BII&rp=gf`, the tools add `&xp=off&am=instant&gfh=1`), at capture pixel (1838,661) a
black border runs out into a thin pointed spike past the tip of a small hole. Two stages did not move it.
Picture: `.claude/worktrees/k1646-s2/.claude/probes/K1646/s2/out/spike.png`.

## Known (`.claude/probes/K1646/s2/notes.md`, section "Spike"; tools `.claude/probes/K1646/s2/` on master)

- Observed: the geometry is the same as A_3's clean Vs: the band's inner offset (d = h - W) has its corner
  W / sin(a/2) past the hole's tip X, a mitre.
- Stage 1's angle and mitre-length gates overlap between the spike and the clean Vs (sin b 0.335 to 0.453
  against 0.38 to 0.50), so a threshold on either cannot tell them apart.
- Stage 2 did not retry it in src.
- On master since: the specks fix (4b78d1c23, `solveGfCorners` in `src/render/gpu_field/tables.ts`) and the
  nick fix (f338118d4, `lookForm` in `gf_look.ts`).

## Levi's rules for this place

Never remove a thread's border: a stray mark is fixed by making the border whole and well-shaped. The jag's
border rounds the corner. Never trade a hook for a point. Tight turns keep today's ball (K1572). Do not move
gf's border strokes toward today's renderer.

## This stage

1. Say what the spike IS, observed: which corner record or stroke draws the pixels past the tip (a debug
   capture that colours by source), and what differs between it and the clean Vs on A_3 other than the two
   overlapping gates (third thread near, which arms, a retry corner, a stem end).
2. Fix it by a rule on that difference, so the border ends in a rounded or mitre-limited corner at the tip
   and stays whole. No threshold tuned to this one place.
3. Census on the ten mazes (A_3 to A_7, A_a, A_c, A_d, D_1, L; `cls.py` and the capture tools): every place
   the rule changes, classed and counted; a sheet of every changed place when there are 40 or fewer, else
   the 40 largest and a random 40. View every sheet yourself. A changed place that loses border ink where
   no spike was is a miss: report it, do not land past it.

**Done:** the spike is gone at (1838,661) with its border whole; the census shows only spikes of the same
kind changed (or nothing else); `npm test`, `npm run build` green, no golden re-frozen (name any pin moved);
table build time and gf pass time on A_4 level under the perf lock. Before and after crops of the place at
x8 in `.claude/probes/K1646/s3/out/` (untracked).

Two stages already failed here: if step 1 shows no difference a rule can stand on, stop and report that
with the picture rather than tuning.

## Done report

Verdict first: ready to show Levi, yes or no. What the spike is, the rule, the census table, what you saw on
the sheets, paths of the before and after crops, what is left. Then `Ledger items` and the handle fields.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git worktree add -b k1646-s3 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1646-s3 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1646/s3/`. Ports 5955 to 5959. Another agent (K1424) edits `lkRoute`, `lkMat` and
the route table in `gf_look.ts` and `GfRouteTable`: stay out of those functions; say which you changed.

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
first within 30 minutes, and after any compaction, with notes in `.claude/probes/K1646/s3/notes.md`
(`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never edit
LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.
