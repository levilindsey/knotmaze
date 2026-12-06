# Diagnosis day, 2026-12-06: the five largest open issues

Levi (2026-12-06): "I'd love to really put some effort into diagnosing the high-level issues around any of our
largest remaining issues with our extra budget today". Five agents, one lane each. **Diagnosis only: no fix
lands from these stages and nothing in `src/` is committed** (throwaway instrumentation in your worktree is
fine; say so and leave it out of your commits, or commit it under `.claude/probes/`).

Each lane's first step: `node $HOME/Repositories/claude-config/tools/ledger.mjs show <IDs> --repo .` for its
items (read only; never edit LEDGER.md), then the design docs and probe folders those items name.

## What every lane delivers

`docs/design/diag_1206_<lane>.md` on your branch, at most about 150 lines, verdict first:

1. **The state today, measured on today's master** (not copied from the ledger: the ledger's numbers are
   weeks old and master has moved; re-measure the headline number and say when it differs).
2. **Causes, ranked, each marked OBSERVED (the record that shows it: a trace, a counter, a picture, a line of
   code with its measured cost) or INFERRED (and the cheap check that would test it; run that check when it
   takes under 20 minutes).** A documented failure mode from the rules files is a hypothesis, not an
   explanation. Say what you ruled out and how.
3. **The plan:** stages in order, each with one numeric bar or one picture bar, its expected win, its risk and
   whether it suits a Muse fix run (numeric test only) or an agent. Name the single stage to run first.
4. **Questions for Levi**, looks only, each with a picture path (large crops, x3 and x8) and a "keep" option.
5. `Ledger items` (new leftovers, stale items to close with the evidence) and the handle fields.

## Lanes

### A `parity` (branch `diag-parity`, ports 5890 to 5894): what stands between rp=gf and the default
Items K1615 (`docs/design/gf_default_gate.md`), K1389, K1387, K1395, K1472, K1525, K1620. Build the parity
matrix: every thing today's renderer draws or does (thread looks and section colours, reveals, thread
reveal/fog, plucks, gameplay paint, markers, hover/choice pulses, high contrast, context loss, resize, the
worker fallback) against rp=gf: works / differs (picture pair) / missing. Then the gate's criteria, each
measured or marked not measurable today (phone). Verdict: the shortest list of work that makes gf the default.

### B `coldload` (branch `diag-coldload`, ports 5900 to 5904): rp=gf's cold first load
Items K1456, K1468, K1452. Fresh throwaway Chrome profile per run (shader cache empty). Where the time goes
from navigation to the first gf composite: per-program compile and link times, main-thread blocks, the GPU
process's fate (does it still hang or get killed?), against the same load warm and against today's renderer
cold. Which programs dominate and why (size, branching, loops, ANGLE/D3D translation). Options with estimated
wins: fewer or smaller programs, `KHR_parallel_shader_compile`, staged compile behind the old renderer, a
first frame from the old renderer.

### C `dragcost` (branch `diag-dragcost`, ports 5910 to 5914): where a drag's frame goes under rp=gf
Items K1369, K1367, K1643, K611, K892. Desktop only (the phone is not available: never touch it): a full
per-frame budget of a drag on A_4 and on Levi's link under rp=gf and under today's renderer: physics worker
step, snapshot, table builds (workers), uploads, gf passes, composite, main-thread other; sim/wall. Then the
same under Chrome CPU throttling 4x and 6x as a labelled PROXY for the Pixel, to find which part starves the
physics there (the ledger records sim/wall 0.29 to 0.32 on the Pixel). Say plainly what only the phone can
confirm and write the exact phone probe to run when it is in hand.

### D `sleepers` (branch `diag-sleepers`, no ports: Node harnesses): the drags that never sleep
Items K1638 (`docs/design/K1638_muse_brief.md`, `.claude/probes/K1638/`), K595, and CLAUDE.md's "bounded
post-violent-play loud attractor". The 9 of 81 never-sleepers: reproduce, then the phase picture of one (which
constraints push which way each substep at the torn crossing, where the energy comes in, why friction's
dissipation channel does not close it). Is it one mechanism in all 9? What invariant is violated when a
crossing tears, and what are the candidate repairs with their risk to the byte-identity goldens (no stage may
re-freeze them without numbers and a settled before/after picture for Levi first)?

### E `pulses` (branch `diag-pulses`, ports 5920 to 5924): choice pulses across junctions
Items K1139 (Levi 2026-11-03: "we have to make pulses animate correctly"), K1201, K1220, K649, K345. What
Levi asked for against what master draws today, under today's renderer and under rp=gf: frame strips of a
pulse crossing a two-arm, three-arm and four-arm junction and a crossing (x3, 8 frames each), each fault
named and located in code (the step in the light near a joint, speed or brightness jumps, arms lit out of
order, pops). Verdict: what is wrong today in plain words, in order of how visible it is.

## How to work (all lanes)

`Get-Date` first. PowerShell. **Make your own worktree before anything else:**
`git worktree add -b <branch> C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\<branch> origin/master`,
then work ONLY there (not in the folder you start in); `node_modules` as a directory junction to the main
checkout's (never `npm install`). Probe tools in `.claude/probes/diag1206/<lane>/` (`git add -f` tools, never
outputs). Read `.claude/rules/probes.md` ranges before probing: a bare URL is today's daily, not a fresh
design. Reuse the capture tools in `.claude/probes/K1687/s1/`, `K1688/s2/`, `K1696/`.

**Seven agents share this machine today.** Every timing, trace and pixel-exact capture goes under the perf
lock (`scripts/perf_lock.ps1`), held only for the measurement itself (minutes, not your whole run), waited for
inside ONE blocking command; never delete another owner's lock. Numbers taken outside it are labelled "under
load". Use only your lane's ports; refuse a busy port and check the listener is your build.

**Keep your context small:** never print a tool's whole output: long output to a file, read at most 40 lines
of it; Get-Content ranges of at most 60 lines; never read a json, a log, a trace or a capture whole (write a
script that reduces it to a table); view composited sheets, one image at a time. Read code ONLY through the
shell (Select-String, Get-Content ranges); the Read tool only for images.

Real-time Chrome only (never `--virtual-time-budget`); throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes and delete your preview build
directories and profiles under `$env:TEMP` before you stop. **Never `git worktree remove --force` or
`Remove-Item -Recurse` a folder that holds a `node_modules` junction.** Commit WIP at every milestone, the
first within 30 minutes, and after any compaction (your findings file as it grows). Never push, never bare
`git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only. Do not use
today's renderer's border strokes as a bar for gf's.

## Stop rule

Stop when your findings file answers its five parts or after 2 h of wall clock, whichever first. A compaction
is not a stop: re-read this brief, your findings file and `git log`. On stopping: commit, and report the
findings file's verdict, the first stage you recommend, the questions for Levi with picture paths, the
`Ledger items` list and the handle fields.
