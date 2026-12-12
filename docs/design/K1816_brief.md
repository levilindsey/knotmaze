# K1816: the rest of the substep in WebAssembly (exact)

Levi, 2026-12-11, on "move the whole substep into WebAssembly": "sgtm".
Purpose: the drag's sim/wall (A_4: 0.70 since the WASM collision,
21e149a57; a substep 11.46 ms).

Read `.claude/rules/physics-wasm.md` and the K1773 s3 Handoff
(`docs/design/K1773_s3_brief.md`): `wasm/collision.ts`,
`src/physics/collision_wasm.ts`, the agreement test, the two vitest
projects and the K108 scans are the pattern to extend. K1773 s1's
profile: after collision (72%), `applyRepulsion` 11%, box upkeep 5%,
crossings 2%, grid build 1.6%, springs 1.3%.

## This stage

Worktree `.claude/worktrees/k1816 -b k1816 origin/master` (`npm ci`
there). Probes under `.claude/probes/K1816/`.

1. Re-profile the worker in A_4's drag on master (the s1 method) so the
   order below rests on today's numbers, including the per-call copy
   cost into WASM memory.
2. Port in the profile's order, one function at a time, each byte-equal
   before the next: `applyRepulsion`, the grid build and box upkeep, then
   whatever is next. When several live in WASM, cut the per-call copies
   (state kept in WASM memory across the calls of one substep, or the
   particle arrays allocated in WASM memory from the start) if and only
   if the snapshot, the mirror, the host seam and the JS fallback keep
   working and the results stay byte-equal; say what changed there.
3. Tests as s3 did: agreement tests JS against WASM for each ported
   function on A_4 and L (settle, drag, release, a mid-run switch), the
   stale-binary check, K108's scans, the goldens and pins untouched and
   green on both vitest projects.
4. Measure (interleaved with master, n >= 3, perf lock): ms per substep,
   sim/wall, drag fps on A_4 and L, first sleep on load, cold first
   picture (must not be later), 0 px at rest on A_4 and the daily (warm
   the profile first: a first cold load is 1 px off), `npm test`,
   `npm run build`.

Land-ready: byte-equal everywhere tested, faster in every run, load not
slower, tests and build green. Stop porting when the next function would
gain under 2%.

Another agent (K1817) is prototyping a physics change in its own
worktree as a spike; it does not land before you. Do not touch other
worktrees.

## Rules

- PowerShell only. Commit WIP at every milestone; never push; never edit
  LEDGER.md. Probe tools tracked with `git add -f`, outputs untracked.
- Perf lock through `scripts/perf_lock.ps1`, holds under 25 min; wait
  for a held lock inside one blocking command.
- Never use Chrome's `--virtual-time-budget`. No physics golden, pin or
  snapshot changes. Delete only Chrome profiles your own kit created, by
  their exact names.
- Stop when land-ready with nothing over 2% left, or at 2 h wall clock
  (`Get-Date` now and at each milestone). Then commit, append a
  `## Handoff` here and report: what is ported, the before/after table,
  what is untested, a `Ledger items` list and the handle fields.
