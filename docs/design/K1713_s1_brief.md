# K1713 stage 1: the grey patch under the start marker (rp=gf, border look)

Levi, 2026-12-06: "Remove patch". Under `rp=gf` in the border look (`tlk=border`, or the A links with
`gfh=1`), gf shades a grey patch inside the thread under the start marker, with or without hover; today's
renderer shows none. Record: `docs/design/diag_1206_parity.md` lines 59, 102, 135, 146; pictures
`.claude/worktrees/diag-parity/.claude/probes/diag1206/parity/out/s1/crop_border_400_30_x3.png` and `_x8`
(tool `par.mjs` beside them).

Inferred there, NOT checked: the K1688 shadow of a crossing that the marker covers.

## This stage

1. Reproduce and say what draws the grey pixels, observed (a debug capture that colours by source; the
   `gapLook` background-against-shadow shot the parity notes asked for).
2. Fix by rule, not by masking this one place: the thread under the start (and finish) marker carries no
   grey patch. Levi's rules: never remove a thread's border; gaps render as shadow by default (black cut in
   high contrast): a real crossing's shadow elsewhere must not change.
3. Census: start and finish markers on A_3 to A_7, D_1, D_2, L under gf, border look and fill look: before |
   after crops at x4 on sheets; view every sheet. Whole scene outside those places: 0 px against master on
   A_4 and D_1 at rest, or every changed place shown and classed.

**Done:** no patch at any marker on the census; step 3's 0 px or a classed list; `npm test`, `npm run build`
green, no golden re-frozen (name any pin moved); gf pass time on A_4 level under the perf lock.

Links: A_n = `?<n>.FGH1HtvQeDjm6e4BII&rp=gf`, D_n = `?<n>&tlk=border&rp=gf`, L = `?3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf`;
capture tools add `&xp=off&am=instant&gfh=1`.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git worktree add -b k1713-s1 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1713-s1 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1713/`. Ports 5960 to 5964. Other agents edit `foldPair`, `lookForm` and the corner
code in `src/render/gpu_field/` (K1646) and the pulse code (K1139): keep your diff narrow and say which
functions you changed.

**Keep your context small:** never print a tool's whole output: long output to a file, read at most 40 lines
of it; `npm test` and `npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most
60 lines; never read a json, a log or a capture whole; view composited sheets, one image at a time. Read code
ONLY through the shell; the Read tool only on the exact file just before an Edit, and for images.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0`; every
timing and pixel-exact capture under the perf lock (`scripts/perf_lock.ps1`; never delete another owner's
lock; wait inside one blocking command; a phone sitting holds it for long stretches tonight); refuse a busy
port and check the listener is your build; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes and delete your preview build
directories under `$env:TEMP` before you stop. **Never force-remove a git worktree or recursively delete a
folder that holds a `node_modules` junction.** Commit WIP at every milestone, the first within 30 minutes,
and after any compaction, with notes in `.claude/probes/K1713/notes.md` (`git add -f` for probe tools, never
their outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on
sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report:
verdict first (ready to show Levi, yes or no), cause (observed apart from inferred), the change, what you saw
on the pictures with their paths, what is left; then `Ledger items` and the handle fields.
