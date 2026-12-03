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

## Handoff

(2026-12-02, 13:31, claude agent; branch `k1649-s2`, worktree `.claude/worktrees/k1649-s2`, based on 1d5a98816.)
Done holds; ready to show, not to land. The flow's sway moves into gf's shader: `gf_flow.ts` ports the
renderer's seeded simplex sway to GLSL (`gfFlowWarp`, an inverse warp: one fixed-point and two Newton steps solve
q + d(q) = p), gf main warps `p` before everything else, and `gf_app.ts` turns it on per frame
(`r.flowInShader`: flow on, no pluck, no spline bend, no reveal FX; `__knotGfOpts.sflow = false` bakes the sway
live, master's way). The renderer keeps the samples unswayed while it is on (`flowBaked`), picks and markers
add or invert the sway, and `frame_loop.ts` skips `rr.update()` on a flow-only frame.
Measured (perf lock, same frozen state, `.claude/probes/K1649/s2/notes.md`): fw=0 0 px vs master on D, L, A;
master vs master 0 px; branch with the sway baked live 0 px. Flow on, D 0.3: 111,068-113,409 px differ (edge
rings, crossing-band edges about 1 px; 601 px over 96 levels); D 1.0: 170,527-174,785 px. Two causes: widths
breathe through the warp's Jacobian (about 0.3 px rms / 1.2 px max per edge at 0.3, 1 / 4 px at 1.0), and paint
placed by arc slides up to about 2 px along a run (master measures arc on the swayed spline, the branch on the
resting one). D at rest: master 52.1 / 52.0 fps, main 87.1 / 88.4 %, 36 builds/s; branch 55.4 / 55.4 fps,
main 9.9 / 10.0 %, 0-0.1 builds/s; fw=0 55.5 fps, 8.4 %. GPU stays: a whole-frame pass 31 times a second,
about 15 ms each (484 ms/s against master's 555). Drag and move correct; after a move on vs off live 112,081 px,
on vs on again 0 px, markers 0 px apart.
Page: `.claude/probes/K1649/s2/out/pages/index.html` (output, untracked; rebuild with
`node .claude/probes/K1649/s2/ppage.mjs <s2>/out/flow <s2>/out/pages <s2>/places.json <s2>/out/drag <s2>/out/look`).
Tools: pflow.ps1/.mjs (exactness), ptime.ps1 (rest timings via K1643s12), pdrag.mjs (pick, drag, move A/B),
pcrop.mjs, ppage.mjs, qbatch.ps1. Servers stopped, preview builds and profiles deleted; the worktree's
`node_modules` is a junction to the main checkout's (`.Delete()` it before removing the worktree).
Next: Levi views the page; on his yes, land (squash or cherry-pick onto master, re-run `npm test` and
`npm run build`). Left: the width breathing (an exact fix needs a per-pixel distance correction in gf main
and the look, or displacing the samples in the shader), the along-run paint slide, the flow's GPU cost, the
reveal FX particles (still bake), and fabric.update's per-tick cost.
