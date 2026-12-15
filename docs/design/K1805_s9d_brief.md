# K1805 s9d: WebGPU on Android's canvas format, and s8's leftovers

State: s9c landed; under `gfb=wgpu` every desktop scene meets plan
4.4's bar. Read the Handoff of `docs/design/K1805_s8_brief.md` and
ledger item K1840 as quoted in your prompt. Plan:
`docs/design/K1805_webgpu_port.md` section 7 (s9).

Worktree `.claude/worktrees/k1805-s9d -b k1805-s9d origin/master`
(`npm ci` there).

1. **rgba8unorm.** Android's preferred canvas format is rgba8unorm and
   gf's WebGPU start refuses it. Make every composite and target accept
   either format; on the desktop, force rgba8unorm with a probe key
   (`gfw=` family) and show the picture equals bgra8unorm's (0 px) on
   A_4, the daily and a ripple frame.
2. **Phone-sized limits.** List what the start checks demand
   (features, limits, float filtering) against what a mobile adapter
   typically lacks; where the demand is avoidable, remove it; where
   not, the fallback reason must say which one. Do NOT touch the phone,
   adb or `scripts/phone.ps1`: the coordinator runs the phone.
3. **s8's leftovers**: the remembered outcome is written under
   `gfb=wgpu` but read only under `gfb=auto` (make it consistent); a
   device recovered after a loss rebuilds without the reveal variant;
   the failed-device drop relies on a global holding the last device.
4. **Checks**: no-key 0 px on A_4, D_1, L, the daily; under the key
   the sameness table unchanged from s9c; s8's fallback and loss probes
   still pass; cold first picture with and without the key (n 5,
   alternated, perf-lock holds under 25 min); tsc, `npm test`,
   `npm run build`.
5. Report: what the phone will need from the coordinator (the exact
   link and what to read from the console), results, what is left, a
   `Ledger items` list and the handle fields.

Rules: those of the s7 brief. Stop when done or at 2 h wall clock
(`Get-Date` now and at each milestone); then commit, append a
`## Handoff` here and report.

## Handoff

Stage done (2026-12-15, 01:43 to 03:20). Commits on `k1805-s9d`:
1215e887b (code and tests), ee5160d74 (rgba kit), 7eefba851 (fallback
runner, mid-reveal loss probe), and this handoff.

What changed (all behind `gfb=wgpu` / `gfb=auto`):
- `gf_backend.ts`: the start checks take either canvas format
  (`WG_CANVAS_FORMATS` bgra8unorm, rgba8unorm); any other is refused by
  name ("canvas format X: gf composites into bgra8unorm or rgba8unorm").
  `gfw=rgba` forces rgba8unorm on the desktop (no failure). The outcome
  record is written only where it is read (`readsRecord`: under auto),
  so a `gfb=wgpu` load never writes it. `dropDevice(dev)` drops the
  device it is given, once, and clears `__knotGfWgDevice` only when it
  holds that device. `openWgDevice` returns the format with the device.
- `gf_wgpu.ts`: the composites, the ripple's image and the canvas take
  the start's format (`this.fmt`); pass stays rgba32uint, the backdrop,
  under-weave and pluck textures rgba8unorm. `fail()` drops its own
  device; `__knotGfWg.format` reports the format.
- `gf_app.ts`: `wgAttach(pass, route)` always gets the first route
  (`firstRoute`), so a pass made on a frame, after a restore or after a
  device loss asks for the reveal variant while the reveal runs.

Results:
- rgba8unorm against bgra8unorm under the key: 0 px on A_4, the daily,
  the wave ripple, a pluck under it and the head-glow ripple
  (`s9d/run9d.ps1`, out `s9d/out/rgba_1`).
- No key, change against master: 0 px on A_4, D_1, L and the daily
  (hold7's capwg tail, `s7/out/cap7`, cmpwg m:s).
- Cold first picture (hold7, n 5 alternated, `s7/out/cold9d`): A_4 key
  5.59 s, no key 13.68, master 13.22; daily key 5.61, no key 12.96,
  master 13.47. A_4's +0.50 paired median did not repeat: an A_4-only
  recheck (n 8, `s7/out/cold9d_a4`) read no key 13.36, master 13.42,
  paired -0.06, faster in 4/8. The code a no-key load runs is unchanged.
- Sameness under the key (`s7/out/s9d_1`, `s9d_2`): every scene within 2
  levels on at least 99.99% of pixels; A_4, D_1, L, the daily, fog,
  ripw, ripg, plk identical to s9c; plkg 22 (s9c 26), plkn 3 (s9c 7);
  riph's max 232 is the known WebGL-only speck at 1408,593 (4 px, gl
  near white, wgpu paper dark), as in s9c.
- s8's fallbacks under `gfb=wgpu` (`s8/out/fb9d_wgpu`): every fault
  falls back with its reason named, no flash, no card, `rec no`; under
  auto a fault remembers (`rec yes`) and rgba runs WebGPU (`rec no`).
  loss8: destroy 15/15, uncaptured 15/15.
- Mid-reveal device loss on the daily (`s9d/lossrv9d.ps1`): base and
  change both recover in about 0.5 s with the same 8 programs, 0 misses.
  A WebGL context loss under the key (CASE=webgl) ends on gl or reloads
  on both builds: inconclusive, the same on both.
- tsc, `npm test` (3573 passed, 9 skipped), `npm run build`: pass.

What the start checks ask of a phone (from the built WGSL and the
checks): no enable directives, f16 or subgroups; no storage buffers; at
most 11 sampled textures and 1 sampler per fragment stage (core 16 and
16); no required features; maxUniformBufferBindingSize 65536 (the core
default); unfilterable-float tables (no float32-filterable); no float
blending; rgba32uint at 16 B a sample (limit 32); textures 2048 wide
(maxTextureDimension2D 8192). The canvas format was the one avoidable
demand and is gone. The FXC check runs only on Windows. Each other
refusal names its limit (seen: "maxUniformBufferBindingSize 16384 <
65536", "no WebGPU adapter"). Not demands but desktop-derived: the 5 s
adapter and device timeouts and SLOW_MS 15 s. powerPreference is ignored
on Android. Inferred, not checked: Chrome may blocklist the Pixel's
PowerVR, which reads "no WebGPU adapter".

For the phone (coordinator): load
`https://levi.dev/knotmaze/?daily=1&gfb=wgpu&snd=none` once this is on
master (then `&gfb=auto` for the record). In the console read: the
`K1805 gf wgpu: adapter {...}` line, `__knotGfBackend`,
`__knotGfBackendWhy`, `__knotGfWg.format` (expect rgba8unorm),
`__knotGfWg.fail`, `__knotGfWg.adapter`, `__knotGfWg.firstDrawAt`,
`__knotGfWg.misses`, and under auto `__knotGfWgRemembered` and
`localStorage['knotmaze.gfWgpu']`.

Left: the Pixel itself (blocklist, real limits, timeouts measured
there); pipeline and shader fallbacks still cost 3-4 s; the one 29.6 s
no-key daily load did not recur in this stage's 36 no-key cold loads
(slowest 14.81 s); a WebGL context
loss under the key is unmeasured; the reveal route fix matches the base
when a pass is rebuilt mid-reveal and is unmeasured for a brand-new pass.
