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

## Handoff

2026-12-12 01:31, claude agent of session_01SUPGULDxvE5gKXozfaFaFG, branch
`k1805-s5`. Land-ready on s2's first set: one command runs it, and the
crops were viewed.

**The kit.** `pwsh scripts/gf_same/gf_same.ps1 -Ref <commit>` (default
`k1805-s2`) does the following.
- It checks the ref out as a detached worktree with its own
  node_modules (`kit/src-<sha>`) and builds it (`kit/build-<sha>`).
- It serves the build and captures every scene at rest and in the
  drag pose on each tag (`cap.mjs` + `hooks.js`).
- It compares the pairs (`cmp.mjs`):
  - integer lanes exactly, with the effect of each mismatch;
  - float lanes as max abs diff plus an ulp histogram;
  - out bytes;
  - the canvas against 4.4's bar, with clusters, `<scene>_<pose>_beyond.tsv`
    and crops.
- It runs the float64 field reference at the flagged pixels (`ref.mjs`).
- When the build holds s3's table, it makes every entry's pipeline on
  the device (`pipes.mjs`).

`-CompareOnly` re-runs the comparison and `-PipesOnly` runs only the
pipeline check. Outputs stay untracked under `.claude/probes/K1805/kit/`.

**Run.** s2 at `92a629cc6`. s2's tip `0911087e8` changed only a probe
script. s2 has since moved to `050d680d9`, which has not been run. The
run dir is `kit/run1-92a629cc6`, filled by three invocations:
- A_4, D_1, L with tags gl,wg,gl2,wg2;
- the daily with the same tags;
- A_4, D_1, L with tag gl3, for the tables.

The pipeline check ran on master `68c521575` (s3), in `kit/pipes-68c521575`.

**Numbers (observed), gl against wg:**

| scene | pose | cj.w | half.w | within 2 lv | beyond 2 | clustered | max lv |
|---|---|---|---|---|---|---|---|
| A_4 | rest | 158 | 10 | 99.9374% | 1381 | 851 | 236 |
| A_4 | drag | 92 | 10 | 99.9429% | 1252 | 847 | 236 |
| D_1 | rest | 102 | 11 | 99.9513% | 1022 | 191 | 119 |
| D_1 | drag | 85 | 4 | 99.9614% | 804 | 174 | 119 |
| L | rest | 1 | 17 | 99.9756% | 509 | 158 | 126 |
| L | drag | 0 | 4 | 99.9763% | 494 | 164 | 126 |
| daily | rest | 91 | 12 | 99.9718% | 591 | 177 | 126 |
| daily | drag | 48 | 1 | 99.9713% | 601 | 186 | 126 |

**Controls.**
- gl:gl2 and gl:gl3 are exact on every lane and on the canvas, for every
  scene and pose captured.
- wg:wg2 is exact for A_4, D_1 and the daily.
- L's wg2 load failed. Chrome logged "Failed to create WebGPU Context
  Provider" and there was no gf pass in 900 s. The cause is unknown.

Every WebGPU load compiled 9 modules (0 errors, 0 warnings) and made 8
pipelines (0 rejected).

**The bar (observed).**
1. Integer lanes: fail in every scene.
2. 99.99% within 2 levels: fail in every scene.
3. Field half: `ref.mjs` (GfEval float64 against ink and cov) passes
   at every judged pixel (0 fails in 8 scene-poses).
   - Caveat: GfEval is more than 0.01 from both backends at 20-50% of
     sampled inked pixels. The lane is always below f64 there, mostly
     at half.w kind 1, and both backends agree with each other to
     2.2e-4. Those pixels are reported as "void", not judged.
   - The colour half (paint_math + composite) is not wired.
4. Crops: I viewed the cluster crops of every scene and several
   isolated crops by eye.

Pipelines: all 26 entries of s3's table give a clean module (no
getCompilationInfo messages) and a pipeline. The device was AMD RDNA2
(D3D12) and each entry was paired with a kit stub. The per-entry ms in
`pipes.txt` were taken without the perf lock, so they are not
measurements.

**What differs (observed in the crops; causes marked inferred).**
- **Markers.** WebGPU draws the thread's end over the start marker and
  the finish flag:
  - A_4: a dark U-loop over the start disc and an arc over the flag;
  - D_1: a faint arc;
  - L and the daily: a grey crescent beside the start dot;
  - L: a mauve patch over the flag.

  WebGL draws the marker over the thread. These are all the large
  clusters. Inferred: s2's overlay canvas (`position:fixed`, prepended
  to body) stacks above Pixi's whole canvas. Pixi draws the markers
  after gf, so they end up under the field. s2's handoff (`06cc6dee9`)
  also reports "but for the markers".
- **Composite-only.** Some pixels have every packed lane identical but
  a different canvas: L drag (820,827) by 19 levels, A_4 rest
  (1870,1446) by 30. Inferred: the browser compositing the overlay
  differs from Pixi's blend.
- **Isolated pixels.** Most of them have one byte of o0 off by 1: ink
  differs by about 1e-5 to 1e-4 across a rounding boundary. The canvas
  then differs by 3-4 levels, about 3.5 times the byte step. I could
  not see them by eye.

  half.w kind 0/1 flips at ink about 0.5 and cj.w flips at M 0/1 are
  the same effect on an integer lane: a float compare at its threshold.
- **o0 by 178.** At A_4 rest (1165,205) and D_1 rest (1057,1391), o0
  differs by 178 where half.z (the look float) differs (-0.338 against
  0.787 at A_4). The canvas there is within 2 levels. Not investigated.

**For Levi (inferred).** Items 1 and 2 as written cannot hold between
two shader compilers without bit-exact floats:
- integer lanes packed from float compares flip at thresholds;
- one o0 byte step becomes 3-4 canvas levels.

Even with the markers fixed, within-2 stays at about 99.96-99.98%. The
decision is Levi's. Options:
- allow an integer-lane flip when its float input sits within epsilon
  of the threshold (the kit already lists each flip with its effect);
- count the composite's gain on one byte step as one level.

**Untested.**
- The colour half of item 3.
- L's wg2 control.
- s2's newer tip.
- Why GfEval misses the ink lane at the void pixels.
- The table's pipelines in s2's real pairing (s2 does not import the
  table yet).

**Next.**
1. After s2 fixes the marker layering, run `gf_same.ps1 -Ref k1805-s2`
   again.
2. Find the void cause: compare GfEval's ink with gf_glsl.ts's half.x
   for kind 1.
3. Wire the colour half.
4. Get Levi's call on items 1-2.

**Commits.** `cc44dc01a`, `395bea513`, `686e697bc`, `5894ca53a`,
`23c91f137` and this handoff. The kit's detached worktrees
`kit/src-92a629cc6` and `kit/src-68c521575` stay for re-runs; remove them
with `git worktree remove`.