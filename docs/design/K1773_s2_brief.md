# K1773 s2: is the browser slowing the physics worker, and would WASM collision be exact and faster?

Levi, 2026-12-08: "Let's focus on perf this week". A measurement and
prototype stage: nothing lands unless it is bit-exact and clearly faster.

## Where s1 stopped (`docs/design/K1773_brief.md`, Handoff; landed exact change in forces.ts)

A_4's drag: the worker is 97% busy, sim/wall 0.66, 12.1 ms per substep
in the browser against 10.1 ms in Node. `applySegmentCollision` is 72%
of the worker (broad phase about 40%, narrow about 33%),
`applyRepulsion` 11%. Kit: `.claude/probes/K1773/` (`bench73.ts` with
digests at 16 checkpoints on A and L, `t73.ps1` the browser A/B,
`prof73.mjs`, `nlines73.mjs`).

## This stage

Worktree `.claude/worktrees/k1773 ` (exists; `git checkout -b k1773-s2
origin/master` there). Probes under `.claude/probes/K1773/s2kit/`.

1. **The 2 ms gap.** Find from records why a substep costs 12.1 ms in
   the browser and 10.1 ms in Node: a probe build that pauses gf's slice
   and compile workers' work during the drag (measurement only), the
   worker's CPU profile with and without, V8 flags or tiering
   differences (is the hot function optimized in the worker? deopts?),
   thread placement. If an exact, small change closes part of it (for
   example gf's background work yielding while a drag is active, with
   the same pictures), build it and measure sim/wall, drag fps and 0 px
   at rest after release.
2. **WASM collision, feasibility.** Port `applySegmentCollision` (and
   what it calls in the hot path: the grid walk, box rejects, the
   solves) to WebAssembly working on the same typed-array memory layout
   (AssemblyScript via npm in the probe folder, or hand-written WAT; no
   toolchain installed outside the probe folder). The bar is bit
   equality: `bench73`'s digests equal on A and L at all 16 checkpoints,
   with only f64 add/sub/mul/div/sqrt in the same order (no fused
   multiply-add, no fast-math, `Math.hypot` uses stay as K108 defines
   them). Measure ms per substep in Node and in the browser worker
   against the JS. If memory has to move into WASM linear memory, say
   what that does to the snapshot transfer and the host seam.
3. Report: the gap's cause; whether WASM is exact; its speedup (substep
   and sim/wall); what a production port would touch (build, worker
   start-up time, the in-thread fallback, tests); risks. Do not wire it
   into `src/` beyond a probe build unless it is exact, faster in every
   run and small; then it is land-ready with `npm test` green and the
   goldens untouched.

Test links: A_4 `?4.FGH1HtvQeDjm6e4BII`, L `?3.FCBQ1H6L4-6NPbeg8HHN09w`.

## Rules

- PowerShell only. Commit WIP at every milestone; never push; never edit
  LEDGER.md. Probe tools tracked with `git add -f`, outputs untracked.
- Perf lock through `scripts/perf_lock.ps1`, holds under 25 min.
- Never use Chrome's `--virtual-time-budget`. No physics golden, pin or
  snapshot changes. Nothing added to the repo's package.json. Delete
  only Chrome profiles your own kit created, by their exact names.
- Stop when the questions are answered or at 2 h wall clock (`Get-Date`
  now and at each milestone). Then commit, append a `## Handoff` here and
  report as step 3 says, with a `Ledger items` list and the handle fields.

## Handoff

Stage s2 ran 2026-12-11 from 17:22 to 18:40 on the desktop (Ryzen 9 5900X,
12 cores and 24 logical CPUs, Chrome 158.0.8127.108, Node 23.7.0). Branch
`k1773-s2`. The tools are in `.claude/probes/K1773/s2kit/` and the outputs
in its `out/` (untracked). All ms figures are ms per substep during A_4's
drag, as medians, unless a line says otherwise. **Obs.** marks a measured
result and **Inf.** an inference from one.

### 1. The 2 ms gap: why the app's worker is slower than Node

**The bench alone matches Node.**
- Obs.: `wb.mjs` runs bench_w's workload in a browser module worker with
  nothing else on the page: M 10.35 on A and 5.10 on L, over 3 rounds.
  Node gives 10.27 and 5.05.
- Obs.: in the browser worker, applySegmentCollision and applyRepulsion
  end the run at Turbofan (`wb_tier_A.txt`, `%ActiveTierIsTurbofan`).
  Node's tier was not read.
- Inf.: so the V8 version and its tiering are not the gap. The gap comes
  from what else runs beside the worker in the app.

**Today the app is further off than s1 measured.**
- Obs.: master in the app (`t2.ps1`, tag m) gave 14.04, 14.01, 14.36 and
  14.18 in four batches, against s1's 12.1. Its sim/wall was 0.56 to 0.57.
