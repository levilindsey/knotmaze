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

## Handoff (2026-12-12, the claude agent for K1805 s3)

Branch `k1805-s3` (worktree `.claude/worktrees/k1805-s3`), commits
8b646ccc1, a8917665c, 3529ebf5e, 3a62d92de and this one. Land-ready by
the bar: `npm test` and `npm run build` green, the table in `dist`,
nothing a default load fetches changed (numbers below).

### What landed

- `src/render/gpu_field/wgsl/translate.ts`, pure TS:
  - `wgResolve` resolves the `#if`/`#ifdef` blocks first.
  - `wgPort(src, stage)` gives GLSL ES 300 as Vulkan GLSL 450 plus the
    manifest (`WgLayout`):
    - the loose uniforms become one std140 block, `Loose`, at binding 0,
      each with its byte offset;
    - `GfU` is at binding 1 when the program reads it (`uboSize` 65536);
    - each sampler becomes a texture at binding 2 and up, with its
      sample type (`uint` or `unfilterable-float`);
    - one sampler, `gSmp`, sits after the textures;
    - `gl_VertexID` becomes `int(gl_VertexIndex)`;
    - there is no Y flip in the source.
  - `wgTranslate(naga, src, stage)` runs naga's GLSL front end and emits
    WGSL. `wgCheck` parses and validates that WGSL again.
  - `wgKey` is the SHA-256 hex of the exact GLSL text (crypto.subtle).
  - The entry is `WgEntry {v: 1, stage, wgsl, layout}`.
  - It is a compatible superset of s2's `gf_wgpu_port.ts`: the same
    exports, plus a `sample` field per texture and a stage argument.
- `sources.ts`: `gfDefaultSources()` builds the app's pass on a fake GL
  context, as `gf_home_glsl.test.ts` does, with home, the corner retry
  and pack on, and the default tiers. It covers:
  - the block route (65536-byte limit) and the texture route;
  - the look as halves (C, A, B) and as one whole program, since under
    WebGPU the backend picks the form;
  - the quick tier, though it is opt-in;
  - the two packed composites (`packComp`) and `GF_VS`.
  That is 26 distinct texts. `compileSources()` hands GL 17 entries
  per configuration with halves on and 13 with them off
  (`.claude/probes/K1805/s3/count.ts`).
- `table_build.ts`: `gfWgslRows(naga, sources)`.
- `vite_plugin.ts`, wired in `vite.config.ts` for the app build and,
  with `emitAll: false`, the worker build:
  - At build start it loads `table_build.ts` through Vite's
    `runnerImport` and translates with naga-wasm's Node entry.
  - It emits each entry as `assets/gfw-<key16>-<hash>.json`.
  - `virtual:gf-wgsl` maps each key to its asset URL.
  - The dev server answers `/@gf-wgsl/<key>.json` and drops its copy
    when a source file changes.
  - A translation failure fails the build.
- `table.ts`: `gfWgsl(glsl)` hashes the text, looks it up and fetches
  the entry. It is memoized per text. It returns null when there is no
  entry or the fetch fails; the caller then translates at run time.
  Nothing imports it yet.
- The suite, `test/render/gpu_field/wgsl_table.test.ts`, has 8 tests:
  - every source translates, and its WGSL validates again;
  - each key is the SHA-256 of its text;
  - coverage, using an independent recording of every `shaderSource`
    across block and texture routes, quick on and off, and halves on
    and off: no source lacks an entry;
  - each binding layout matches the WGSL's declarations, with std140
    alignment;
  - `gl_VertexID` and `gl_FragCoord` are handled;
  - a real Vite build of `table.ts` emits 26 hashed assets, a stubbed
    fetch reads them back equal, an unknown text gives null, and the
    chunk holds only the map;
  - naga-wasm passes the K122 notices check;
  - naga rejects bad WGSL and bad GLSL.
