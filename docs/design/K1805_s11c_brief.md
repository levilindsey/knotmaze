# K1805 s11c: the slow WebGPU loads, and the returning load's pipelines

State: s11b landed (its Handoff in `docs/design/K1805_s11b_brief.md`;
tools in `.claude/probes/K1805/s11a/` and `s11b/`). Two findings stand
between the port and Levi's go on the default. Both are diagnoses
first: read the primary records (traces, console, the stored record),
keep observed and inferred apart, test each inference.

Worktree `.claude/worktrees/k1805-s11c -b k1805-s11c origin/master`
(`npm ci` there).

1. **Slow first pictures under WebGPU.** Observed in s11b's scene
   runs: the first `gfb=auto` load of each new program variant took 93
   to 154 s in `same11`, and one fresh-profile A_4 load drew its first
   WebGPU picture at 20.1 s, wrote the "slow first picture" record and
   sent a later load to WebGL (which then did not hold one load on).
   Against that, s11a's and s11b's cold loads are 5.4 to 5.7 s in 20
   of 20. Find out what differs: which variants (probe keys? pinned
   clocks? the reveal, fog, ripple, panel variants a player really
   reaches?), whether other load on the machine was the cause (the
   s11b agent ran the test suite beside two batches), and whether a
   real player can reach a variant whose first compile takes tens of
   seconds, on load or mid-play (what does the page show meanwhile?).
   Reproduce each on a quiet machine under the perf lock. Then: why
   the record was written, and why it stopped applying a load later.
   Fix what is a bug; name what is a cost with its size.
2. **The returning load** is +0.46 to +0.50 s behind WebGL because the
   three pass pipelines take 1.0 to 1.6 s to create even when every
   shader compile is a cache hit. Find out what that time is
   (chrome://gpu and a `--enable-dawn-features` / tracing run:
   `disable_blob_cache`, the D3D12 pipeline blob cache, FXC against
   DXC, pipeline complexity) and whether a returning browser can skip
   it. If not: draw the first frame with the smallest pipeline that
   gives the same picture, or anything else the trace suggests.
   Target: returning load under auto not later than WebGL's (1.36 s);
   cold not later than 5.4 s; the picture unchanged.
3. **Left from s11b**: gl against auto on a window resize and on the
   panel open on A_4.
4. **Checks**: no-key 0 px on A_4, D_1, L, the daily; fallback and
   loss probes; cold and returning loads auto against gl, n 5
   alternated; tsc, `npm test`, `npm run build` (never beside a
   lock-held batch).
5. Report: for 1 and 2 the cause with its evidence, or exactly what
   is still unknown; tables; `Ledger items`; handle fields.

Rules: those of the s7 brief; perf-lock holds under 25 min; do not
touch the phone; do not change the default. Stop when done or at 2 h
wall clock (`Get-Date` now and at each milestone); then commit, append
a `## Handoff` here and report.
