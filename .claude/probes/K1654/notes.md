# K1654 s1 notes (what is established)

- Worktree `.claude/worktrees/k1654-s1` (branch k1654-s1 from c864f695b); master reference checkout
  `.claude/worktrees/k1654-m` (detached c864f695b, node_modules junction: `.Delete()` it before removing).
- Dev server for captures: `node node_modules/vite/bin/vite.js --config .claude/probes/K1654/vite.private-cache.config.ts --port 5850 --strictPort --host 127.0.0.1`
  (serves the worktree's src: capture BEFORE editing src).
- `capture.mjs`: records the full GfGapSource gwSnap hands `values` (joint arcs/lats/partners/wedges included; the
  digest test's fixtures lack them, so their whole-scene runs never take dAt's per-border path, which the app takes in
  about 95 % of dAt calls). The page's pooled out buffer is longer than the table (inherit rows): hash the prefix
  `ceil(nPos/GF_TW)*GF_TW*4` only. A sleeping scene (L, D) rebuilds nothing after load: capture it early (`early=1`).
- `bench.ts` (run through `scripts/run_node.mjs`): `check` = master vs worktree bit for bit (+ master vs the page's
  sha), `time` = alternating medians, `prof` = worktree only under `node --cpu-prof`; `profsum.mjs` summarizes,
  `ssrcode.mjs` dumps the module as run_node runs it (a profile line = that file's line + 3).
- Profile of master's values (A captures): dAt about half the self time (segment loops for the centre and both
  borders; chunks before the nearest never skipped), values' own body next (the O(crossings^2) neighbour scan,
  a kept->raw table rebuilt per crossing in the jt block and in overTpOff, the per-sample tmp max loop), then march.
- Steps, each EXACT (0 floats vs master on both captures, digest test 9/9), Node bench under the perf lock:
  nearest-first dAt (insertion sort by bound) + module scratch: -16 %; per-point chunk needs (centre/left/right
  each skip on their own bound): about -1 %; passOn index + rawOf memo: -24/-26 %; chunk order from the last
  call's nearest outward (no sort) + overTpOff on rawOf: -31.0/-33.5 % (19.0 -> 13.1, 19.2 -> 12.8 ms);
  offOf's wrap without fmod while |off| < T (11d4f76bb): -33.6..-34.3 % on both (three runs of 60 reps).
- Page, 3d6bd83f6 (before offOf) vs master c864f695b, `cap.ps1` + `cmp.py`: 0 px (gf.png and gf_b2.png, A_4 and L;
  master-master control 0 px too), gw_gf.json dumps byte-identical. `perf.ps1 -Tag p1` (A_4, 30 s each): M 21.5,
  B 15.1, B 15.0, M 21.0, control M 21.2 21.0 21.3 21.4: -29.2 % (slot bias of the control -0.7 %).
- Page, 11d4f76bb vs master (tag b2, `perf.ps1 -Tag p2`): 0 px on A_4 and L, gw_gf.json identical; M 21.0, B 14.8,
  B 14.8, M 21.2, control M 21.4 21.9 21.3 21.3: -29.9 % (control's middle slots +1.2 %, so -30.7 % corrected).
- The tmp max loop inline, split closed/open (21884d1f4): Node -35.7..-36.5 % (19.1-19.3 -> 12.3 ms), EXACT.
  Page (tag b3, `perf.ps1 -Tag p3`): 0 px on A_4 and L, gw_gf.json identical; M 21.4, B 14.7, B 14.9, M 21.5,
  control M 21.5 21.6 21.4 21.1: -31.0 % (control's middle slots +0.9 %, so -31.6 % corrected). The page moved
  less than Node (B 14.8/14.8 at p2): run-to-run spread of a p50 is about +-1.5 %.
- Inferred, not measured in the page: about 2.1-2.5 ms of gwMs is outside values on both sides (the crossings map
  and gfInheritGw; gwMs less Node's values time), and this stage leaves it as it was.
- dAt counts (A_rest, one values pass over the capture list): 14,747 calls, 148,580 chunk tests, 44,985 chunks
  scanned (about 3 per call). The tmp loop: 83.5 % of its samples lie within GAP_FAR of the window, so a range skip
  saves little.
- Slower, dropped: one hoisted d2 per crossing (mutable ux/uy in its context) and a shared wrapT helper in d2 and
  the descent's end wrap (-29..-30 % against -33.9 inline in offOf).
- Tried and dropped: per-segment dx/dy/l2 precompute (slower: -22/-26 vs -24/-26), 4-segment chunks (-24/-27),
  16 (-29/-33; 8 stays).
- Left (prof5, 11d4f76bb, gf_look's own frames = 100): dAt about half (its hottest lines are the three segment
  projections and the chunk bound tests; its two Math.hypot must stay: hypot is not sqrt bit for bit), values'
  own body about 30 % (the tmp loop, wr.push, ks/rc pushes), march, gapWindow, the descent's d2, offOf,
  gapPointAt, overTpOff, codeAt the rest (2-4 % each).
