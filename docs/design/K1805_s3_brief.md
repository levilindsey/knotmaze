# K1805 s3: the GLSL to WGSL translator and the build-time table

Levi, 2026-12-11: "Port the renderer to WebGPU ... Proceed asap now."
Worktree `.claude/worktrees/k1805-s3 -b k1805-s3 origin/master`
(`npm ci` there). Plan sections 2 and 7 (s3).

Scope, as section 7 says: a pure TS translator module under
`src/render/gpu_field/wgsl/` (GLSL ES 300 to GLSL 450 to naga WGSL,
with the manifest of uniform offsets, texture bindings and sample
types; `GF_VS` and the composite's `packComp` too); every source the
default configurations build, enumerated with the fake GL of
`gf_home_glsl.test.ts`; the table keyed by the GLSL text's hash, built
by a Vite plugin into hashed assets; the Vitest suite (translates,
validates, covers every default source). Any new build dependency needs
a licence the K122 notices check accepts; say what it adds to the
install and to `npm test` time.

Land-ready: `npm test` and `npm run build` green, the table in
`dist`, nothing at run time reads it without the key (0 px and no
extra download on a default load).

Read the plan first: `docs/design/K1805_webgpu_port.md` (sections named
below), then this stage's paragraph in its section 7, which is the scope.
s2 (the first picture behind `gfb=wgpu`) is being built on branch
`k1805-s2` (worktree `.claude/worktrees/k1805-s2`): read from it with
`git show k1805-s2:<path>` / `git log k1805-s2`, never write there. The
spike's tools: `.claude/probes/K1456/s33/` on branch `k1456-s33` and the
copy under `.claude/probes/K1805/s1/kit/` in worktree
`.claude/worktrees/k1805` (untracked outputs: read and copy, change
nothing there).

## Rules

- PowerShell only. Commit WIP at every milestone; never push; never edit
  LEDGER.md. Probe tools tracked with `git add -f`, outputs untracked
  (never commit a copied `dxcompiler.dll`). Work only in your worktree.
- Timings and GPU measurements only under the perf lock
  (`scripts/perf_lock.ps1`), holds under 25 min; wait for a held lock
  inside one blocking command (other agents are measuring).
- Never use Chrome's `--virtual-time-budget`. Never terminate the gf
  compile worker mid-link. Never wake, unlock or send input to the phone.
  Delete only Chrome profiles your own kit created, by their exact names.
- Stop when land-ready or at 2 h wall clock (`Get-Date` now and at each
  milestone). Then commit, append a `## Handoff` here and report: what
  works, the numbers, what is untested, a `Ledger items` list and the
  handle fields.
