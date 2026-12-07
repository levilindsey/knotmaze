# K1701 phone sitting 2 (2026-12-06 night), build 9ad732ca0

Tools: the K1684 kit unchanged (thermal_wait.mjs with a pass config for the adb path, k1684_phone.ps1, table.mjs).
Outputs stay untracked (.claude/probes/K1684/out/k1684_<label>.json).

## Results (cool phone, A4, 20 s drag; clocks = [min, p50, p90] MHz of the four mid cores 2-5 / prime core 6)

| run | cell | skin start->end C | sim/wall | ms/substep | worker busy ms/s | fps | frame p90 | mid-core MHz p50 | prime p50 |
|---|---|---|---|---|---|---|---|---|---|
| cool (30.6) | A4:gf4 (1st) | 30.6->34.4 | 0.854 | 9.42 | 965 | 22.4 | 50.2 | 2169 | 4109 |
| cool | A4:today (2nd) | 34.4->37.4 | 0.818 | 9.29 | 912 | 8.5 | 133.5 | 921-1036 | 4109 |
| cool2 (29.7) | A4:today (1st) | 29.7->32.7 | 0.817 | 8.55 | 838 | 8.5 | 133.5 | 394 | 4109 |
| cool2 | A4:gf4 (2nd) | 32.7->35.5 | 0.868 | 9.32 | 970 | 22.2 | 50.3 | 2169 | 4109 |

gpu clock 1286 in every cell. Renderer: gf4 = rp=gf (gfh=1, chanPool 4, pool 3, channel open); today = default renderer.
| cool3 (29.5) | A4:gf4 (1st) | 29.5->32.8 | 0.886 | 9.07 | 964 | 22.5 | 50.2 | 2035 | 4109 |
| cool3 | A4:today (2nd) | 32.8->35.9 | 0.821 | 8.63 | 850 | 8.5 | 133.5 | 533 | 4109 (min 788) |
| cool4 (29.2) | A4:today (1st) | 29.2->32.0 | 0.820 | 8.37 | 824 | 8.4 | 133.5 | 1036-2035 | 4109 |
| cool4 | A4:gf4 (2nd) | 32.0->35.1 | 0.850 | 9.47 | 966 | 22.2 | 50.2 | 2035 | 4109 |

Cools waited by thermal_wait (config from an old pass for the adb path): 30.8 at the start; 12 min to 31.0 after cool; ~1 min and ~4 min later.
Lane C (diag1206 dragcost phone.ps1, label d1206, ABBA x2, skin 29.5-31.5 all along; sim/wall, ms/substep, fps p50 frame):
today 0.951/0.946, 5.56/5.58, 18.7 fps; gfg (rp=gf) 0.962/0.946, 5.97/6.15, 43-45 fps; gfn 0.965/0.957, 5.95/5.86, 28.6 fps; gfs0 0.953/0.961, 5.99/5.98, 40-42 fps.
Mid-core (2-5) p50 MHz in lane C: today 2476-2649 (rep0), 2476 (rep1); gfg 3148; gfn 3148; gfs0 3148-3379.
(Lane C measures a different link (the K1369 default) and 20 s? see its header; its numbers are not comparable to A4's.)
