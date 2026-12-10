# K1745 a, the landing checks in ONE perf-lock hold (the queue is long, a second hold would wait again): build both
# tags (scripts/preview.ps1 -BuildOnly, one at a time), the full npm test, then the L, D_1 and daily pixel A/B with
# whatever is left of 19.5 min as cap_a.ps1's cap. Outputs in out/ (build_<sha>.txt, npmtest2.txt, capLD2.txt +
# out/capLD2/). Run from the worktree root, inside scripts/perf_lock.ps1:
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1745 a" -What "..." -Cmd "& '<here>\hold_f.ps1' -Root <dir> -Master <sha> -Change <sha>"
param([Parameter(Mandatory)][string]$Root, [Parameter(Mandatory)][string]$Master, [Parameter(Mandatory)][string]$Change)
$t0 = Get-Date
$here = $PSScriptRoot
$out = Join-Path $here "out"
$wt = (Resolve-Path (Join-Path $here "..\..\..\..")).Path
"$(Get-Date -Format HH:mm:ss) hold start, worktree $wt"
foreach ($c in @($Master, $Change)) {
  pwsh -NoProfile -File (Join-Path $wt "scripts\preview.ps1") -Ref $c -Root $Root -BuildOnly *> (Join-Path $out "build_$c.txt")
  "$(Get-Date -Format HH:mm:ss) build $c exit $LASTEXITCODE, index: $(Test-Path (Join-Path $Root "$c\index.html"))"
}
Push-Location $wt
npm.cmd test *> (Join-Path $out "npmtest2.txt")
"$(Get-Date -Format HH:mm:ss) npm test exit $LASTEXITCODE"
Pop-Location
$cap = [int][Math]::Floor(19.5 - ((Get-Date) - $t0).TotalMinutes)
"$(Get-Date -Format HH:mm:ss) cap_a cap $cap min"
if ($cap -ge 6) {
  & (Join-Path $here "cap_a.ps1") -Root $Root -Tags "m=$Master", "s=$Change" -Links L, D_1, daily -OutName capLD2 -CapMin $cap *> (Join-Path $out "capLD2.txt")
  "$(Get-Date -Format HH:mm:ss) cap_a done"
} else { "cap_a skipped: under 6 min left in the hold" }
