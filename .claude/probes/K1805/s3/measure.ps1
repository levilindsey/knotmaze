# K1805 s3: what the WGSL table adds to `npm test` and `npm run build`'s vite step. Interleaves the branch ("with")
# and the branch with origin/master's vite.config.ts and without wgsl_table.test.ts ("base"), restoring both after.
# Run it under the perf lock:
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1805 s3" -What "npm test + build A/B" -Cmd "& '.\.claude\probes\K1805\s3\measure.ps1'"
# Outputs (untracked): .claude/probes/K1805/s3/out/ (summary.txt, each run's log).
param([int]$Reps = 2, [double]$CapMin = 20)
$wt = Split-Path -Parent (Split-Path -Parent (Split-Path -Parent (Split-Path -Parent $PSScriptRoot)))
$out = Join-Path $PSScriptRoot 'out'
New-Item -ItemType Directory $out -Force | Out-Null
$test = Join-Path $wt 'test\render\gpu_field\wgsl_table.test.ts'
$aside = "$test.aside"
function Use-Base { git -C $wt checkout origin/master -- vite.config.ts; Move-Item $test $aside }
function Use-With { git -C $wt checkout HEAD -- vite.config.ts; if (Test-Path $aside) { Move-Item $aside $test } }
$t0 = Get-Date
$lines = @()
Push-Location $wt
try {
  for ($i = 1; $i -le $Reps; $i++) {
    if (((Get-Date) - $t0).TotalMinutes -gt $CapMin) { $lines += "stopped before rep $i (cap $CapMin min)"; break }
    foreach ($side in 'with', 'base') {
      if ($side -eq 'base') { Use-Base } else { Use-With }
      $t = Get-Date
      npm test *> (Join-Path $out "test_${side}_$i.txt")
      $tc = $LASTEXITCODE; $ts = ((Get-Date) - $t).TotalSeconds
      $t = Get-Date
      npx vite build --outDir (Join-Path $out "dist_$side") --emptyOutDir *> (Join-Path $out "build_${side}_$i.txt")
      $bc = $LASTEXITCODE; $bs = ((Get-Date) - $t).TotalSeconds
      $dur = (Select-String -Path (Join-Path $out "test_${side}_$i.txt") -Pattern '^\s*Duration\s' | Select-Object -Last 1).Line
      $lines += ('{0} rep{1}: npm test {2:N1} s (exit {3}; vitest{4}); vite build {5:N1} s (exit {6})' -f $side, $i, $ts, $tc, $dur, $bs, $bc)
    }
  }
} finally {
  Use-With
  Pop-Location
}
$lines | Tee-Object -FilePath (Join-Path $out 'summary.txt')
