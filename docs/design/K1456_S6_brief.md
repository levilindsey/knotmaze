# K1456 S6: split gf's large program in two, so the cold compile halves (rp=gf)

Levi, 2026-12-08: "We've really got to fix the initial load time. Let's focus on perf this week". S5 landed
in 40ef4aae3: the first gf picture now waits for one cold compile (A_4 about 110 s, daily about 105 s,
fresh desktop profile), nearly all of it FXC on one fragment program (84 to 121 s in the page). S3 and S4
(handoffs in `docs/design/K1456_S3_brief.md` and `K1456_S4_brief.md` on branch `k1456-s3`, last commit
057a51754; tools `.claude/probes/K1456/s3/` and `s4/` there) measured offline, alone: the whole program
63.4 s; split at the layers/look boundary, the layers half 23.8 s and the look half 11.9 s (35.7 s in
series, a 44% cut; more if the halves compile side by side, though S3 saw side-by-side FXC compiles slow
each other 3 to 4 times). S4's sizing of what the split needs: the first pass writes the loop's `ink` and
`cov` as full floats plus the look's inputs (`lab`, `lkJb`, `lkSb`, `lkKb`, `lkKib`, `lkCs`); that does not
fit one RGBA32UI attachment, and a K1468 code comment says ANGLE's D3D11 link only compiled the
one-attachment layout. The cost at rest of the extra full-screen pass is unmeasured.

## This stage

1. **Feasibility first, cheap (at most 40 minutes):** the split's two halves as real programs in a
   throwaway page build: do both link on ANGLE D3D11 with the attachments the split needs (two attachments,
   or one wider one, or the inputs recomputed in the second pass, your choice), and what does the second
   pass cost at rest (gf pass time on A_4, master against split)? If the link fails or the rest cost rises
   by more than 15%, stop here and report: nothing lands.
