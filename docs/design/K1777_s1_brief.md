# K1777 stage 1: the cold load must not freeze the page where programs compile one at a time (the Pixel)

Measured on the Pixel, build 4596d50 (`docs/design/K1740_round2_brief.md`, Handoff round 2; read it first):
cold A_4 draws gf's first pass at 1.9-2.6 s, then NO frame for 14-26 s: one blocking `getProgramParameter`
on Pixi's batch program (`batch-vertex` / `batch-fragment`) inside a requestAnimationFrame callback; loader
gone 16-29 s. The phone has no KHR_parallel_shader_compile and no gf compile worker, so gf's 12 programs
compile on the main context; 2 of 12 were ready at the first pass. Inferred, NOT shown: the batch program's
status query waits behind gf's ten queued compiles in the GPU process.

## This stage

1. Reproduce on the desktop: the page's `nokhr` switch (`gfx=nokhr`, see `gf_pass.ts` / `gf_app.ts`) with
   a cold shader cache (the K1456 kits: `.claude/probes/K1456/s21/`, `s22/cold22.mjs`). Show from a trace
   what the blocking call waits on (which programs were issued before it, when each finished). If the
   desktop does not reproduce the block's shape, say so and work from the phone kit's records
   (`.claude/probes/K1740/`), but do NOT drive the phone: the coordinator re-measures there.
2. Fix it in gf's issue path (and, if needed, where Pixi's batch program is first used): on a context
   without parallel compile, nothing the first frames need may queue behind gf's later programs. Candidates:
   make Pixi's batch program link before gf issues anything past its first set; issue each later program
   only after the loader is gone, one at a time, each in an idle slice, never querying its status with a
   blocking call. The technique is yours. With parallel compile (the desktop's normal path) nothing may
   change: same issue order, same timings within noise.
3. Bar: under `nokhr` cold, after gf's first pass no gap between frames over 300 ms until the last program
   is ready, except where one compile itself blocks (name each, with its length); loader gone within 1 s of
   the first pass. Report first pass, loader gone, longest frame gap, time of the last program, against
   master, 3 interleaved cold loads each, on A_4 (`?4.FGH1HtvQeDjm6e4BII`) and `?daily=1`.

**Checks:** default path (no switch) cold and warm first picture within noise of master (3 interleaved
loads); 0 px at rest against master on A_4 and the daily with a master-vs-master control (`cap_a.mjs`,
`.claude/probes/K1745/a/`, ONE capture at a time); a drag started during the late compiles works; `npm test`
(under the perf lock) and `npm run build` green; pins moved named; no golden re-frozen.

Scope: `src/render/gpu_field/gf_pass.ts`, `gf_app.ts`, `gf_status.ts`, `gf_compile_worker.ts`, `gf_quick.ts`
and the app's loader wiring; not the shader text.

## How to work

`Get-Date` first. PowerShell. Own worktree:
`git fetch -q; git worktree add -b k1777-s1 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1777-s1 origin/master`;
`node_modules` as a directory junction to the main checkout's (never `npm install`). Probe tools in
`.claude/probes/K1777/` (`git add -f` tools only, never outputs). Ports 5960 to 5964. Perf lock
(`scripts/perf_lock.ps1`) for timings and `npm test`: holds of at most 20 minutes; a busy lock is a wait
inside ONE blocking command. Real-time Chrome only; never terminate the gf compile worker mid-link; a bare
URL is the daily. Keep context small: long output to files, read at most 40 lines; code through the shell,
the Read tool only just before an Edit and for images. Kill your servers and Chromes and delete your
preview builds and profiles under `$env:TEMP` before stopping (never `$env:TEMP\k1482s27live-profile-20548`);
never force-remove a worktree or recursively delete a folder holding a `node_modules` junction. Commit WIP
within 30 minutes and every 30 after. Never push, never bare `git stash`, never edit LEDGER.md, never touch
the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when the bar and checks hold or after 2 h of wall clock (the last 45 minutes for checks), whichever
first. A compaction is not a stop: re-read this brief and `git log`. On stopping: commit, append
`## Handoff` here, commit, and report in under 40 lines: verdict first (landable, yes or no), what the
block waited on (observed), the fix, the tables, each check's numbers, pins moved; then `Ledger items` and
the handle fields.

## Handoff (stage 1, 2026-12-10, claude agent; branch `k1777-s1`, fix ceaa3b5e0, tools 16232635c + 52bfed211)

**Verdict: a candidate for the phone re-measure, not landable on desktop numbers alone.** The page keeps
drawing after gf's first pass on the desktop's no-KHR repro; the loader bar (gone within 1 s of the first
pass) does NOT hold where the driver compiles at the first draw, and gf's later programs arrive later.

**What the block waits on (observed).** The phone records (K1740 round 2): Pixi's batch LINK_STATUS read
blocked 14.2-26.1 s right after gf's first pass with 2 of 12 programs issued, so "it queues behind gf's ten
later compiles" is false for the phone. Desktop: ANGLE D3D11 compiles at link (`D3DCompile` on a GPU-process
ThreadPoolForegroundWorker, the read waits in `MainLinkLoadEvent::wait`); ANGLE Vulkan, like PowerVR (K1764,
inferred for the phone), builds the pipeline at the FIRST DRAW, on CrGpuMain. Vulkan needs salted shaders
for a cold run (its pipeline cache is outside the Chrome profile; `SALT=1` in the kit). Master on Vulkan
`gfx=nokhr` salted: all programs link by 1.2-1.3 s, then gf's first pass blocks main 2.8 s from 1.13 s (its
GL waits on one WebGL Flush task of 2.5 s on CrGpuMain: the pipeline build), so master counts pass1 at 3.9 s:
the desktop's copy of the phone's shape, smaller.