- Obs.: gf's per-pass costs were about 20% higher than in s1.
- That s1 to s2 difference is not explained (see the residual below).

**The same code runs slower in the app; no extra work appears.**
- Obs.: `appprof/` and `prof_cmp.mjs` give self time per substep, with
  every target profiled:

  | | app | bench |
  |---|---|---|
  | applySegmentCollision | 12.27 | 8.49 |
  | applyRepulsion | 1.87 | 1.26 |

  Every hot function is about 1.3 to 1.45 times slower in the app, and
  no new function shows up.

**Contention on shared cores, mostly through SMT siblings.**
- Obs.: `smt_batch.ps1` pins the bench by process affinity:

  | Setup | M |
  |---|---|
  | alone | 10.34 |
  | one float spinner on another core | 11.04 (+7%) |
  | the spinner on its SMT sibling | 14.26 (+38%) |

  The two-core mask is 0x5 and the sibling mask 0x3. Inf.: logical CPUs
  0 and 1 share a core, per Windows' numbering and this result.

- Obs.: holding the app's Chrome to one logical CPU per core (affinity
  0x555555, inherited from the launching shell):

  | Batch | m | m pinned |
  |---|---|---|
  | `appeven/` | | 12.51 |
  | `aff_free/` against `aff_even/` | 14.18 | 12.67 |

  sim/wall went from 0.565 to 0.637. Main's app ms per frame went from
  4.7 to 4.0.
- Obs.: pausing gf during the drag (`p`, which freezes the picture) gave
  12.08 and 12.81. Pausing gf and pinning together gave 11.05, with
  sim/wall 0.733.
- Obs.: `freq.txt` gives the effective clock, as % Processor Performance
  of 3.7 GHz:

  | Phase | Clock |
  |---|---|
  | the bench alone | about 4.7 to 4.9 GHz |
  | the app's drag | about 4.68 GHz |
  | the bench with 11 spinners | about 4.40 GHz |

  With 11 spinners, M went from 10.49 to 12.48 (+19%), but the clock
  accounts for only about 11% of that.
- Obs.: `cpu_app2.txt` shows that no outside process used CPU during the
  app runs.
- Inf., the gap's cause: the physics worker shares physical cores with
  Chrome's own busy threads: gf's 8 slice workers, gf_worker, the compile
  worker, main and the GPU process. When the OS places one of them on
  the worker's SMT sibling, the physics code slows by up to about 38%.
  That accounts for about 1.5 ms of today's roughly 3.8 ms gap. gf's
  load is a similar share. A remaining 0.7 ms, from 11.05 against
  10.35, is unattributed. Candidates are the GPU and main contention,
  the clock (2 to 3%) and the app's drag differing from the bench's
  scripted one.
- Obs.: Chrome's affinity was not read directly. The change in results
  is the evidence that it was inherited.

**No exact small fix exists in src/.**
- A page cannot set thread affinity.
- Obs.: shrinking gf's slice pool from 8 to 4 (`POOL_MAX` in a temp copy
  of `src/render/gpu_field/gf_worker.ts`, `hc >= 16 ? 4`) gave 14.04
  against 14.36 in the same batch (`apps4/`). That is about 2%, about the
  spread between runs, and gf's work and latency stayed the same.
- Throttling or pausing gf during a drag changes how often the picture
  updates. That is a look decision for Levi, not a technical one.

### 2. WASM collision: exact, and faster in every run

**The port.**
- `coll.ts` is an AssemblyScript 0.27.31 port of applySegmentCollision:
  768 lines plus a 296-line glue (`coll_glue.ts`), against the JS
  function's roughly 630 lines (`forces.ts:507-1137`).
- The module is 9,721 bytes, built with `-O3 --runtime stub --noAssert`.
- f32 values load into f64, the f64 add/sub/mul/div/sqrt run in the JS
  order, and the results store back as f32. There is no FMA and no
  fast-math.
- The glue copies the arrays into linear memory and back on every call,
  at about 0.047 ms per substep.

**Exact (Obs.).**
- Check mode ran 6400 of 6400 calls per link with 0 byte mismatches.
- bench_w's digests are equal to master's at all 16 checkpoints on A and
  L, in Node and in the browser worker.
- In the app (`exact_app.mjs`, A_4 at `&phw=0`, 2 loads each), master and
  the WASM build slept in the same state: sim 6.8833 and `all` c1e84ae9.

**Speed (Obs.).**

| Where | Link | M | CW (WASM) | CW/M |
|---|---|---|---|---|
| Node | A | 10.27 | 9.28 | 0.904 |
| Node | L | 5.05 | 4.63 | 0.916 |
| Browser worker | A | 10.35 | 8.92 | 0.862 |
| Browser worker | L | 5.10 | 4.41 | 0.864 |

- The collision call alone, copies included, in the browser worker: CW/CJ
  0.828 on A and 0.749 on L.