2. **Build it** for the programs the first picture and the rest state use (the reveal's program needs its
   own split: S5's order compiles it first). You own the technique, including whether the two halves
   compile in series or side by side (measure in the page, not offline) and whether the split is used only
   until the one-program version is ready in the background.
3. Report the phone question without touching the phone: does the split change anything a GLSL-native
   driver (no FXC) would care about?

**Checks:** 0 px against master at rest on A_4 (`?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1`), L
(`?3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1`) and D_1 (`?1&tlk=border&rp=gf&gfh=1`), `PRELOAD=1`, page chrome
masked, `&phw=0`, a master against master control (S5's `px.ps1`, `batch4.ps1` in
`.claude/probes/K1456/s5/`); 0 px mid-reveal at one fixed reveal time if the tool can pin it, else a
frame capture across the reveal viewed by you; cold first gf picture on A_4 and the daily
(`?daily=1&rp=gf&gfh=1`), three fresh profiles each for master and the split, interleaved, load noted;
warm return no slower (about 1.8 s); gf pass time at rest and mid-drag on A_4 within 15% of master.

**Done:** A_4's cold first gf picture cut by at least 30% against master the same hour, the checks above,
`npm test` and `npm run build` green, every pin moved named (no golden re-frozen). Otherwise nothing
lands: report step 1's numbers, what blocked, and what a next stage would need.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1456-s6 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s6 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1456/s6/` (S5's are on master; S3/S4's via `git show k1456-s3:<path>`). Ports
5975 to 5979. No other agent is editing `src/` now.

**The perf lock goes stale at 30 minutes and another agent then takes it:** hold it for at most 25 minutes
at a time, release and re-take between batches. Never delete another owner's lock; wait inside one blocking
command.

**Keep your context small:** long output to a file, read at most 40 lines of it; `npm test` and
`npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most 60 lines; never read
a json, a log, a trace, a capture or a shader source whole. Read code ONLY through the shell; the Read tool
only on the exact file just before an Edit, and for images.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0`; every
timing and pixel-exact capture under the perf lock (`scripts/perf_lock.ps1`); a fresh `--user-data-dir` per
cold load, one build per profile (never `$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and
check the listener is your build. Kill your servers and Chromes and delete your preview build directories
and profiles under `$env:TEMP` before you stop. **Never force-remove a git worktree or recursively delete a
folder that holds a `node_modules` junction.** Commit WIP on branch `k1456-s6` at every milestone, the
first within 30 minutes, and after any compaction (`git add -f` for probe tools, never their outputs).
Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet,
mechanical work only.

## Stop rule

Stop when Done holds, when step 1 says stop, or after 2 h of wall clock, whichever first. A compaction is
not a stop: re-read this brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff`
here, commit, and report: verdict first (landable, yes or no), step 1's numbers, the change, the cold,
warm and pass-time tables, the pixel counts, pins moved, step 3, what is left; then `Ledger items` and the
handle fields.

## Handoff

2026-12-08, stopped at the 08:03 wall clock (claude session, branch k1456-s6 in
`.claude/worktrees/k1456-s6`). Builds compared: master 350d66a48, s1 882928376 (the split, compiled in
series), s2 a026474d0 (the split, two programs linked side by side; the candidate).

- Step 1 (feasibility): the split links on ANGLE D3D11, no context loss; the rest pass is level with master.
  Cold1 on A_4: split in series 54.7 s, and 42.2 s against master's 91.1 s in one run (-54%).
- The change: lplan's full programs (`{tier:null}`) in the four sets split in two (`gf_halves.ts`). Pass A runs up to
  the look and writes ink, cov, lab, lkJb and the look's other inputs to an RGBA32UI target (gfHA); pass B re-runs
  the scan, reads them by `texelFetch(uHA)`, and discards on the w = 0xffffffff sentinel. Both passes are stencil
  EQUAL 0 with KEEP; uHA is on unit 1. The compile worker links `par` programs side by side (`COMPILE_PAR` 2 in
  gf_app.ts, `__knotGfOpts.cpar`).
- Cold first gf picture (fresh profile each, interleaved; load = CPU % at the load):
  A_4: master 84.29 / 83.89 s (round 1 lost to a missing out folder), median 83.89 (load 3%); s1 59.63 / 54.34 /
  51.35, median 54.34 (-35%; r1 31%, r2 27% load); s2 48.39 / 50.53 / 55.54, median 50.53 (-40%; load 8-11%).
  Daily 1: master 84.34 / 87.72 / 86.07, median 86.07 (load 7-13%); s2 53.24 / 49.12 / 45.94, median 49.12 (-43%).
- Warm return (A_4 and daily, the same loads): master 1.71-1.79 s, s1 1.64-1.68, s2 1.59-1.69: all under 1.8 s.
- gf pass, A_4 mid-drag (k1643 drag phase, one kept profile, two rounds alternated): gpuGf mean master 15.01 /
  14.95 ms, s2 15.06 / 14.98 (+0.3%). At rest gf draws no pass on a slept knot (gpuGf absent in both builds);
  step 1's rest pass was level. Note: the compile worker was still linking the other sets during these rounds
  (fps 27-28 at rest, 6.3-6.5 in the drag in both builds).
- Pixels at rest (PRELOAD=1, phw=0, s5/px.ps1 via s6/px6.ps1; m, then m2, then the split, one profile):
  A_4 fill m-m2 0, m-split 0; L fill m-m2 0, m-split 0; D_1 border m-m2 0, m-split 0 (hash same each).
- Mid-reveal (s6/revpin.ps1, K1472 pinsheet at reveal 0.4 and 0.7 of A_4, one kept profile): NOT 0 px. The
  control m1-m2 already differs by 77,578 / 75,573 px (m2-split 78,254 / 74,345, same order): the reveal-front dust
  puffs (appear_fx) are not pinned. Viewed m2_f0 against s_f0: threads, colours and reveal state match by eye; the
  differences sit in the puffs. A 0 px reveal check needs the dust pinned (left).
- Gates: A_4 cold -40% (needs 30%), rest 0 px on 3 links, warm under 1.8 s, drag pass +0.3%, tests and build green:
  landable on the desktop numbers, with the mid-reveal check by eye only.
- Pins moved: `test/render/gf_compile.test.ts` (the order message carries `par`) and
  `test/render/gf_pulse_region.test.ts` (uHA in draw()'s uniform list, not a region input). No golden re-frozen.
  `npm test` green at a3e97342a (267 files, 3339 tests); `npm run build` exit 0.
- Step 3 (a GLSL-native driver, no FXC): nothing new it must support (highp int is in force, uHA is a highp
  usampler2D, integer targets, texelFetch and floatBitsToUint are ES 3.0 core; the program already wrote a uvec4).
  What it would care about: one more full-size RGBA32UI target (16 B/px, written and read once a frame); the depth-
  stencil kept between two passes, which a tiler stores and reloads; the scan run twice per full-program pixel;
  a compiler without FXC's superlinear cost gains less from halving while the total compile work rises; and
  par = 2 depends on the phone's compile threads. Only a Pixel pass (pass time and cold compile) can say.
- Left: the Pixel check of both; the total time to compile every split program (not measured; the drag rounds
  show the worker still linking minutes in); a decision on landing.
- Evidence: `.claude/probes/K1456/s6/` (step1.ps1, cold1.mjs, px6.ps1, drag.ps1, revpin.ps1, pxcmp.mjs; outputs
  untracked in `out/`), cold tables in `.claude/probes/K1456/s5/out/s6a4-summary.json`, `s6dy-summary.json`.
