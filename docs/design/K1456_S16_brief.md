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
