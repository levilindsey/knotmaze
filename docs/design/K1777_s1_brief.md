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