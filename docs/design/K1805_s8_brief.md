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
