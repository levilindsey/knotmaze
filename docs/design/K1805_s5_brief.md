# K1805 s5: the sameness kit (WebGPU against WebGL)

Levi, 2026-12-11: "Port the renderer to WebGPU ... Proceed asap now."
Worktree `.claude/worktrees/k1805-s5 -b k1805-s5 origin/master`
(`npm ci` there). Plan sections 4 and 7 (s5).

Scope, as section 7 says: `scripts/gf_same/` (new) plus a probe hook
if one is missing. Freeze A_4, D_1, L and the daily (a fixed day number)
at rest and in one frozen drag pose; capture gf's packed target raw and
the final canvas on both backends; compare integer lanes exactly, float
lanes as max absolute difference and a histogram, the final RGBA8
against section 4.4's bar (integer lanes exact; within 2 levels at
99.99% of pixels; every pixel beyond that listed with its position and
cut as a crop for Levi); a summary and diff crops; and create every
table entry's pipeline on the real device, reading
`getCompilationInfo`. Until s2 lands, build and run against s2's
branch tip (a detached copy in your worktree); say which commit.

Land-ready: one command runs it and reports on s2's first set; view the
crops yourself and say plainly what differs. Test links: A_4
`?4.FGH1HtvQeDjm6e4BII`, D_1 `?1&tlk=border`, L
`?3.FCBQ1H6L4-6NPbeg8HHN09w`, daily `?daily=1`.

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
