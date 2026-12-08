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

## Handoff

(K1646 s3 agent, 2026-12-06 22:20; stopped with Done met: ready to show Levi. Branch `k1646-s3`, worktree
`.claude/worktrees/k1646-s3`; notes, tools and untracked outputs in `.claude/probes/K1646/s3/`.)

**What the spike is (observed, mirror and GPU agree).** Every ink pixel there is chain 40's own band (no corner
record nearby). Chain 40 makes a hairpin round the small hole; the s27 piece split cuts it by the sigma window
(|ds| 1.27 > sigma 1.257): the right leg's run past the window (segs 948-949) is a second piece of the same chain
and surface, and its tube buries part of the first piece's mitre (the paper notch at 1837-1839, 664-666) while
the mitre's far end, still one piece, stands as the thin spike up to y 660. A_3's clean Vs fold inside ONE piece,
so their mitres stand whole. The difference a rule stands on: the fold is split by sigma, not by geometry.

**The rule (foldPair).** In the s27 piece-face loop, where the burying piece m is a piece of j's own chain,
contiguous with it (segment arc ranges within sigma, integer laps on closed chains) and the pixel sits in the
corner of the fold they make (foldCorner: the hole tip X by Newton from p, p within the mitre length
W / cos(phi) + aa of X), m buries j's band only by its fill (`ss(W - aa, W + aa, h - pd[m])`), as one piece would.
It only lowers burial, so it only adds ink. Changed functions: `eval.ts` static `K1646` (env GF_K1646=0 turns it
off), `footNear`, `foldCorner`, `foldPair`, the s27 line in `layers()`; `gf_glsl.ts` `footNear`, `foldCorner`,
`arcAt`, `foldPair`, the s27 line in `layers()` and in `KO_PIECES`, and `ZB_LOOPS[0]`'s regex (zb's P0 bound
stays exact: the line only lowers burial). Nothing in lkRoute, lkMat, the route table or GfRouteTable.

**Results.** The notch is filled and the corner is one whole pointed mitre to the spike's old tip (about 2.3 W
past the hole tip, under SVG's default mitre limit 4), both borders whole: the same kind of mitre A_3's clean Vs
draw. Census (10 mazes, pinned hashes, 0 context losses): 8 px at 1 place (A_4, the spike), 0 px on the other
nine. npm test green (264 files), npm run build green. Pins moved: `gf_home_glsl.test.ts`'s two source pins
(app 461bd8c8, probe 440371b5), shader text only; no golden re-frozen. Timing (perf lock): gf pass p50 +0.06 ms
(7.99 -> 8.05, 0.75%, every pair), means level; table build level.

**Crops (untracked):** `out/spike_before_x8.png`, `out/spike_after_x8.png`, `out/spike_x8.png` (the census sheet:
before, after, diff), `out/spike_vs_cleanV_x8.png` (before | after | A_3's clean V at (1696,231)).

**Left.** A look question for Levi: the tip is a pointed mitre like the maze's other clean Vs, not a round. A
round tip has no threshold-free gate (the spike's arc gap at X is 1.13 against a clean V's ~1.22; mirror picture
`out/mir_spike.png`). Not measured on the Pixel (one extra line in the s27 loop of every program).
