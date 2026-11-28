# K1604 s12, lock run W: finish warming run A's kept profiles (out/prof12M, out/prof12P): one long load of each, in
# parallel (warming only, nothing timed), until the compile worker is done and every program is ready (UNTIL=1, cap
# -FinishSec); then the timed part, one at a time: a warm reload of each (M P M P), polled every 2 s until 12 of 12.
# Needs srv12.ps1's servers. Run under the lock:
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1604 s12" -What "K1604 s12 run W" -Cmd "& '<this>'"
param([int]$FinishSec = 900, [int]$WarmSec = 40, [switch]$NoFinish)
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot; $out = Join-Path $here 'out'
$srv = @{}; foreach ($s in (Get-Content (Join-Path $out 'srv12.json') | ConvertFrom-Json)) { $srv[$s.tag] = $s }
foreach ($s in $srv.Values) {
  $cmd = (Get-CimInstance Win32_Process -Filter "ProcessId=$((Get-NetTCPConnection -LocalPort $s.port -State Listen | Select-Object -First 1).OwningProcess)").CommandLine
  if ($cmd -notlike "*$($s.root)*") { throw "listener on $($s.port) is not $($s.tag)'s preview" }
}
$q = '4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&tlk=border&bgs=0&fw=0&snd=none'
$node = (Get-Command node).Source
if (-not $NoFinish) {
  "== finish M P (parallel) $(Get-Date -Format HH:mm:ss)"
  $procs = foreach ($tag in 'M', 'P') {
    $psi = [System.Diagnostics.ProcessStartInfo]::new($node)
    foreach ($a in @((Join-Path $here 'load12.mjs'), (Join-Path $out "load12f_$tag.json"), "http://localhost:$($srv[$tag].port)/?$q")) { $psi.ArgumentList.Add($a) }
    $psi.Environment['PROF'] = (Join-Path $out "prof12$tag"); $psi.Environment['UNTIL'] = '1'; $psi.Environment['SEC'] = "$FinishSec"
    $psi.UseShellExecute = $false; $psi.RedirectStandardOutput = $true; $psi.RedirectStandardError = $true
    $p = [System.Diagnostics.Process]::Start($psi); [pscustomobject]@{ tag = $tag; p = $p; o = $p.StandardOutput.ReadToEndAsync(); e = $p.StandardError.ReadToEndAsync() }
  }
  foreach ($x in $procs) { $x.p.WaitForExit(); "-- finish $($x.tag) exit $($x.p.ExitCode) $(Get-Date -Format HH:mm:ss)"; "$($x.o.Result)$($x.e.Result)".Trim() -split "`n" | Select-Object -Last 2 | ForEach-Object { "$_".Substring(0, [Math]::Min(600, "$_".Length)) } }
}
$env:UNTIL = '1'; $env:SEC = "$WarmSec"; $i = 0
foreach ($tag in 'M', 'P', 'M', 'P') {
  $i++; $env:PROF = Join-Path $out "prof12$tag"; "== warm $i $tag $(Get-Date -Format HH:mm:ss)"
  & node (Join-Path $here 'load12.mjs') (Join-Path $out "load12w${i}_$tag.json") "http://localhost:$($srv[$tag].port)/?$q" 2>&1 | ForEach-Object { "$_".Substring(0, [Math]::Min(300, "$_".Length)) }
}
"RUN W DONE $(Get-Date -Format HH:mm:ss)"
exit 0