- naga-wasm 31.1.0 is a dependency (MIT OR Apache-2.0, with LICENSE-MIT).
  s2's run-time fallback needs it in the browser.

### Numbers (observed unless marked)

- The suite, run alone and unlocked: 4.6 s for the file, 3.0 s of it in
  tests. That covers translating and checking 26 sources plus one Vite
  build of `table.ts`.
- Install, unlocked: `npm ci` took 9.2 s. naga-wasm adds 1 package
  (its wasm is 2,119,053 bytes) and installed in 1.5 s.
- The locked A/B (`.claude/probes/K1805/s3/measure.ps1`) ran under the
  perf lock, 00:54 to 01:07. Other agents' unlocked work ran on the
  machine at the same time.
  - The two sides:
    - "with" is the branch.
    - "base" is the branch with origin/master's `vite.config.ts` and
      without `wgsl_table.test.ts`.
  - The sides were interleaved, 2 reps:

    | | rep 1 | rep 2 |
    |---|---|---|
    | `npm test`, with / base | 172.7 / 166.9 s | 211.1 / 204.2 s |
    | `npm test`, added | +5.8 s | +6.9 s |
    | vitest Duration, with / base | 148.9 / 142.3 s | 186.1 / 181.0 s |
    | `vite build`, with / base | 7.6 / 3.2 s | 6.8 / 3.3 s |

  - So the branch adds about 6 s to `npm test` and about 4 s to the
    Vite build, which is the plugin's build start.
  - Rep 2's "with" run failed (exit 1), for two reasons:
    - `wgsl_table`'s `beforeAll` ran past vitest's 10 s hook default.
      This commit gives it 120 s.
    - `test/render/field/g2.test.ts` ran 158 s, past its own 120 s
      limit. That test is master's and untouched here. The run's summed
      test time was 2228 s, against 1385 to 1460 s in the other three
      runs, so the machine was busier then (inferred).
- After the timeout fix, unlocked: `npm test` passed (290 files, 3528
  tests, vitest 150.3 s), and `npm run build` was green.
- `dist`:
  - It has 26 `gfw-*.json` files, 8,910,316 bytes in all (928 to 462,737
    each).
  - Comparing the A/B's two `dist` folders:
    - 24 of the 30 other files are byte-identical.
    - The other 6 are `index.html`, `credits.html` and the `index`,
      `gf_app`, `browserAll` and `webworkerAll` chunks. They differ only
      in the build stamp. The base build ran with a modified
      `vite.config.ts`, so its stamp carries the `+` mark and a build
      minute 4 later. That renames the chunks that hash it.
    - Once chunk names, the `+` and the time are normalized, the 6 are
      equal.
  - No `gfw-` or `gf-wgsl` name appears in `index.html` or any JS chunk.
  - So a default load downloads nothing new and draws the same pixels.
    This is inferred from identical code: there was no browser capture.
- naga-wasm passes the K122 notices check ("MIT OR Apache-2.0"), and the
  notices suite passes 51/51.

### What is untested

- The fetch in a real browser and from the gf worker's bundle. In a
  worker chunk, `import.meta.ROLLUP_FILE_URL` is only inferred to
  resolve, because nothing imports `table.ts` yet.
- Whether Chrome's Tint accepts the WGSL. Only naga has validated it.
- The dev server's middleware and its invalidation.
- Whether a Linux CI build gives the same keys. The keys hash the text
  the builders make, so they are expected to match (inferred).
- Pixels. Nothing draws through the table in this stage.

### Next

- Merge.
- s2 then switches `gf_wgpu_worker.ts` to `wgsl/translate.ts` and calls
  `gfWgsl(glsl)` first, keeping run-time translation as the fallback.
  It deletes `gf_wgpu_port.ts`.
- Check the fetch path in a browser (the first set's three fetches on
  the cold path).
- Residual: the notices suite's real-build test now runs the
  translation too (about +3 s CPU).
- Residual: each deploy uploads about 8 MB more of gfw assets.
