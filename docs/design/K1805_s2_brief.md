# K1805 s2: a whole first picture through WebGPU, in the app, behind a key

Levi, 2026-12-11: "Port the renderer to WebGPU ... Proceed asap now."
Runs alongside s1 (the plan, `docs/design/K1805_s1_brief.md`, written on
branch `k1805`): this stage builds the thing the spike did not, an end
to end first picture in the real app, so the plan's stages rest on a
working path and a measured cold load.

The spike (S33: Handoff in `docs/design/K1456_s33_brief.md` on branch
`k1456-s33`, tip 92e3e7d5e; kit `.claude/probes/K1456/s33/` there, with
the WGSL for the three first-set programs, the dumped data and the
standalone page) measured the compiles only: 4.01 s cold for the set.

## This stage

Worktree `.claude/worktrees/k1805-s2 -b k1805-s2 origin/master`
(`npm ci` there). Take the spike's tools with
`git show k1456-s33:<path>`; that branch's `src/` is not master's, so
build on master's code.

1. **A link key `gfb=wgpu`** (off by default; WebGL untouched without
   it). With it, in the real app on A_4: a WebGPU device and its own
   canvas layer, the three first-set programs as WGSL pipelines created
   with `createRenderPipelineAsync` as early as K1803's prestart allows,
   fed from gf's live data tables (the same float rows the WebGL path
   uploads; write the texture/buffer uploader), drawing the gf passes
   the first picture needs, composed with the rest of the page as today
   (the loader, the DOM chrome, Pixi's non-gf layers: get them on screen
   however is quickest and say how; a second canvas stacked under or
   over Pixi's is fine for this stage).
   Use the fastest honest route for the shader text (the spike's
   translation path or its output), and say what was mechanical and what
   was hand-fixed.
2. If the key is set and WebGPU is absent, or the adapter would compile
   with FXC, or anything fails before the first frame: fall back to the
   WebGL path at once, visibly logged.
3. **Measure** (perf lock, fresh profile per load, interleaved with
   WebGL on the same build, n >= 5, in an open browser and right after
   launch): navigation to first full picture, on A_4 and the daily; the
   second visit; the timeline (device ready, each pipeline ready, first
   draw). Then at rest and in the standard drag: frame time and fps
   against WebGL.
4. **The picture**: WebGPU against WebGL at rest on A_4, D_1, L, the
   daily (pixel difference, where, how much; view the crops yourself and
   say plainly what is missing or wrong, e.g. passes not ported yet).
5. Report: what works end to end, the cold table, the picture
   comparison with crop paths, frame cost, what is still WebGL-only
   (programs outside the first set, effects, explore, readbacks), and
   what you learned that the plan needs (the seam that worked, the
   shader route's pain points).

Land-ready (it may land behind the key if): without the key nothing
changes (0 px, load not slower, `npm test` and `npm run build` green),
and with it A_4's first picture is complete enough to compare. If not
land-ready at the cap, leave it on the branch.

Other agents are working in other worktrees (k1805 the plan, k1808 gf's
drag scheduling, k1815 a shader spike, k1816 and k1817 physics): never
touch them.

## Rules

- PowerShell only. Commit WIP at every milestone; never push; never edit
  LEDGER.md. Probe tools tracked with `git add -f`, outputs untracked
  (never commit a copied `dxcompiler.dll`).
- Perf lock through `scripts/perf_lock.ps1`, holds under 25 min; wait
  for a held lock inside one blocking command.
- Never use Chrome's `--virtual-time-budget`. Never terminate the gf
  compile worker mid-link. Never show the old renderer. Never wake,
  unlock or send input to the phone. Delete only Chrome profiles your
  own kit created, by their exact names.
- Stop when land-ready or at 2 h wall clock (`Get-Date` now and at each
  milestone). Then commit, append a `## Handoff` here and report as step
  5 says, with a `Ledger items` list and the handle fields.
