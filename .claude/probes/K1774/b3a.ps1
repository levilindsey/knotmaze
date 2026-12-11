# K1774 s3 batch A (under scripts/perf_lock.ps1): vw74 (gwVerify) on mine, the A_4 drag table (m vs z, 2 ABBA), then
# vw74 with phw=0, worker=false and gww=false. Outputs under out/t3a (untracked).
param([string]$Z = "eee2ea0bd", [string]$M = "c817a3186")
$here = $PSScriptRoot; $R = Join-Path $env:TEMP "k1774-sm"; $out = Join-Path $here "out\t3a"; New-Item -ItemType Directory -Force $out | Out-Null
$q = "4.FGH1HtvQeDjm6e4BII&am=instant&snd=none"
Push-Location (Join-Path $here "..\..\.."); npx vitest run --config .claude/probes/K1774/bench74.config.mts *> (Join-Path $out "bench.txt"); Pop-Location
Get-Content (Join-Path $out "bench.txt") | Select-String "worker_" | ForEach-Object { $_.Line }
function Vw([string]$tag, [string]$query, [string]$opts) {
  "$(Get-Date -Format HH:mm:ss) vw74 $tag"
  node (Join-Path $here "vw74.mjs") "5971/z" $query $opts *> (Join-Path $out "vw-$tag.log")
  Get-Content (Join-Path $out "vw-$tag.log") | Select-Object -Last 5 | ForEach-Object { "  " + $_.Substring(0, [Math]::Min(260, $_.Length)) }
}
if (Get-NetTCPConnection -LocalPort 5971 -State Listen -ErrorAction SilentlyContinue) { "port 5971 busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList @((Join-Path $here "..\K1456\s1\serve_multi.mjs"), "5971", $R, "z=$Z") -PassThru -WindowStyle Hidden
try {
  Start-Sleep 2
  Vw "z-default" "$q" ""
} finally { Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue }
& (Join-Path $here "t74.ps1") -Out $out -Builds "m=$M,z=$Z" -Rounds 2 -K74 -Port 5970
node (Join-Path $here "sum74b.mjs") (Get-ChildItem $out -Filter "*-r*.json" | ForEach-Object FullName) *> (Join-Path $out "sum.txt")
Get-Content (Join-Path $out "sum.txt") | Select-Object -First 20
$srv = Start-Process node -ArgumentList @((Join-Path $here "..\K1456\s1\serve_multi.mjs"), "5971", $R, "z=$Z") -PassThru -WindowStyle Hidden
try {
  Start-Sleep 2
  Vw "z-phw0" "$q&phw=0" ""
  Vw "z-worker-false" "$q" "worker=false"
  Vw "z-gww-false" "$q" "gww=false"
} finally { Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue }
"$(Get-Date -Format HH:mm:ss) done"
