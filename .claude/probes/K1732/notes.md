# K1732 s1 notes (findings so far)

Build under test: 204a546e4 (preview on 5963, SHA checked in the bundle); master c6c205344 on 5961.
Desktop Chrome 411x753 dsf 2, A_4 `?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1`, fresh profile per case
(`hold_shots.mjs`, run3: `$TEMP/k1732out/run3/`, one line per case in `run3.txt`).

| case | loader full | note shows | hold drops | line at drop | reveal |
|---|---|---|---|---|---|
| cold | 1.3 s | from 3.88 s | 423.16 s, comps 7 | "New renderer: on" | clock 0.66 at the drop, ran to done |
| warm (cold's profile) | 0.96 s | never | 2.45 s, comps 7 | "on" | 0.40, done |
| hang | 1.36 s | from 3.8 s; button at 9.32 s hides it | 31.58 s, comps 0 | "compiling, 31 s" | 0.22, done (today's renderer) |
| compile | 1.48 s | from 3.78 s | 28.54 s | "off: failed (shader compile: forced by gfx=compile)" | 0.99, done |
| nogl2 | 1.43 s | from 3.75 s | 10.72 s | "off: no WebGL2 context" | 0.48 |
| lost | 1.33 s | from 3.66 s | 10.68 s | "off: the WebGL context was lost twice ... (K1468)" | 0.48 |
| worker | 1.34 s | from 3.66 s | 10.65 s | "off: failed (worker: forced by gfx=worker)" | 0.99 |
| load | 1.34 s | never | 11.48 s | "off: failed (loading its code: forced by gfx=load)" | 1.03 |
| none (no rp=gf) | 1.54 s | never | 10.36 s | "" | 0.99 |

- Every fault keeps the K1725 line after the drop. `load` never shows the note: the fault lands before 3 s.
- `none` (no rp=gf) takes 10.4 s to its first frame on a fresh profile: today's own cold compiles, this
  machine under other agents' load. The faults that fail early end at the same time (10.7 s).
- hang: after the button (9.32 s) the hold is gone (note hidden next frame), but the loader stays until
  the page's own load ends at 31.58 s. Inferred: gf's cold compiles share the GPU process's FXC threads with
  today's warm-up (compile fault, which also compiles cold first, ends at 28.5 s). To check: hang on a profile
  with today's programs warm.
- Checked (run4, `$TEMP/k1732out/run4/`, hang on a copy of the warmed cold profile): loader full 1.56 s, note
  from 3.85 s, button at about 9.3 s, hold dropped 9.55 s ("compiling, 8 s (2/2 programs)"), loader gone
  13.99 s, today's reveal ran to done. So the button works; run3's 31.6 s was today's own cold compile on a
  fresh profile, not the hold.
- Viewed: cold_5s (trefoil + "4 s" line + button), cold_30s (same, "29 s"), cold_switch_0 (gf's reveal starts
  on paper, no ribbon maze), cold_after3s (gf's border look mid-reveal), warm_1s (trefoil alone, no note),
  warm_after3s (gf's maze), hang_before_button (note at "8 s" + button), run4 hang_after3s (today's renderer
  mid-reveal), compile/nogl2/lost/worker/load_after3s (today's maze; the stamp's "off: <reason>" line), and
  none_after3s (today's maze, no gf line).
- `npm test` green (3338 passed, 9 skipped) and `npm run build` green on 204a546e4.
- 0 px stills (run_stills.ps1, PRELOAD=1, HIDECHROME=1, phw=0): NOT RUN. It waited 01:2x-02:18 behind the
  perf lock (K1734 s1, then K1733 s1) and was stopped at 02:18, before its waiter would have removed K1733's
  29-minute-old lock as stale.
