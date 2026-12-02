# K1650 s3 part 1: the win batches (win_ab1, win_ab2: five wins a build on D and T, A B B A; win_ab3: traced and
# late wins on T), each batch its own perf-lock hold (each under 25 min). Output: out/<name>.json, out/winabba_<k>.txt.
param([string[]]$Batches = @("win_ab1", "win_ab2", "win_ab3"))
$dir = $PSScriptRoot; $wt = (Resolve-Path (Join-Path $dir "..\..\..")).Path
foreach ($b in $Batches) {
  $cmd = "& '$dir\batch.ps1' -Batch '$dir\$b.txt'"
  & pwsh -NoProfile -File (Join-Path $wt "scripts\perf_lock.ps1") -Owner "claude K1650 s3" -What "win batch $b (D/T, master 5853 vs branch 5854)" -Cmd $cmd 2>&1 | Out-File -Encoding utf8 (Join-Path $dir "out\winabba_$b.txt")
  Write-Output "$b done $(Get-Date -Format HH:mm:ss)"
}
