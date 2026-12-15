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
