# K1665 s1 notes (what is established; outputs in out/, untracked)

Tools: cwdiag.mjs (one link: the compile worker's messages, stats polls, sources, chrome_debug.log),
batch.ps1 (cases through one perf-lock hold). Server: master 22d994608's build on 127.0.0.1:5850.

## Observed (master build, fresh profiles, phone viewport, perf lock held, no other timing running in my lock)

| run | worker made | first {idx:0,done} | switchedMs | waitFrames |
|---|---|---|---|---|
| b_phone_m1 (b.FMKB4DIQ, cold) | 8.7 s | 113.9 s | 114.2 s | 2951 |
| A_cold (A link, cold) | 7.4 s | 117.5 s | 117.9 s | 3067 |
| b_cold2 (b, cold, kept profile b1) | 7.8 s | 170.7 s | 171.0 s | 4562 |
| b_warm (b, same profile b1 again) | 1.0 s | 1.3 s | 1.6 s | 14 |

- No page errors, no worker error, no lost context, no fallback in any run. Every run: the worker gets 12
  sources, links idx 0 first, posts {idx:0, done:1}, the app issues that one program (compileIssued 1), it is
  ready from the cache in ~160-200 ms (compileFirstMs) and gf switches in ~0.3 s later.
- The 12 sources are BYTE-IDENTICAL on b, A, L, D and b at the desk viewport (SHA1 of every .frag and vs.vert
  equal). gf's programs do not depend on the design: b's shader is not more expensive than A's.
- Before the first link, stats show compileWorker "compiling", compileIssued 0 (the compile gate holds the
  app until the worker's link lands): that is exactly what gfdiag.mjs showed "after 100 s".

## Batch 2 (observed)

- chan_exact.mjs (K1643s4) instant on b, fresh profile, master 5850, perf lock held, cpu_sample.ps1 beside it:
  gf switched at 116.4 s, "CHECK instant: exact", control 88 of 88 chains (out/chan_b_cold.txt).
- CPU (out/chan_b_cold_cpu.csv): the probe's GPU process had ONE thread gaining ~1.0 s CPU per wall second until
  ~115 s (113 s CPU on it), machine total 7-37 %: one CPU-bound compile, not a wait.
- chrome_debug.log: FXC warnings only; a second viz process exactly 120 s after launch (inferred: Chrome's delayed
  GPU info collection, not a crash); "GPU state invalid" lines only at the browser's close.

## Task 1 verdict

- Observed: b is "still compiling", not failed or lost: every cold run's worker poll saw {idx:0, done} and gf
  switched 0.3 s later, at 114-171 s; warm, 1.6 s. Idx 0 (the 110k-char full program, identical on every design)
  is linked first and takes 106-171 s cold on this desktop, all of it on one GPU-process thread (FXC under ANGLE
  D3D11).
- Inferred: "never switches" was gfdiag's 90-100 s give-up and chan_exact's 240 s wait falling short of a slow
  tail under load (K1643s4 notes: cold switches 100-250 s; line 122 "environment"). No gf_compile_worker or
  gpu_field change follows from it: nothing failed.

## Task 2: uw_px.mjs (the stale-window pixel check)

- uw1 (grab at the head's back-run point): the head's own gesture, windows unmoved (rest vs F 0 of 56): no test.
- uw2 (grab mid-trail, gold look): windows moved (rest vs F 56 of 56, max 0.49 ctrl); CHECK 0 px, CONTROL (held
  stale: S vs F 56 of 56) ALSO 0 px. Inferred: the gold look reads no under window (painted by the ribbon shader).
- uw3 (pv=string, the yarn): CHECK 0 px, CONTROL 409 px (max delta 144-105) at the yarn's under-crossing breaks
  (out/uw/As_ctl_closeup.png). The check catches held-stale windows.
- uw4 (xp=threads): the grab point landed on the MOVE PAD (a held move: the head walked on, CONTROL 549849 px) and
  the exit's edge indicator (DOM) differed 5896-6443 px in the CHECKS. Fixed: pad pref off, indicators hidden,
  the grab point kept in world units and checked to land on the canvas.
- uw5 (those fixes, 6 moves, drag 70,50): xp=off string CHECK 0 / CONTROL 416 px; xp=threads string CHECK 0 /
  CONTROL 0 px and gold CHECK 0 / CONTROL 0 px (windows held stale on 9 of 9 chains, max 0.14 ctrl): at 6 moves
  explore's yarn crosses too few revealed threads to see it.
- uw6-uw7 (now the defaults: 12 moves, drag 100,70; master 22d994608, perf lock, warm profile):

  | case | CHECK S vs F | CONTROL S vs F (windows held at rest) |
  |---|---|---|
  | A xp=off pv=string | 0 px (0 of 56 chains' windows differ) | 842 px, max delta 97 (56 of 56 held stale, max 0.66 ctrl) |
  | A xp=threads pv=string | 0 px (0 of 15) | 743 px, max delta 220 (15 of 15, max 0.50 ctrl) |
  | A xp=threads gold | 0 px (0 of 15) | 0 px (15 of 15, max 0.50 ctrl): not a test |

  Close-ups: out/uw/A12_ctl_closeup.png, Xs12_ctl_closeup.png (the yarn drawn through crossings it should dive
  under, or broken where it should not). Observed: with the gold look and explore on, held-stale windows changed
  no pixel, so the explore keep-out (underCutCtrls) is not covered by this check. Read in the source
  (fabric_maze_renderer.ts exploreKeepOut, K466): its spans are cached until the explore state moves (an arrival,
  a catch, a restart), on purpose, so a drag refreshes them on neither path and stale windows cannot reach it.
