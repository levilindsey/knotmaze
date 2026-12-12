# K1805 s6: the build-time table, lazy calls, and the layer order

Plan: `docs/design/K1805_webgpu_port.md` (section 7). s2 landed the first
picture under `gfb=wgpu` (cold first picture on A_4 6.35 s against 17.6 s
WebGL in the same hold; its Handoff and "Follow-up" are in
`docs/design/K1805_s2_brief.md`). s3 landed the build-time WGSL table
(`src/render/gpu_field/wgsl/`, `gfWgsl()`), unused so far. s4 (branch
`k1805-s4`, Handoff in `docs/design/K1805_s4_brief.md` there, kit
`.claude/probes/K1805/s4/`: `rw34.mjs`, `eager34.mjs`) found why pass A
draws 1.65x slower on WebGPU: naga's GLSL front end evaluates a call on
the right of `&&` / `||` on every pixel.

## This stage

Worktree `.claude/worktrees/k1805-s6 -b k1805-s6 origin/master`
(`npm ci`). In order, each committed before the next:

1. **Adopt the table** (s2's Follow-up lists the four steps):
   `GfWg.want` tries `gfWgsl(src)` first (the table imported dynamically,
   so the default page does not grow), the worker translation stays as
   the fallback on a miss and uses `wgsl/translate.ts`;
   `gf_wgpu_port.ts` goes. Log each miss. Say whether every program of
   A_4, D_1, L and the daily hits the table on this desktop, and what a
   miss costs.
2. **The lazy-call rewrite (`sc`)** as a GLSL pre-pass in
   `wgsl/translate.ts`, applied to the WebGPU route only (WebGL's
   shader text does not change). Unit test on the table build: 0 eager
   calls in every program's WGSL (s4's `eager34` count), 0 ifs the
   rewrite could not handle.
3. **Request the rest form's programs during the reveal**, as WebGL's
   `priority()` does, so no pipeline is first asked for when the reveal
   ends.
4. **The layer order**: gf's WebGPU canvas under a transparent Pixi
   canvas (the plan's layout), so the markers and Pixi's other layers
   draw over the threads as on WebGL.
5. Measure under the perf lock (fresh profile per load, interleaved,
   n >= 5): cold first picture on A_4 and the daily, the second visit
   (s2: 0.84 s slower than WebGL; the table should remove the
   translation), and no key against master (must not be later). Run
   `pwsh scripts/gf_same/gf_same.ps1` and report its counts before and
   after. Without the key: 0 px, `npm test` and `npm run build` green.

Land-ready when 1-4 hold, the no-key path is unchanged and the keyed
cold first picture is not later than s2's. Not in this stage: the
programs outside gf's passes (backdrop, ripple: s7), device loss and the
start gate (s8), the phone (s9), the default (s11).

Another agent works on the sameness kit in `.claude/worktrees/k1805-s5`
(`scripts/gf_same/`): do not edit those scripts; report what you need.

## Rules

- PowerShell only, absolute paths (in .NET file calls too); only your
  worktree. Commit WIP at every milestone; never push; never edit
  LEDGER.md. Probe tools tracked with `git add -f`, outputs untracked.
- Perf lock through `scripts/perf_lock.ps1`, holds under 25 min; wait
  for a held lock inside ONE blocking command and do unlocked work
  first. Run `npm test` outside a measurement hold.
- Never use Chrome's `--virtual-time-budget`. Never terminate the gf
  compile worker mid-link. Never show the old renderer. Never touch the
  phone. Delete only what your own kit created, by exact name.
- Stop when land-ready or at 2 h wall clock (`Get-Date` now and at each
  milestone). Then commit, append a `## Handoff` here and report: the
  tables, what is left, a `Ledger items` list and the handle fields.

## Handoff

2026-12-12, stopped at the 2 h cap (started 02:06). Steps 1-4 are done. Branch `k1805-s6`, never pushed.

**Not declared land-ready.** Three open points:
- **Cold first picture:** it is under s2's bar in hold C (A_4 5.70 s, daily 5.67 s, n 3, equal to keyed master
  paired) but over it in hold A (7.08 and 6.96, n 5, under load).
- **No key, pictures:** the daily's no-key picture was not shot.
- **No key, load:** "not later" is not shown at n 5 under load.
- Step 3 holds by its test, but one of the daily's pipelines ends 0.9 s after the reveal (hold C, below).

Commits (70b397160..):
- 5c31833a3 step 1: GfWg takes the build's WGSL table first and falls back to a worker translation on a miss, with a
  console.warn. `gf_wgpu_port.ts` is gone.
