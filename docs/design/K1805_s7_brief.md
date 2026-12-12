# K1805 s7: the backdrop and the ripple in gf's WebGPU canvas

Plan: `docs/design/K1805_webgpu_port.md` (section 1.2's program list, the
two-canvas shape (b), section 4.4's sameness bar, section 7's s7 entry).
State: s6 landed (`bd555297d`): under `&gfb=wgpu` gf draws the knot on
its own WebGPU canvas under Pixi's transparent WebGL canvas, from the
build-time WGSL table. Read the Handoffs of `docs/design/K1805_s6_brief.md`
and `K1805_s5_brief.md` (the sameness kit, `scripts/gf_same/`) first.

What is missing under the key: nothing draws below the knot (Pixi's
background is on the canvas above or not shown), and a pluck's ripple
does not displace the knot. So the kit's final-canvas comparison cannot
pass yet (K1837).

## This stage

Worktree `.claude/worktrees/k1805-s7 -b k1805-s7 origin/master`
(`npm ci` there).

1. **The backdrop.** gf's canvas draws, under the knot, what Pixi draws
   there today: the background effects (`background_shaders.ts`,
   `background_model.ts`, `background.ts`: the low-res effect texture,
   the blit, the fog backdrop; `hash2d.ts`), from the same model, clock
   and uniforms, WGSL through the s3 translator and the build-time table
   (no WGSL written by hand where the translator can make it; extend it
   where it cannot and add its cases to the table test). Under the key
   Pixi's background container is not drawn. Without the key nothing
   changes: 0 px on A_4, D_1, L and the daily, as s6 checked.
2. **The ripple.** gf's composite displaces the knot by the pluck
   ripple from the same uniforms Pixi's filter uses (`pluck_ripple.ts`
   exports them); Pixi keeps its filter for what stays on its canvas.
3. **Small fixes that ride along**: `scripts/gf_same.ps1` with a single
   `-Pairs` value (`$pairList = @($Pairs -split "," | Where-Object { $_ })`).
4. **Checks.**
   - `scripts/gf_same` with BAR=eps on A_4, D_1, L, the daily at rest,
     final canvas (both canvases composited as the browser shows them),
     each background effect at least once, the fog backdrop on a fog
     link. Report the counts against 4.4's bar and view the crops of
     every place beyond it.
   - A ripple frame: the same pluck at the same sim time on both
     backends, crops side by side, viewed.
   - The markers and the HUD above the knot under the key: one viewed
     picture (the coordinator has not seen s6's fix in a picture).
   - Cold first picture under the key, A_4 and the daily, against s6's
     (5.61 / 5.63 s; n 5, alternated, perf lock): the backdrop's pipelines
     must not delay it. Without the key: not later than master (n 5).
   - `npx tsc --noEmit -p .`, the gpu_field and render tests, `npm run build`.
5. Report: what was built, the sameness counts, the cold numbers, paths
   of the crops (the 3-5 that show the result best), what is left, a
   `Ledger items` list and the handle fields.

Another agent works on s8 (start, fallback, loss: main.ts's start block,
`context_loss.ts`, `gf_status.ts`, a new `gf_backend.ts`) in its own
worktree. Keep edits to main.ts and `gf_app.ts` small and local so the
two land without conflicts; do not touch its files.

## Rules

- PowerShell only. Commit WIP at every milestone; never push; never edit
  LEDGER.md. Probe tools under `.claude/probes/K1805/s7/` tracked with
  `git add -f`, outputs untracked.
- Perf lock through `scripts/perf_lock.ps1`, holds under 25 min; wait
  for a held lock inside one blocking command.
- Never use Chrome's `--virtual-time-budget`. Never terminate the gf
  compile worker mid-link. Never remove a thread's border. Delete only
  Chrome profiles your own kit created, by their exact names.
- Stop when the stage is done or at 2 h wall clock (`Get-Date` now and at
  each milestone), whichever comes first. Then commit, append a
  `## Handoff` here and report. Neither a compaction nor context size is
  a stop; after a compaction re-read this brief and `git log`.
