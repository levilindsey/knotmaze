# K1456 S12: S10's cap10.ps1 running cap12.mjs (K1734's cap.mjs plus D_1).
# K1456 S10: S9's cap9.ps1 with -Prof (a KEPT profile, warmed by a first run outside the perf lock; not deleted) and -Out.
# K1456 S9: K1734's cap.mjs (the traveled-path highlight, from branch k1734-s2, copied to .claude/probes/K1734/) on
# A_4 for master (m), master again (m2, the control) and the change (s), from one serve_multi.mjs port, one fresh
# profile; then pxcmp.mjs of every m2 and s still against m's. Call through scripts/perf_lock.ps1.
#   & .\cap9.ps1 -Root <builds> -M <master dir> -S <change dir> [-Port 5982] [-Links A_4]
param([Parameter(Mandatory)][string]$Root, [Parameter(Mandatory)][string]$M, [Parameter(Mandatory)][string]$S,
  [int]$Port = 5975, [string]$Links = "A_4", [int]$CapMin = 18, [string]$Prof = "", [string]$OutName = "cap")
$here = $PSScriptRoot
$out = Join-Path $here "out\$OutName"; New-Item -ItemType Directory -Force $out | Out-Null
$prof = if ($Prof) { $Prof } else { Join-Path $env:TEMP "k1456s12-prof-capf-$(Get-Date -Format HHmmss)" }
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList @((Join-Path $here "..\s1\serve_multi.mjs"), "$Port", $Root, "m=$M", "m2=$M", "s=$S") -PassThru -WindowStyle Hidden
try {
  Start-Sleep 2
  $own = (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
  if ($own -ne $srv.Id) { "port $Port listener $own is not my server $($srv.Id): refused"; exit 2 }
  $env:LINKS = $Links; $env:PRELOAD = "1"
  $log = Join-Path $out "cap.log"
  $cap = Join-Path $here "cap12.mjs"
  $p = Start-Process -FilePath node -ArgumentList @($cap, $out, $prof, "m=http://localhost:$Port/m", "m2=http://localhost:$Port/m2", "s=http://localhost:$Port/s") -NoNewWindow -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
  if (-not $p.WaitForExit($CapMin * 60000)) {
    "KILLED at $CapMin min"
    Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
  }
  foreach ($lk in ($Links -split ",")) {
    foreach ($v in "pre", "on", "nogold") {
      $a = Join-Path $out "${lk}_m_$v.png"
      foreach ($t in "m2", "s") {
        $b = Join-Path $out "${lk}_${t}_$v.png"
        if ((Test-Path $a) -and (Test-Path $b)) { node (Join-Path $here "..\s6\pxcmp.mjs") $a $b "$lk $v m-vs-$t" } else { "MISSING $lk $v $t" }
      }
    }
  }
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
  if (-not $Prof) { Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue }
}
exit 0