- 54a4a34fe step 2: `sc` in wgPort, WebGPU only (505 ifs over the 25 fragment programs; naga's hoisted calls right
  of && / || go from 620 to 0). The table test (`test/render/gpu_field/wgsl_table.test.ts`) pins 0 hoisted calls and
  0 ifs left.
- 373a0c119 step 3: `wgWant` asks for the rest form's pipelines during the reveal, in priority()'s order.
- 390dfc755 step 4: gf's canvas is fixed at z-index -1 under Pixi's see-through canvas; the page ink moves to gf's
  canvas while it shows.
- 23a03b7ce: `virtual:gf-wgsl` is classed as build tooling for the K122 notices guard.
- 75eb3e9dd, a3b6e2398: probe tools in `.claude/probes/K1805/s6/` (`wgcold6.mjs`, `hold6.ps1`, `coldsum6.mjs`).

### Step 1: the table (observed)

- Every program hit the table, with 0 misses:
  - hold A's cold A_4: 34 of 34;
  - hold A's second visit: 25 of 25;
  - hold A's cold daily: 35 of 35;
  - hold C (the change, keyed): A_4 cold 21 of 21, A_4 second visit 15 of 15, daily cold 24 of 24.
- The change's kit run (A_4, D_1, L on gl and wg) logged no "no table entry" warning.
- The 26 table entries all built a pipeline (the kit's `pipes.txt`: 26 ok; creation from 22 ms to 21.6 s).
- What a miss costs, taken from s2's numbers (not measured here):
  - naga's 2.1 MB wasm and a worker start-up;
  - up to about 1.03 s from request to WGSL cold, 0.62 s on the second visit.
- `gf_wgpu_worker` (about 17 kB) is still emitted for misses.
- Bytes on the default page (no key), observed in the build: index +35 B, gf_app +1,604 B.
- Only under the key (inferred from the code): a lazy table chunk of 3,904 B and the WGSL json.
- The json assets add 1.3% to the build (9.02 MB total).

### Step 5: cold first picture (hold A, observed)

Fresh profile per load, n 5 per cell, kinds interleaved with the order rotating by round. "full" is the full set's
first draw, in s from navigation.

Load: another agent's Chrome (k1832) used about 1 core of 24 throughout. WebGL and master are also slower than in s2
(s2's A_4: m 18.48, gl 17.63). Read the absolute numbers against that.

**A_4, browser just launched**

| kind | full med (s) | range (s) |
|---|---|---|
| m (master, no key) | 25.97 | 17.08-30.91 |
| gl (change, no key) | 20.71 | 14.24-32.01 |
| wg (change, key) | 7.08 | 6.77-8.54 |

- gl - m, paired: median -10.20.
- wg - gl, paired: median -13.94; wg faster in 5 of 5.
- wg medians:

  | adapter | device | comp | lcomp | pass 1 | pass 2 | pass 3 | first draw |
  |---|---|---|---|---|---|---|---|
  | 0.94 | 0.97 | 1.24 | 1.67 | 4.45 | 5.41 | 6.98 | 7.01 |

- s2's passes were 4.00 / 4.63 / 6.32.
- Last pipeline minus reveal end: median -0.05.

**A_4, second visit (open2)**

- gl 1.39 (1.35-1.89); wg 2.24 (2.01-3.58).
- wg - gl, paired: median +0.73; wg slower in 5 of 5. s2 was +0.84.
- wg: device 0.51, every program translated by 0.53, passes at 1.54 / 1.89 / 2.17.

**daily, browser just launched**

| kind | full med (s) | range (s) |
|---|---|---|
| m (master, no key) | 21.50 | 17.23-29.40 |
| gl (change, no key) | 24.71 | 18.00-30.40 |
| wg (change, key) | 6.96 | 5.73-10.18 |

- gl - m, paired: median +1.38; gl faster in 2 of 5.
- wg - gl, paired: median -17.75; wg faster in 5 of 5.
- wg passes: 4.08 / 5.11 / 6.85.
- Last pipeline minus reveal end: median -0.58, all 5 negative.

### Step 5: hold C, keyed change against keyed master (observed)

`out/cold6e`, 03:53-03:58, `-Kinds wg+mw`, 4 min budget. mw is master 70b397160 with `gfb=wgpu`: s2's runtime
translation, no `sc`, no wgWant. I did not record the machine's load for this hold.

Runs `cold6c` and `cold6d` are void. A comma in `-Kinds` broke through perf_lock, and then hold6's `$kinds` was
the same variable as `$Kinds`, so those loads ran as kind "wg mw": no key, the change's gl. Both are fixed in
hold6.ps1.

| link, variant | wg (change, key) | mw (master, key) | wg - mw paired |
|---|---|---|---|
| A_4 cold | 5.70 (5.60-5.79), n 3 | 5.70 (5.60-6.20), n 4 | +0.04 (0.00, 0.04, 0.05) |
| A_4 second visit | 1.97 (1.95-2.02), n 3 | 2.01 (2.01-2.03), n 4 | -0.04 |
| daily cold | 5.67 (5.65-5.72), n 3 | 5.68 (5.56-5.71), n 3 | +0.04 (0.09, 0.04, -0.04) |

- wg on A_4: device 0.92; passes 3.69 / 4.40 / 5.60; first draw 5.62.
- mw on A_4: device 0.94; passes 3.90 / 4.44 / 5.68; translation done by 1.02.
- Last pipeline minus reveal end, median:
  - wg A_4 -0.35;
  - wg daily **+0.91** (0.84, 0.91, 0.95), against hold A's -0.58;
  - mw -6.18 and -7.31 (master asks for no rest form).

Inferred, not tested:
- In this hold, translating at runtime (master) and taking the table (the change) give the same cold first picture.
  Master's translation ended at about 1 s, before the first pipeline was needed. So the table neither helps nor
  hurts cold here. Pipeline creation sets the time.
- `sc` costs no measurable FXC time at n 3: wg and mw pass times agree within 0.2 s.
- Hold A's 7.08 / 6.96 were the load. Not tested: hold A and hold C were not run in one hold.
- The daily's +0.91 measures when the pipeline was ready, not when it was asked for.
- Observed after the table above, from the jobs' `at` in `dy_wg_launch_r1..3.json`:
  - No program was first asked for at or after the reveal's end, so step 3's test holds.
  - The late one is a `pass` program asked for at 5.64-5.66 s. It was ready at 13.93-14.11 s, about 8.3 s of
    pipeline creation. The reveal ended at 13.08-13.18 s.
  - Not checked: whether the rest form waited on it at the reveal's end (a held frame or a hitch).

Inferred, not tested:
- With the table, translation ends at device time (about 1 s). It is off the cold critical path, so the cold
  first picture is FXC pipeline creation.
- Why the passes come 0.5-0.7 s later than s2's has two candidates: the load, or `sc`'s added control flow
  lengthening FXC's compiles.
- On the second visit, translation is gone (0 misses, translated at device time), but wg is still 0.73 s behind gl.
  So s2's guess that translation was the cost is wrong: what remains is pipeline creation, about 1-1.6 s after the
  device, which the second visit does not get cheaply.
- No key against master, cold: no paired difference stands out of the spread (-10.20 on A_4, +1.38 on the daily, each
  with 14-17 s of range under load). n 5 cannot show "not later" at this noise. The no-key path changes only the
  imports and a few branches under `gfb === "wgpu"` (from the diff).

### Step 5: no key, pictures and suites

- **0 px without the key, m (master) against s (the change), observed.**
  - Hold B, s2's `capwg.mjs` + `cmpwg.mjs`: A_4, D_1 and L each read px 0, over24 0, max 0, gl/gl. The view gate
    passed and the hashes were equal.
  - The daily was not shot: the capture ran into the hold's 21 min limit and was killed there, a browser kill.
- `npm test` green on 23a03b7ce: 290 files, 3530 tests. `npm run build` exits 0.
- From the diff: the only new call the no-key path makes is `backdrop(false)` in gf_app's detach. It does nothing
  unless the key hid the backdrop. Everything else sits under the key.

**The kit (`gf_same`), gl against wg, observed.** Before = master 70b397160, with s2's runtime translation and no
`sc`. After = the change, with the table and `sc`.

- Integer lanes and gf's output bytes are the same counts before and after on all six scenes.
  - A_4 rest: cj.w 158 and half.w 10 mismatches; o0 3070, o1 54, o2 0, oSh 225 bytes differ.
  - The other scenes match too, field by field.
  - Inferred: `sc` and the table leave the field's numbers where s2's port had them. Not tested directly: the two
    runs' wg captures were never compared against each other.
- **Float64 reference (`ref.mjs`), after:** PASS on all 8 scenes, daily included. That is 1.1-1.7M px judged per
  scene with 0 fail: |wg - f64| <= |gl - f64| + 1/255.
- **Float64 reference, before:** PASS on the 6 scenes it has, judged on 625-1174 px each.
- **The canvas, before:** 99.94-99.98% of pixels within 2 levels; 494-1381 px beyond 2 per scene; FAIL by the kit's
  bar (as s5 found).
- **The canvas, after:** only 13-47% within 2 levels; 1.1-1.8M px beyond 2, and 1.6-1.75M px differ outside the
  rect.
  - The sampled pixels read gl 229,225,218 against wg 21-34,27-40,40-52: gl's backdrop against the page ink.
  - Inferred: this is step 4's missing backdrop (s7), not the field, and the canvas bar cannot pass under the key
    until s7.
- Self-controls, before: gl against gl2 and wg against wg2 were exact on all 6 scenes.
- The before run has no daily (see below). The after run had no second tags: I ran gl and wg only.

### What is left

- Confirm hold C's cold numbers at n 5, with the load recorded. Then shoot the daily's no-key picture
  (`capwg.mjs` with `LINKS=daily`, m against s).
- The daily's slow `pass` pipeline. It took about 8.3 s in hold C and ended 0.9 s after the reveal: find out which
  program it is, and whether the rest form waits on it.
- The no-key load at n >= 5 on a quiet machine.
- WebGPU's second visit: pipeline creation (about 1-1.6 s after the device) keeps it 0.73 s behind WebGL. The
  candidates are a pipeline cache (Dawn's blob cache across loads), and fewer or smaller first programs.
- "No flash" on the key path (gf's canvas taking over from the loader) was not checked by eye or probe.
- There is no backdrop under the key until s7. The markers draw over the threads (observed in the step 4 probe
  shots).

### For the kit's owner (s5)

- A single `-Pairs gl:wg` reaches `cmp.mjs` one character at a time. `$pairList` is a scalar string when the split
  yields one item, and `@pairList` splats it per character, so every comparison reads "missing capture". Wrap it:
  `$pairList = @($Pairs -split "," | Where-Object { $_ })`. I called `cmp.mjs` and `ref.mjs` directly instead.
- The master run (`s6-before-70b397160`) hung at the daily's wg tag:
  - Chrome logged "Failed to create WebGPU Context Provider", with the GPU process's crash count at 3;
  - I killed that run's own processes (its pwsh, cap.mjs, its Chrome, its server) and deleted its profile by exact
    name, so its daily counts are missing;
  - this was a browser kill, not an app-level terminate of the gf compile worker.
- The kit's `src-23a03b7ce` worktree (under `.claude/probes/K1805/kit/`) is left in place. Delete its junctions
  before removing it.

## Handoff 2

2026-12-12 04:00-04:20, one agent, quiet machine (no other agent measuring). Build for all three checks: `23a03b7ce`
(`$env:TEMP\k1805s6-b\23a03b7ce`; `git diff 23a03b7ce HEAD -- src` is empty) against master `70b397160`. Logs (untracked):
`.claude/probes/K1805/s6/out/holdC/`, `out/holdN/` (loads.txt, load.txt, json per load), `out/cap7/`, `out/cap7_cmp.txt`.
Fresh profile per cold load, kinds interleaved, order rotating by round, n 5. Probe kit unchanged.

CPU load (all-machine %, 5 x 1 s samples, observed): hold C start 17.2 (11,13,2,48,12), end 11.4; no-key hold start
12.2, end 23.2 (23,17,47,2,27); the capture was not sampled.

### 1. Hold C, keyed change (wg) against keyed master (mw), seconds to the full first draw

| cell | wg med (range) | mw med (range) | wg - mw paired med | wg faster |
|---|---|---|---|---|
| A_4 cold | 5.61 (5.51-5.76) | 5.64 (5.63-5.87) | -0.13 (+0.13 -0.24 -0.01 -0.13 -0.21) | 4 of 5 |
| A_4 second visit | 1.97 (1.96-1.98) | 2.01 (1.97-2.01) | -0.03 | 5 of 5 |
| daily cold | 5.63 (5.60-5.68) | 5.67 (5.52-5.94) | -0.04 (+0.11 -0.04 -0.06 +0.03 -0.30) | 3 of 5 |

- Table: 0 misses in every wg load. Observed: wg last pipeline minus reveal end: A_4 -0.48 s; daily **+0.79 s**
  (0.75-0.94, all 5), so the daily's slow `pass` pipeline is reproduced (not diagnosed here).
- Bar (keyed change's cold first picture not later than keyed master's): **met** at n 5 on A_4 and the daily. The
  differences are small (0.04-0.13 s) and inside the spread; "not later" is shown, "earlier" is not.
- Inferred: the table's gain is small because master's translation finished at about 1 s, off the critical path.

### 2. No key, cold, change (gl) against master (m), seconds to the full first draw

| link | gl med (loads) | m med (loads) | gl - m paired med (per round) | gl faster |
|---|---|---|---|---|
| A_4 | 15.60 (16.10 15.50 15.74 14.79 15.60) | 15.05 (14.65 15.05 15.09 15.97 14.48) | +0.65 (+1.45 +0.45 +0.65 -1.18 +1.12) | 1 of 5 |
| daily | 15.16 (16.05 14.48 15.16 14.90 15.24) | 15.39 (15.39 16.06 16.99 15.12 15.22) | -0.22 (+0.66 -1.58 -1.83 -0.22 +0.02) | 3 of 5 |

- Bar (change not later than master, paired): **not met on A_4** (later in 4 of 5, median +0.65 s, about 4%); **met on
  the daily** (-0.22, 3 of 5, within noise). n 5 is thin and the machine was at 12-23% load, but both medians were
  taken together in one interleaved hold, so the A_4 gap is observed, cause unknown. Candidate (inferred, not tested):
  the change's added code and imports on the gl path, or noise. The no-key path was said to differ only under
  `gfb === "wgpu"` plus `backdrop(false)` in detach; that does not explain 0.65 s, so a repeat (n 10) before
  trusting it either way is advised.
- Context: both are 15-16 s, far below hold A's 21-26 s (that hold ran next to another agent's Chrome).

### 3. The daily's no-key picture, master against change

- `capwg.mjs` (LINKS=daily, SIMT 40, as the Handoff's A_4, D_1, L) then `cmpwg.mjs`: view gate passed, physics hash
  equal (47e9c2f3), **px 0, over24 0, max 0**, backends gl/gl. Capture took 226 s. Bar: **met**.

### Left
- A_4 no-key cold, change vs master: repeat at n 10 to see whether +0.65 s is real, then find the cause if it is.
- Unchanged from Handoff: the daily's late `pass` pipeline, the second-visit gap, no backdrop under the key (s7).

## Handoff 3

2026-12-12 04:20-04:30. Same builds (`23a03b7ce` change gl, `70b397160` master m), A_4 no key, n 10, perf lock, fresh profile
per load, order alternated each round (gl first in odd rounds, m first in even). Logs (untracked):
`.claude/probes/K1805/s6/out/holdN10/` (loads.txt, load.txt, json per load). CPU load (observed): start 8.2% (20,0,0,0,21),
end 25.0% (6,13,70,11,25).

| round | gl (s) | m (s) | gl - m |
|---|---|---|---|
| 1 | 15.91 | 16.19 | -0.28 |
| 2 | 14.84 | 15.85 | -1.01 |
| 3 | 15.69 | 15.67 | +0.02 |
| 4 | 15.05 | 17.14 | -2.09 |
| 5 | 16.90 | 16.10 | +0.80 |
| 6 | 16.07 | 15.08 | +0.99 |
| 7 | 16.45 | 17.85 | -1.40 |
| 8 | 17.83 | 17.77 | +0.06 |
| 9 | 16.42 | 17.15 | -0.73 |
| 10 | 17.98 | 15.76 | +2.22 |

- Medians: gl 16.25, m 16.15 (means 16.31 and 16.46). Paired gl - m median **-0.13 s**; the change was later in **5 of
  10** (needs 7). **The +0.65 s of Handoff 2 does not hold**: observed, it was noise (round-to-round swings of +-2 s).
  Verdict on check 2 for A_4: not shown later; "not later" met on the medians, not distinguishable at this noise.
- Per phase: the kit logs only the first pass (pass1 = full), the shown time and rvOn for a gl load (`wg` is null;
  there is no shader link start/end in the json). pass1 med gl 16.25 / m 16.15; shown minus pass1 med 0.039 / 0.091; errors
  0 in all 20 loads. So no phase can be named later; the whole time is the first pass, as before.
- The gap did not hold, so the diff was not read line by line. Cheap build checks (observed, `$env:TEMP\k1805s6-b`):
  - total build 14,316,847 -> 14,437,877 B (+121 kB, 58 -> 59 files); js 3,176,401 -> 3,184,342 B (+7.9 kB, 19 -> 20);
  - index.js +35 B, gf_app.js +1,604 B, gf_wgpu_worker 14,690 -> 17,088 B (a worker, loaded on a miss only);
  - new `table-BNnHOT5q.js` (3,904 B) is imported only inside `lookup()` in gf_app (`this.table ??= import("./table-...")`),
    which runs on the WebGPU path (inferred from the code: lookup is the WGSL table's call, made under the key);
  - the `gfw-*.json` assets differ in size from master's names (hashes changed with the WGSL; they are 17 files of
    ~0.2-0.47 MB, fetched by the worker/key path; not requested on the no-key page in the loads' request logs was NOT
    checked, so that stays inferred).
- Not done: the list of requests of both builds (the kit does not log them).