**In the app, A_4 drag (Obs.):**

| Batch | m (sim/wall) | w, WASM (sim/wall) | w/m |
|---|---|---|---|
| app1 | 14.04 (0.573) | 11.41 (0.704) | 0.81 |
| app2 | 14.01 (0.574) | 11.18 (0.718) | 0.80 |
| aff_free | 14.18 (0.565) | 11.44 (0.701) | 0.81 |
| aff_even (pinned) | 12.67 (0.637) | 10.76 (0.748) | 0.85 |

- sim/wall rises by 23 to 25%.
- With gf paused, WASM gave 10.10 to 10.14 and sim/wall 0.80.
- Drag fps is unchanged at about 55, and rest stays at 0 phys/s.
- The first sleep comes at about 10.1 s against about 12.0 s.
- Inf.: the first sleep comes earlier because the worker reaches sim time
  sooner.
- Obs.: the app's WASM gain (about 19%) exceeds the bench's (about 14%).
- Inf.: it is larger under contention.

**Not wired into src/.** It is exact and faster in every run, but not
small: it adds a toolchain and a second implementation. That is Levi's
call.

### 3. What a production port would touch

- **Build.** It needs an asc step: a devDependency plus a prebuild or
  Vite plugin, or a committed `.wasm` with a test that rebuilds and
  compares it.
  - The probe embedded the module as base64 in TypeScript.
  - Vite copied it into three chunks: gf_worker, index and
    physics_worker. Inf.: that is through gf_worker's imports of
    `src/physics`.
  - Ship it once instead, as one asset (`new URL("./coll.wasm",
    import.meta.url)`), or keep the base64 out of every chunk that does
    not step physics.
- **Worker start-up.** A synchronous `new WebAssembly.Module` of 9.7 KB.
  Not measured. Inf.: well under the worker's existing start-up.
- **The in-thread fallback** (`phw=0`, or a worker that cannot start)
  must use the same module.
  - A fetched asset needs async init before the first step, which
    touches how PhysicsCore starts on main.
  - Keep the JS function as the path for when no WebAssembly is
    available. It gives the same bytes.
- **Memory.**
  - Keep the per-call copies. They cost 0.047 ms per substep, about 0.4%.
  - Moving ParticleSystem's positions, prev, zPos and the rest into
    linear memory makes them views. `memory.grow` detaches those views,
    so the port would need one allocation at the maximum size, or new
    views after every grow.
  - `snapshot.ts` must keep transferring copies: wasm memory's buffer
    cannot be transferred.
  - With the copies, the host seam (`physics_host.ts`, `worker_host.ts`,
    `host_seam.test.ts`) and the snapshot layout stay unchanged.
- **Tests.**
  - The goldens (`byte_identity`, K87, the dailies) stay untouched and
    must pass with WASM on.
  - Add a JS-against-WASM agreement test: the glue's check mode in
    vitest, which Node runs with WebAssembly, on A, L and the golden
    links.
  - Extend the K108 determinism test to `coll.ts`.

### 4. Risks

- **Two implementations to keep in step.** Every change to
  applySegmentCollision needs both edits, and only the agreement test
  catches drift.
- **Exactness checked only on V8** (Chrome 158 and Node 23).
  - Inf.: wasm's f64 arithmetic and its f32 demote and promote are
    exact by the spec, so Firefox and Safari should match. Not run.
  - NaN payloads can differ by engine, which matters only if a NaN ever
    reaches state.
- **Toolchain upkeep.** AssemblyScript is pinned at 0.27.31, and an
  upgrade can change the generated code. Its arithmetic stays the same
  without fast-math.
- **Measured on the desktop only.** The phone (Pixel 11, ARM) is not
  measured.
- **The gain overlaps the contention.** Pinning cut WASM's relative gain
  from 0.81 to 0.85. With gf quieter during drags, part of the WASM gain
  shrinks, and the two still compound: gf paused with WASM gave 10.1
  ms, sim/wall 0.80.

### Residuals and open questions

- Master's in-app drag measured 12.1 in s1 (about 16:54) and 14.0 to
  14.4 in s2, at 17:53 to 18:34, on one machine.
  - The settle's sim/wall matched (0.623 against 0.627), but gf's
    per-pass costs were about 20% higher in s2.
  - Inf. candidate: the OS placed the threads differently. The pinned
    runs land on 12.5 to 12.7, close to s1's 12.1. Not tested.
- `app2/w-r2` printed `sleep@ -` while its `rest.asleep` was true and
  rest was at 0 phys/s. Not investigated.

### Next

Levi decides two things:
- Whether to port the WASM collision (section 3).
- Whether gf may throttle or pause its slice workers during a drag. That
  is a look decision: master went from 14.0 to 12.1 to 12.8 with gf
  paused.

Either one is its own stage, restarted from this handoff.
