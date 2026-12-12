# K1805 s4: why translated pass A draws 1.65x slower on WebGPU

Levi, 2026-12-11: "Port the renderer to WebGPU ... Proceed asap now."
Worktree `.claude/worktrees/k1805-s4 -b k1805-s4 origin/master`
(`npm ci` there). Plan sections 5 and 7 (s4). Measurement stage: files
under `.claude/probes/K1805/s4/` only.

Scope, as section 7 says: split the cause in section 5.2's order (the
same wall-clock timer on both APIs; Dawn's D3D11 backend, starting with
`--use-webgpu-adapter=d3d11 --enable-unsafe-webgpu` and s1's
`kit/seq_d3d11u.ps1`; register counts and occupancy for ANGLE's DXBC
and Tint's DXIL), then try the matching fix from section 5.3 as a GLSL
rule or a WGSL rewrite, measuring A full screen n >= 5 on the S33 page
after each. Also time passes B and C the same way once A's cause is
known (S33 measured A only).

Done: A within 1.15x of WebGL, or each remaining cost named with its
size; the rewrites as a list (each with the check that pins it) that s3
or s6 can apply.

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
