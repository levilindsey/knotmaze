# K1538 s1: one lock turn - master, stage 1 and master again (the floor), then the suite and the build.
#   pwsh scripts/perf_lock.ps1 -Owner ... -Cmd "pwsh -NoProfile -File .claude\probes\K1538\seq.ps1"
# Master is served on 5820, stage 1 on 5821 (scripts/preview.ps1). Logs: .claude/probes/K1538/out/<tag>_*.log,
# the suite's and the build's in out/test.log and out/build.log.
param([string]$Steps = "m,s1,m2,test,build")
$root = Split-Path -Parent (Split-Path -Parent (Split-Path -Parent $PSScriptRoot))
Set-Location $root
$run = Join-Path $PSScriptRoot "run.ps1"
$out = Join-Path $PSScriptRoot "out"
New-Item -ItemType Directory $out -Force | Out-Null
$fail = 0
foreach ($s in $Steps.Split(",")) {
  "$(Get-Date -Format T) step $s"
  switch ($s) {
    "m" { & pwsh -NoProfile -File $run -Port 5820 -Tag m -Extra NOPL; $fail += $LASTEXITCODE }
    "s1" { & pwsh -NoProfile -File $run -Port 5821 -Tag s1 -Extra NOPL; $fail += $LASTEXITCODE }
    "m2" { & pwsh -NoProfile -File $run -Port 5820 -Tag m2; $fail += $LASTEXITCODE }
    # No ghost, no sheen (the blur's footprint is where the default shot differs from these).
    "mng" { & pwsh -NoProfile -File $run -Port 5820 -Tag mng -Suffix "&pgh=0&psh=0"; $fail += $LASTEXITCODE }
    "s1ng" { & pwsh -NoProfile -File $run -Port 5821 -Tag s1ng -Suffix "&pgh=0&psh=0"; $fail += $LASTEXITCODE }
    # Today's renderer (no rp=gf): what it shows where the blur and the outline overlap; stage 1 must not move it.
    "mold" { & pwsh -NoProfile -File $run -Port 5820 -Tag mold -Extra "NOPL,OLD" -Only A; $fail += $LASTEXITCODE }
    "s1old" { & pwsh -NoProfile -File $run -Port 5821 -Tag s1old -Extra OLD -Only A; $fail += $LASTEXITCODE }
    "test" { npm test *> (Join-Path $out "test.log"); "  npm test exit $LASTEXITCODE"; Get-Content (Join-Path $out "test.log") | Select-String "Test Files|Tests  |error TS|FAIL" | Select-Object -First 12 | ForEach-Object { "  $_" } }
    "build" { npm run build *> (Join-Path $out "build.log"); "  npm run build exit $LASTEXITCODE"; Get-Content (Join-Path $out "build.log") -Tail 3 | ForEach-Object { "  $_" } }
  }
}
"$(Get-Date -Format T) done, capture failures $fail"
exit $fail
