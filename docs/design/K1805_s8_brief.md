# K1805 s8: WebGPU start, fallback and loss

Plan: `docs/design/K1805_webgpu_port.md` (sections 3.2 and 3.3, section
7's s8 entry). State: s6 landed (`bd555297d`): `&gfb=wgpu` runs gf on
its own WebGPU canvas; anything else is today's WebGL app. Read the
Handoffs of `docs/design/K1805_s6_brief.md` first, and ledger items
K1833 (no timeout on the adapter/device request) and K1837 (the WebGPU
context provider failed once) as quoted in your prompt.

## This stage

Worktree `.claude/worktrees/k1805-s8 -b k1805-s8 origin/master`
(`npm ci` there). Files: main.ts's start block, `context_loss.ts`,
`gf_status.ts`, a new `src/render/gpu_field/gf_backend.ts`, tests.
WebGPU stays behind the key: the default does not change (that is s11,
Levi's call).

1. **`gf_backend.ts`: one decision, pure and tested.** From the key, the
   adapter checks of 3.2 (features, limits, the FXC/DXC test the plan
   names, confirmed by launching Chrome with DXC disabled), a timeout on
   `requestAdapter` / `requestDevice` / the context (K1833), and the
   remembered outcome (3.2: what is stored, when it is retried): which
   backend starts, and why. The reason is readable from a probe hook and
   the status line, never shown to a player.
2. **Fallback.** Every failure before the first WebGPU picture (no
   adapter, a refused limit, a pipeline error, the timeout, the context
   provider failure) ends in today's WebGL app, whole, in the same page
   load, with no flash of an empty canvas and no failure card. Measure
   what each fallback costs against a plain WebGL load (n 3 each).
3. **Loss.** `device.lost` and an uncaptured error after the first
   picture go into the loss path of `context_loss.ts` as 3.3 says
   (recover on WebGPU once, then fall back to WebGL; the maze, the walk
   and the attempt survive as they do on a WebGL context loss today).
   Force each in a probe (`device.destroy()`, a failing pipeline) and
   show the page ends up drawing.
4. **Checks**: unit tests for the decision table; a scripted run of each
   forced failure with a viewed picture of the end state; without the
   key 0 px on A_4 and the daily and a cold first picture not later
   than master (n 5, alternated, perf lock); `npx tsc --noEmit -p .`,
   `npm test`, `npm run build`.
5. Report: the decision table, each failure's result and cost, what is
   left, paths of the pictures, a `Ledger items` list and the handle
   fields.

Another agent works on s7 (the backdrop and the ripple: background
files, `gf_wgpu*.ts`, `gf_pass.ts`, `pluck_ripple.ts`) in its own
worktree. Keep edits to `gf_app.ts` small and local; do not touch its
files.

## Rules

- PowerShell only. Commit WIP at every milestone; never push; never edit
  LEDGER.md. Probe tools under `.claude/probes/K1805/s8/` tracked with
  `git add -f`, outputs untracked.
- Perf lock through `scripts/perf_lock.ps1`, holds under 25 min; wait
  for a held lock inside one blocking command.
- Never use Chrome's `--virtual-time-budget`. Never terminate the gf
  compile worker mid-link. Delete only Chrome profiles your own kit
  created, by their exact names. Never the failure card except as the
  last resort when neither backend can draw.
- Stop when the stage is done or at 2 h wall clock (`Get-Date` now and at
  each milestone), whichever comes first. Then commit, append a
  `## Handoff` here and report. Neither a compaction nor context size is
  a stop; after a compaction re-read this brief and `git log`.

## Handoff (2026-12-12, the s8 agent)

Branch `k1805-s8` (worktree `.claude/worktrees/k1805-s8`): b6634a7c8 (the
stage), ed7709307 (the note keeps the reason's first line; a failed
device is destroyed once its pipelines settle), d38475b3e (probe tools),
then this handoff. Not pushed. The default is unchanged: no key starts
WebGL, why "build default".

### What was built

- `src/render/gpu_field/gf_backend.ts`: `decideStart` (pure: key, build
  default, navigator.gpu, record), `checkAdapter` (pure: the adapter's
  facts), `withTimeout` (K1833), the record (localStorage
  `knotmaze.gfWgpu`: `{v, build, browser, adapter, reason, at}`),
  `openWgDevice` (gf_wgpu.ts's `start()` now opens through it) and the
  `gfw=<fault>` probe faults: noad soft fxc limit fmt hang devhang ctx
  wgsl pipe.
- gf_app.ts: a WebGPU failure before the first picture demotes to WebGL
  in the same load (`wgDemote`). After the first picture a loss sends
  `GPU_LOST_EVENT` and opens one new device (`wgAttach`); a second loss
  demotes and detaches. `GPU_RESTORED_EVENT` goes once gf composites
  again.
- `src/app/context_loss.ts`: the two events share the WebGL loss's cover
  (`km-gl-lost`, its message after 3 s) and its save; no suspend, no
  reload. `__knotContext().gpu` is `{lost, losses, restores}`.
- `gf_status.ts`: the status line's tail is "WebGPU", or "WebGL (<the
  reason's first line, at most 120 characters>)" after a try; nothing on
  a plain WebGL load. Players see no reason anywhere else.
- `main.ts`: `gfStartBackend(location.search, BUILD_SHA)` before
  gfPrestart, and the two event handlers.
- Hooks: `__knotGfBackend`, `__knotGfBackendWhy`, `__knotGfBackendNote`,
  `__knotGfWgDevice`, `__knotGfWg`.
- Tests: `test/render/gf_backend.test.ts` (26), and GPU cases in
  `test/app/context_loss.test.ts`.

### The decision table

Start (`decideStart`):

| key | navigator.gpu | record | starts | why |
|---|---|---|---|---|
| none (build default gl) | any | any | gl | build default |
| `gfb=gl` | any | any | gl | key gfb=gl |
| `gfb=wgpu` / `gfb=auto` | absent | any | gl | no navigator.gpu |
| `gfb=wgpu` | present | not read | wgpu | key gfb=wgpu |
| `gfb=auto` | present | holds (same build and browser, under 7 days) | gl | remembered: <reason> |
| `gfb=auto` | present | none, other build or browser, or old | wgpu | auto |

Then `openWgDevice`, in order; any failure ends on WebGL in the same
load, why "WebGPU fell back: <reason>":

1. `requestAdapter` over 5 s: "requestAdapter timed out after 5000 ms".
2. A null adapter: "no WebGPU adapter". K1837's context-provider failure
   is inferred to land here or at step 8; forced as noad and ctx.
3. A fallback adapter: "a fallback (software) adapter".
4. On Windows, neither shader-f16 nor subgroups: "FXC: ...". Confirmed
   with DXC disabled (`dxc8.mjs`, the AMD rdna-2): 22 features with DXC,
   18 without (shader-f16, subgroups, subgroup-size-control and
   atomic-vec2u-min-max go).
5. `maxUniformBufferBindingSize` under gf's need.
6. A canvas format other than bgra8unorm (Android's rgba8unorm).
7. `requestDevice` over 5 s (a device that arrives late is destroyed).
8. No webgpu canvas context (made and configured on a throwaway canvas
   at start, not at the first composite).
9. A shader or pipeline error before the first picture (wgsl, pipe).

After the first picture, `device.lost` or an uncaptured error: the
cover, one new device; the second: WebGL. The record is written on any
fallback, on a loss that ends on WebGL, and on a first WebGPU picture
slower than 15 s with the page visible; only `gfb=auto` reads it.

### Fallback cost

A_4 cold (fresh profile per load), first full gf picture in seconds,
perf lock, build b6634a7c8 (`out/fb`, `out/fb1`); "fb" is when the
fallback was decided.

| kind | loads | mean | vs gl | fb |
|---|---|---|---|---|
| gl | 16.68 15.17 19.51 | 17.12 | | |
| noad | 17.62 17.45 19.88 | 18.32 | +1.2 | 0.87 |
| limit | 18.85 15.85 16.44 | 17.04 | -0.1 | 0.90 |
| ctx | 16.86 16.57 20.20 | 17.88 | +0.8 | 0.95 |
| hang (adapter) | 23.70 20.47 23.67 | 22.61 | +5.5 | 5.44 |
| pipe | 22.26 22.13 23.19 | 22.52 | +5.4 | 1.17 |
| soft, fxc, fmt (n 1) | 16.64, 16.92, 15.73 | | about 0 | |
| devhang (n 1) | 23.26 | | +6 | 6.00 |
| wgsl (n 1) | 20.93 | | +4 | |

On ed7709307 (the failed device destroyed only once its pipelines
settle, K1738's lesson; `out/fb2`): gl 16.43 15.66 17.05 (16.38), pipe
18.78 20.79 20.79 (20.12, +3.7), wgsl about 19.6 (+3.2; the loads.txt
line breaks on the multi-line WGSL error, the json has the values). The
rest of the pipe/wgsl cost is inferred to be WebGPU compiles in flight
beside GL's. Every fallback load: backend gl, no empty-canvas flash, no
card, no WebGL context loss, the record written, no page errors.

### Loss (loss8.mjs, the daily under gfb=wgpu, b6634a7c8, `out/loss`)

| case | round 1 | round 2 | checks |
|---|---|---|---|
| destroy (`device.destroy()`) | WebGPU again in 238 ms | WebGL in 28.4 s | 15/15 |
| uncaptured (a pipeline with no entry point) | WebGPU again in 225 ms | WebGL in 23.9 s | 15/15 |

In both, the walk and the attempt were kept, a move worked after each
round, the loop never suspended, and the clock ran at the end.

### No key (ed7709307 against master e81bd347e)

- Pixels: 0 px on A_4 and on the daily, master against the change
  (s2's capwg/cmpwg, `out/nkcap`; both gl, same physics hash and view).
- Cold first picture, n 5 alternated, perf lock (`out/nk`): A_4 master
  17.57 mean / 18.21 median, change 17.23 / 17.28; the daily master
  17.59 / 17.70, change 19.14 / 16.68. The change's mean rests on one
  load, dy_s_r4 at 29.60 s: its json is like its neighbours (gl from
  443 ms, no errors, no context loss, 22 passes), so it is unexplained.
  A rerun of the daily, n 2 alternated, on a quieter machine (`out/nk2`,
  13:52): master 12.62 12.94, change 12.99 13.12 (+0.3 s, inside the
  load-to-load spread). The 29.6 s did not repeat. Without the key the
  only new work is `decideStart` returning gl.
- Every no-key load: backend gl, why "build default", no flash, no card,
  no context loss, no record.
- (`out/nk2_overlap` is a rerun stopped after one load: it ran beside s7's
  capture after s7's 30-min lock went stale. Its 33.37 s is void.)

Checks at the branch tip: `npx tsc --noEmit -p .` clean; `npm test`
291 files passed, 2 skipped (3564 tests passed, 9 skipped); `npm run
build` exit 0.

With the key and nothing failing, A_4 cold under `gfb=wgpu` drew its
first gf picture in 5.64, 5.46 and 5.57 s (`out/wg`, perf lock; no
flash, no card), against plain WebGL's 15-17 s that hour.

### Pictures (viewed)

Under `.claude/probes/K1805/s8/out/` (untracked):
- `loss/destroy_1_after.png`: the maze whole on WebGPU, status "New
  renderer: on · WebGPU".
- `loss/destroy_3_end.png`: the maze whole on WebGL (paper), the 4-move
  walk kept, note "WebGL (WebGPU fell back: device lost (destroyed:
  Device was destroyed.))", no cover.
- `loss/uncaptured_3_end.png`: whole on WebGL, walk kept (the note
  spilled over lines before ed7709307's trim).
- `fb2/wgsl_r1.png`: whole on WebGL, the note on one line.
- `smoke/noad_r1.png`, `fb/limit_r1.png`, `fb/pipe_r1.png`,
  `fb/hang_r1.png`, `fb/ctx_r1.png`, `fb1/devhang_r1.png`,
  `fb1/wgsl_r1.png`: whole on WebGL with the "fell back" note, no card.
- `nkcap/daily_s_pre.png`: no key, the change's daily (0 px against
  master's).
- `wg/wg_r1.png`: A_4 under `gfb=wgpu` at its first picture (5.6 s), the
  reveal mid-flight on a dark canvas (WebGPU's backdrop is s7's work), status
  "New renderer: on · WebGPU".
- Not viewed: soft, fxc, fmt (their loads.txt lines and json read gl,
  no flash, no card).

### Left

- After a second loss the cover stays up through WebGL's whole cold
  compile (24-28 s; "Graphics paused" from 3 s). Today's renderer draws
  under it from detach(). Lifting it early would show today's look and
  then jump to gf's: a look call for Levi.
- Android's preferred canvas format (rgba8unorm) refuses WebGPU (step
  6) until gf's composites take it.
- pipe/wgsl fallbacks cost 3-4 s (WebGPU compiles in flight).
- `wgDropDevice` relies on the global of the last device opened.
- A recovered GfWg asks for `pass.wgSources()` without the reveal route.
- The record is written under `gfb=wgpu` but read only under auto.
- K1837's gf_same.ps1 `-Pairs` split: out of scope here.
- The default: s11, Levi's call.
- Tooling: `scripts/perf_lock.ps1` removes a lock older than 30 min as
  stale while its owner still runs (s7's 31-min hold, 13:40). A hold
  that may pass 30 min needs a refresh, or the stale age a check that
  the owner's process is gone.

### Next

1. Merge k1805-s8 (main.ts and gf_app.ts edits are small; s7 touches
   gf_wgpu*.ts, and s8 changed only `start()` there).
2. s11: the default (`gfb=auto` or wgpu), Levi's call, with the record.
3. The residuals above, the cover after a second loss first (a look).