**The fix (gf_pass.ts, gf_app.ts, gf_status.ts, frame_loop.ts; the KHR path is code-identical).** Without
KHR: (1) before the first draw only the full programs compile (`lazyNext`); (2) the draw that first uses a
program sets a `fenceSync` + flush; (3) while that fence is unsignaled (`getSyncParameter`, never blocks),
gf issues and polls nothing and the frame loop skips warmup polls, labels and app.render (the frame stays
"deferred", the loop keeps ticking, emptyStreak held at 0), so no main-thread GL call waits on the compile.

**Tables (cold, fresh profile each, interleaved; `.claude/probes/K1777/out/`, gapsum.mjs).**
Vulkan nokhr salted, 3 rounds (vks3), pass1 / shown / last prog / longest frame gap from the first frame:
a4 master pass1 3.89-3.97 s, shown 4.05-4.13, last prog 1.28-1.30, 2783-2833 ms at 1.13 s; a4 branch 1.25-1.27 / 3.57-3.93 / 9.57-9.90 / 267 ms (r1: one 2167 ms
gap at 1.25 s, a LoAF in Pixi's Ticker with no GL call over 30 ms; unexplained). daily master 3.87-3.95 /
3.96-4.05 / 1.22-1.24 / 2767-2850 ms; daily branch 1.20-1.21 / 3.85-3.90 / 10.91-10.97 / 233 ms. Traced rerun
(vkt, 6 loads): max gap 233-283 ms; during the 2.5 s first-draw compile VizCompositorThread presented
156-159 frames (longest 25-59 ms) because this desktop's compositor is software; the phone's is unknown.
D3D11 nokhr, 1 round (d3n): master shows at 102 s (an 82 s gap at 20 s: tc's link read 72-73 s, before
pass1); branch shows at 29 s, then one 75.8-80.1 s gap at 35-36 s = the same program's own D3DCompile
(`getProgramParameter` on tc, 75.5-79.9 s), the bar's allowed "one compile itself blocks"; last prog 111-116 s.

**Checks.** Default (D3D11, KHR), 3 interleaved rounds: cold pass1 a4 master 16.12 s mean (15.92-16.41),
branch 16.76 (15.87-17.50); daily master 16.50 (16.19-16.81), branch 16.49 (15.60-17.87); warm 1.40-1.54 s
both; no gap over 300 ms. 0 px (cap_a, perf lock): A_4 and the daily, pre / on / nogold, master vs master
and master vs branch all 0 px (A_4 masked and unmasked). Drag during the late compiles (drag77, Vulkan
nokhr salted): branch a4 moved 23 px at 1 s, longest held gap 183 ms, daily 19 px / 236 ms; master 22 px /
167 ms, 18 px / 233 ms; no errors, losses or fallback. But gf's deferred program never issued during the
120 s hold (progs 1/1, pending) nor 1.5 s after release: it waits for idle. `npm test` green under the lock
(264 files, 3333 tests); `npm run build` green. Pins moved: none; no golden re-frozen.

**Open.** Phone re-measure of this branch (the coordinator). The loader bar on first-draw compilers.
The deferred program's wait through a long interaction. On link-time compilers (D3D11), the tc read still
blocks 75-80 s after the picture: an idea is to delay its status read by the program's age.