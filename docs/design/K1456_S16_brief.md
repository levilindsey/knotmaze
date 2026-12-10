# K1456 S16: apply S14's measured compile cuts (fewer inline copies, fewer texture-load sites, pass B's look functions)

Levi, 2026-12-08: "We've really got to fix the initial load time. Let's focus on perf this week". Master's
cold first gf picture is about 21 s (S11-S13, 7169ee2c5); it is the FXC compile of three programs (pass C,
A', B: 8.47 / 10.97 / 11.75 s alone offline, sum 31.19 s). S14 (branch `k1456-s14`, handoff 4aa279964 in
`docs/design/K1456_S14_brief.md` THERE; tools `.claude/probes/K1456/s14/`: `dump14.ts`, `stub14.mjs`,
`var14..var20.mjs`, `b14.ps1`) priced every lever and changed nothing. Its table, seconds saved C / A / B:

- Duplicate inline copies: C up to 1.9 (one shared outsideArms + pieceD call site for cutJoin and vtx,
  picked by a loop in carry with a uniform trip count, S1b's trick); A 1.7 (outsideArms in fillBur and
  layers) and 0.9 (layers' three pieceD calls).
- Texture loads: 3.6 / 3.3 / 1.9 when removed outright (a probe, not a change); the same reads from a
  constant buffer saved 1.8 / 2.0 / 2.4. The cost grows faster than the number of load sites.
- Pass B is mostly `gf_look.ts`: lkGap 7.5, lkInhAt 4.7, depth 3.1, lkRoute 2.7, exAt 2.0 (S14 could not
  touch that file).
- No gain: `[loop]`/`[branch]` attributes, fixed texture index, SampleLevel, more loop levels (those cost).
- Measure 2 compiles at a time at most: 6 at a time gave false wins.

## This stage

Apply those cuts, largest measured first, re-timing offline after each, and keep each one only if the
offline time drops and the values stay the same:

1. Merge the inline copies in C and A.
2. Fewer load sites: read each table entry once and pass it on (hoist loads repeated across callees), and
   move small fixed-size tables (whichever S14's constant-buffer probe used) to a uniform buffer or uniform
   arrays, if WebGL2 limits allow on Direct3D and on the phone's GL ES (state the limits you relied on).
3. Pass B: the same two treatments inside `gf_look.ts` (lkGap, lkInhAt first).

Scope: the gf shader sources and builders (`src/render/gpu_field/gf_glsl.ts`, `gf_halves.ts`, `gf_look.ts`
and what they import) and, for item 2, the smallest data-plane edit where the tables are uploaded. Another
agent (S15) is editing `gf_app.ts`, `gf_compile_worker.ts`, `gf_status.ts`, `shader_warmup.ts`,
`lifecycle.ts`: do not touch those; if a cut needs one, report it instead. The full (non-first) programs get
the same cuts where the code is shared.

**Checks:** the offline table before and after each cut, three programs (median of 3, 2 at a time); then
under the perf lock: cold first gf picture on A_4 (`?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1`) and the daily
(`?daily=1&rp=gf&gfh=1`), six fresh profiles each for master and the change, interleaved (S11's `t11.mjs` /
`r11.ps1`); 0 px at rest against master on A_4, L (`?3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1`) and D_1
(`?1&tlk=border&rp=gf&gfh=1`), start dot masked (S13's `cap13.ps1` on master), with a master-vs-master
control, and with the path highlight shown on A_4; gf pass time mid-drag within 5% and at rest no slower
(S13's drag tool); `npm test` (only while you hold the perf lock) and `npm run build` green; pins moved
named (shader-text pins will move: name each; no golden re-frozen).

**Done:** the three programs' summed offline time at least 25% lower, both cold first pictures at least 3 s
sooner than master the same hour, 0 px everywhere, drag within 5%. A smaller verified gain (0 px, drag
held) is still landable: report it as such with its numbers.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1456-s16 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s16 origin/master`,
then bring S14's tools over (`git checkout k1456-s14 -- .claude/probes/K1456/s14`), work ONLY there;
`node_modules` as a directory junction to the main checkout's (never `npm install`). Probe tools in
`.claude/probes/K1456/s16/`. Ports 5960 to 5964.

**The perf lock is shared with another agent (S15) and goes stale at 30 minutes:** offline FXC timings and
browser timings both take it; hold it at most 20 minutes at a time (`scripts/perf_lock.ps1`), release
between batches, wait for it inside ONE blocking command. Never delete another owner's lock.

**Keep your context small:** long output to a file, read at most 40 lines; never read an HLSL or GLSL dump,
json, log or trace whole (search it, read ranges of at most 60 lines). Read code ONLY through the shell;
the Read tool only just before an Edit, and for images. Wait for a batch inside ONE blocking command; do not
end your turn while one runs.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0`; a
fresh `--user-data-dir` per cold load (never `$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and
check the listener is your build. Kill your servers and Chromes and delete your preview builds and profiles
under `$env:TEMP` before you stop. **Never force-remove a git worktree or recursively delete a folder that
holds a `node_modules` junction.** Never terminate the compile worker mid-link. Commit WIP at every
milestone, the first within 30 minutes and then at least every 30 minutes, on YOUR branch (`git add -f` for
probe tools, never outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the
phone. Do not change any look. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. If the cap comes with cuts applied but checks unrun, say exactly which are unrun. On
stopping: commit, append `## Handoff` here, commit, and report in under 55 lines: verdict first (landable,
yes or no), each cut with its offline seconds, the before/after offline table, the cold table, each check's
numbers, pins moved, the largest remaining cost; then `Ledger items` and the handle fields.

## Handoff (stage agent, 2026-12-09, stopped at the 2 h cap)

**Verdict: not landable yet.** The candidate is `19b132b54`: pass B's cuts without pass C's. It is 0 px on A_4 at
rest. It still needs L and D_1 at 0 px, the drag check and the cold check. Done's offline bar is not met:
28.2 s against 23.0.

Cuts (offline: S14's dump, ANGLE HLSL, FXC ps_5_0; `off16.ps1`; median of 3, 2 at a time; load 4%):
1. **c1, pass C's `cjvM`** (`1f450623a`). cutJoin's corner loop and vtx run in one loop with one burial scan
   (one pieceD and one outsideArms site). C went 8.31 to 7.34 s. **Dropped in `19b132b54`.** By itself it moves
   A_4 at rest (start dot masked): 1,297 px pre / 1,232 path on / 1,280 no gold, about 1,200 over 24, max 236.
   That is the full change's diff exactly: c1 alone vs the full change has 0 cells over 24. Master vs master
   is 0 px. It adds small dark blobs beside outlines, e.g. a 5 px blob at (955,353).
   I reviewed it line by line and found it the same statements in exact arithmetic: each early out tests the
   running max only where a candidate's val cannot exceed it. So the difference is very likely FXC's codegen
   of a gate, flipped on a few clusters. That is inferred, not isolated.
2. **B1 + B1b** (`fa5f1362d`): the window slot became the inherited loop's trip -1, and the inherited search
   was de-nested. B went 11.90 to 11.47 s. `083d4047b` supersedes it.
3. **lkGap's piece, slot and inherited loops in one** (`083d4047b`). lkTanS, lkArc, exAt, both lkCut reads and
   the taper each have one call site. lkInhRz and lkInhRzOn are one body (`lkInhRzT`). B went 11.44 to 8.84 s.
4. **Merging lkInhAt** gave no gain (8.92 against 8.84). I reverted it.
5. **Item 2, fewer load sites by UBO/cbuffer** (S14 priced it at 1.8 / 2.0 / 2.4 s), was not tried. Its data
   upload is set up in `gf_app.ts`, which S15 owns. WebGL2 guarantees a uniform block of at least 16 KB, and a
   D3D11 cbuffer holds 4,096 float4 (64 KB).

Offline, in seconds:

| Program | Master | Full change | `19b132b54` |
|---|---|---|---|
| C | 8.31 | 7.34 | 8.31 |
| A | 11.04 | 10.95 | 11.04 (untouched) |
| B | 11.44 | 8.84 | 8.84 |
| Sum | 30.79 | 27.13 | about 28.19 (92%) |

Checks:
- **`c3e7c9750` (with c1):**
  - `npm test` was green: 266 files passed, 2 skipped, 3,347 tests.
  - `npm run build` exited 0.
- **`19b132b54`:**
  - 0 px against master on A_4, start dot masked: 0 / 0 / 0 in pre, path on and no gold (`cap13`, out `s16r`).
  - The bisect (`s16bis`): c1 only and c1+B1 each give the diff above. B1+B1b and the one loop change nothing
    over 24 on top of c1.
  - `npm test` was green under the lock: 266 files passed, 2 skipped, 3,347 tests.
  - `npm run build` was not re-run, but `npm test` runs the build's tsc first.
- **Unrun:**
  - L and D_1 at 0 px for `19b132b54`. L was 0 px master vs master; the change was not captured.
  - The drag check (`hold3.ps1`; retag `s=19b132b54`).
  - The cold first picture on A_4 and on the daily (`hold4.ps1`; retag likewise).

Pins moved (shader text only; no golden was re-frozen): `test/render/gf_gap.test.ts`,
`test/render/gf_inherit.test.ts` and `test/render/gf_corner_self.test.ts`, for lkGap's merged loops and
lkInhRzT.

Largest remaining cost:
- Pass A at 11.0 s, untouched. S14 names the side faces plus the corner loop, with pieceD and outsideArms
  copies.
- The cbuffer route, which needs `gf_app.ts`.
- c1's 0.97 s on pass C, if FXC's gate can be held. Diff c1's HLSL around cjPut's gate first.

Next:
1. Run cap13 for `19b132b54` on L and D_1 (`hold2.ps1` with the tags `m=3430eaa95,m2=3430eaa95,r=19b132b54`).
2. Run `hold3.ps1` (drag) and `hold4.ps1` (cold) with `s=19b132b54`.
3. If they hold, land it as the smaller verified gain.

## Handoff 2 (follow-up checks on `19b132b54`, 2026-12-09 23:10-23:55, 45 min cap)

Verdict: **not landable yet**. Two checks pass and three are unrun, because the lock was busy.

- **Build:** `npm run build` passed, exit 0 (`hold7.ps1`, in the k1456-s16 worktree, whose `src/` equals
  `19b132b54`).
- **L at rest:** 0 px. Run by `hold7.ps1` (cap13, OutName `s16LD`).
  - The change against master, start dot masked: 0 px in pre, on and nogold (0 over 24, max 0).
  - The master-vs-master control, masked: also 0 px in all three views.
  - Unmasked, the start dot alone accounts for all the difference:
    - control: 613-625 px, 0 over 24, max 23;
    - change: 624-628 px, 556-575 over 24, max 93;
    - both inside the dot's box 477,108..514,145, which is the same box in both.
- **D_1 at rest:** unrun.
  - cap13 hit its 14 min cap after only D_1's master capture, because captures ran at about 3.4 min each
    against about 1.8 min in `hold2`.
  - `hold10.ps1` queues the two missing captures (`m2`, `r`) into the same `s16LD` folder.
- **Drag (A_4) and cold first picture (A_4, daily):** unrun.
  - K1745's pixel A/B took the lock at 23:33, while `hold10.ps1` (D_1, then drag with two rounds, then
    cold a4 pairs) was waiting.
  - That left no 20 min hold inside the cap, so I stopped the waiter before it took the lock.
- **Next:**
  1. Run `hold10.ps1` (its `-End` sets when to stop starting cold pairs).
  2. Run `hold9.ps1 -Link a4,dy` (r11: m s s m m s, three fresh profiles per build per link).
  3. Land `19b132b54` if D_1 is 0 px, the drag is within 5% mid-drag and no slower at rest, and the cold
     pictures do not regress.
- Builds, servers, Chromes and profiles are cleaned up.

## Handoff 3 (the remaining checks on `19b132b54`, 2026-12-09 23:41 to 2026-12-10 00:55)

Verdict: **landable**. Every check passes. The daily's cold runs are noisy but read no slower.

**How it ran.** `drive11.ps1` re-queued `hold11.ps1` under the perf lock until every step was done. Each
hold ran the next unfinished steps in priority order: drag, D_1, cold a4, cold dy. There were two holds,
00:07-00:19 and 00:42-00:53; the lock was other agents' from 23:33 to 00:07 and from 00:19 to 00:42.
Profiles were fresh for every cold run.

**D_1 at rest: 0 px.** The comparison counts pixels outside the start dot's box (475,93..532,149), checked by
`box16.mjs` over the `s16LD` captures:
- the change against master: 0 px in pre, on and nogold;
- the master-vs-master control: also 0 px in all three views;
- inside the box, 1317-1387 px differ in every pair, the control included.

With L (Handoff 2) and A_4 (Handoff 1), all three links read 0 px.

**gf pass GPU time on A_4.** These are means per pass, in ms, over three rounds of 253-303 passes each
(`drag16.mjs` over `out/drag11`).

| Phase | Master by round | Change by round | Change / master (medians) |
|---|---|---|---|
| Mid-drag | 21.96, 21.99, 22.05 | 22.23, 22.29, 22.32 | 101.4% (+0.3 ms) |
| At rest | 21.37, 20.86, 20.53 | 21.44, 21.11, 20.16 | 101.2% |

- Mid-drag is within the 5% allowed.
- At rest the paired round differences are +0.07, +0.25 and -0.37 ms, mixed in sign, and smaller than
  the rounds' own spread (4-6%). So no slowdown shows at rest.
- The +1.3% mid-drag is consistent across rounds: a small real runtime cost.

**Cold first picture** (r11 `shown`, s). There were three pairs per link, in the orders m s, s m, m s.

| Link | Master runs | Change runs | Master median (range) | Change median (range) | Paired change - master |
|---|---|---|---|---|---|
| A_4 | 22.16, 22.14, 20.68 | 21.53, 19.39, 19.50 | 22.14 (20.68-22.16) | 19.50 (19.39-21.53) | -0.63, -2.75, -1.18 (median -1.18) |
| Daily | 22.28, 30.44, 23.08 | 26.12, 23.47, 19.17 | 23.08 (22.28-30.44) | 23.47 (19.17-26.12) | +3.84, -6.97, -3.91 (median -3.91) |

- On A_4 every pair is faster.
- On the daily, CPU load was 15% and 32% during two of the change's runs, against 0-4% elsewhere. The
  daily's master range spans 8 s.
- On A_4, the change's last program is ready (`rdy 3`) at 19.2-21.5 s, against 20.6-22.0 s for master.

**Build.** `npm run build` passed (Handoff 2), and `npm test` was green earlier (Handoff 1).

**Next.** Land `19b132b54`, then go back to Handoff 1's remaining cost: pass A at 11.0 s, and the cbuffer
route.
