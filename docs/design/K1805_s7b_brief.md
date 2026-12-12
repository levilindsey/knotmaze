# K1805 s7b: finish the backdrop and ripple stage

Continue `docs/design/K1805_s7_brief.md` in worktree
`.claude/worktrees/k1805-s7` (branch `k1805-s7`, tip `ca910d197`); read
its `## Handoff` there first. Built: the backdrop and the ripple under
`&gfb=wgpu`. Not land-ready: no scene meets plan 4.4's bar, and the cold
and no-key checks did not run.

## This stage, in this order

1. **The no-key checks** (`hold7.ps1`, the command in the Handoff): 0 px
   on A_4, D_1, L and the daily without the key; cold first picture
   without the key not later than master and under the key against s6's
   5.61 / 5.63 s. These decide whether the branch can land as it is
   (behind the key), so they come first.
2. **The wave ripple is not drawn under the key** (composite count stays
   0; the glint look works). Find why and fix; a viewed side-by-side.
3. **The under-weave layer** (`fabric.underContainer`: head glow, reveal
   halo) draws above the knot under the key. Test the cause (hide the
   layer in both builds, diff again); then draw it in gf's WebGPU canvas
   between the backdrop and the knot, or say what that takes if it does
   not fit the hour. Fix the comment at `gf_app.ts:969`.
4. If time remains: the fog fills (lighter on WebGPU), then the paper
   grain specks. Otherwise list them.
5. Rerun the sameness table; report it against 4.4's bar, with the
   crops viewed.

Keep each perf-lock hold under 25 min (the kit and the effect shots are
separate holds). The rules of the s7 brief apply. Stop when done or at
1 h wall clock (`Get-Date` now and at each milestone); then commit,
append `## Handoff 2` to the s7 brief in the worktree and report with a
`Ledger items` list and the handle fields.
