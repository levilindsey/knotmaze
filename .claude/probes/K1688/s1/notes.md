# K1688 s1 notes

Started 2026-12-03 01:43 (stop 03:43). Worktree .claude/worktrees/k1688-s1, branch k1688-s1.

- Looks: A and D links are the border look (tlk=border, black borders); L is fill.
- Plan: param `gapLook` (shadow | background, default background). Probe-only `gsv=a|b|c|d` picks the shadow variant.
- gf: pass uniform uGapSh (0 = background, bit-identical); under shadow the coverage cut is not applied, its amount goes to packed lane oP.w; LOOK_COMP_FS darkens by it.
- dec.ts: decode link tokens (`node scripts/run_node.mjs .claude/probes/K1688/s1/dec.ts <tokens>`).
- 02:22 WIP 2: param + panel row + gf shader in; npm test (3291) and build green, default background.
  Variants (gf_app `gsv`, probe only): a = uGapSh [1,0] (fill darkens, borders cut as today); b = [0.9,1] (borders kept, both darkened);
  c = [0.45,1]. Composite uGapM: 1 = a (fill only), 2 = b/c (o.rgb *= 1 - sh). Look forms pack lkSh in lane w (gfB(oS)); plain/reveal keep 0u.
- pc.ts: dumps packComp/packForm text for inspection.
- 02:25 compaction; next: run18.ps1 (captures b/a background 0 px, same-build pair, variants a/b/c, gw cost), page.
- 02:30 second compaction; cap18.ps1 (cap17 verbatim), passms.mjs (gf pass + composite GPU ms, redraw+freeze), run18.ps1 (b master / a branch / ar repeat / va vb vc variants pinned to b, then passms on A_4 and L). Launched under the perf lock; output out/run18.log.
- 02:41 compaction 4; run18 launched 02:30 under the lock (the look path is on under fill: gfLookDraws = look !== false, so no tlk needed); diff18.py (checks + over_*.png) and sheet18.py (the page: today, a, b, c at x3 and x8) written; warm_a slow (cold compile of the branch's shaders).
- 02:45 run18 #1 stopped: the branch's look programs failed to COMPILE on the GPU (gf: failed, ERROR 0:2151 'x' field selection; gfB no overload): my lane-w global vec4 oS was hidden by gf_glsl main's local float oS. Renamed oSh (gf_pass PACK_SH_*, gf_look's write, gf_packout pin + a no-local check). npm test 3291 passed. run18 now runs glchk.mjs (compile + first pass on each build) before any capture.
- 03:01 compaction 6; run18 #2 (572744030): glchk OK on both builds; a vs b 0 px on A_3, A_4, D_1, L (same hashes and views); ar vs a 0 px on A_4; va/vb/vc captured; pass timing running (A4 bg p50 9.74, va 8.22 ms). cand18.py (candidate crops) and blobs18.py (gap components near a point) added for choosing the page's places.

- 03:06 after compaction 7: viewed all 7 rows at x3 and x8. Defect found: a dotted light line (1 px, every other pixel) along the over thread's edge where the shadow meets it, in a and b (fainter in c); clearest rows 4 and 6 at x3. Not fixed (no time for a GPU iteration); the page says so. Pass times A4 two rounds in: no variant costlier than background.
- 03:11 run18 done (pass A4 and L, lock released, previews stopped and removed). Build green. Handoff appended to the brief.
