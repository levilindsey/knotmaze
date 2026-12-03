# K1649 stage 2: the flow's sway moves into gf's shader

Performance with a look check. rp=gf, `src/render/gpu_field/`. Read first: `docs/design/K1643_perf_plan.md`,
lever 4 and section "Re-measure, 2026-12-01"; the flow lore in `.claude/rules/` (the 2026-10-10 audit's "full fix
= shader displacement, needs a gap-tracking visual A/B"); tools in `.claude/probes/K1643s12/` to `K1643s14/`.

## Levi's pick (2026-12-02)

'"move the sway into the shader" this seems like the most correct approach?' The flow keeps its full rate.

## Known

- The default design (D, flow 0.3) asleep at rest: 30-33 fps, main 100 % busy, 30-34 whole gf builds a second, all
  of it flow. With fw=0: 56 fps, 8.5-8.9 % main, 0 builds. Flow > 0 also keeps the snapshot channel shut on D.
- The risk the audit named: gaps, borders and junctions must track the displaced threads (a gap that stays put
  while its thread sways is the failure).

## This stage

1. Establish how flow displaces the geometry today (where, what function of position and time) and what gf's
   build recomputes because of it.
2. Build the same displacement in gf's pass so a flow frame needs no build: the threads, their borders, gaps,
   junction shapes, markers and trail move together. You own the technique. If an exact match to today's sway is
   not possible, say what differs and by how much (px, at flow 0.3 and at the slider's maximum).
3. Looks, for Levi (the bar is today's flow on master, same clock): a page with before and after at three fixed
   flow clocks on D, at x1 and at x4 on four places (a crossing gap, a junction, a tight turn, a border fade),
   plus the per-pixel difference counts; view every row yourself. A short screen recording pair if your tools
   make one cheaply.
4. **Done:** with flow 0, 0 px against master on D, L and A (`.claude/probes/K1650/exact.mjs` or its recipe);
   D at rest under the perf lock: builds a second and main busy % within 10 points of fw=0, fps up, master-master
   control; a drag and a move on D still correct (gap window follows); `npm test`, `npm run build` green. This
   stage lands only after Levi has seen the page: report "ready to show", never "ready to land".

## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the changed
places with counts, the page's path, tests, what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1649-s2` (`git worktree add -b k1649-s2 <path> origin/master`); `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1649/s2/`. Other agents run now in `src/render/gpu_field/gf_look.ts` (K1604 s17) and elsewhere under `src/render/gpu_field/`: stay in your files and say which you changed. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; do exactness work first and timings in few,
short batches); ports 5865 to 5869; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**The disk is nearly full (about 6 GB free): capture only the mazes listed, keep one before and one after set,
and delete your own preview build directories under `$env:TEMP` when done.**
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1649/s2/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only. Do not move gf's border strokes
toward the old renderer's, and do not use the old renderer's strokes as a bar.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.
