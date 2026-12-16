# K1805 s11c (run11c.ps1): same11c.mjs (s11a's same11 with phase marks, the wg timeline and the stored record) on one
# build, one profile, under the caller's perf lock. Logs the machine's busiest processes and the AMD DxcCache / DxCache
# file counts before and after (the driver's own shader caches, machine-wide, outside the Chrome profile).
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1805 s11c agent' -What 'run11c t1' -Cmd "& '<this>' -OutName t1 -Pairs 'A_4=4.FGH1HtvQeDjm6e4BII' -Tags au"
# -Env 'REVPIN=0.5;NOCLEAR=1' sets same11c's env for the run. -Profile <name> keeps that profile ($env:TEMP\k1805s11c-prof-<name>)
# across runs (not deleted); without it the profile is fresh ($env:TEMP\k1805s11c-prof-<OutName>) and deleted after.
param([Parameter(Mandatory)][string]$OutName, [Parameter(Mandatory)][string[]]$Pairs, [string]$Tags = 'au', [string]$Sha = '538ce969b',
  [int]$Port = 5996, [string]$Env = '', [string]$Profile = '')
$K = $PSScriptRoot; $out = Join-Path $K "out\$OutName"; New-Item -ItemType Directory $out -Force | Out-Null
$B = "$env:TEMP\k1805s7-b"
$log = Join-Path $out 'run11c.log'
function Log($m) { "$(Get-Date -Format HH:mm:ss.fff) $m" | Tee-Object -Append -FilePath $log }
function Caches { foreach ($n in 'DxcCache', 'DxCache') { $f = @(Get-ChildItem "$env:LOCALAPPDATA\AMD\$n" -File -ErrorAction SilentlyContinue); "$n $($f.Count) files $([math]::Round((($f | Measure-Object Length -Sum).Sum)/1MB,1)) MB" } }
function Busy {
  $a = Get-Process | Select-Object Id, Name, CPU; Start-Sleep -Seconds 2; $b = Get-Process | Select-Object Id, Name, CPU
  $m = @{}; foreach ($p in $a) { $m[$p.Id] = $p.CPU }
  ($b | Where-Object { $m.ContainsKey($_.Id) -and $_.CPU } | ForEach-Object { [pscustomobject]@{ n = "$($_.Name)#$($_.Id)"; c = ($_.CPU - $m[$_.Id]) / 2 } } |
    Sort-Object c -Descending | Select-Object -First 5 | ForEach-Object { "$($_.n) $([math]::Round($_.c,2))" }) -join ', '
}
if (-not (Test-Path "$B\$Sha\index.html")) { Log "no build $B\$Sha"; exit 2 }
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { Log "port $Port busy: refused"; exit 2 }
$keep = [bool]$Profile
$prof = Join-Path $env:TEMP ("k1805s11c-prof-" + $(if ($keep) { $Profile } else { $OutName }))
if (-not $keep -and (Test-Path -LiteralPath $prof)) { Log "profile $prof exists: refused"; exit 2 }
$srv = Start-Process -PassThru -WindowStyle Hidden node -ArgumentList @((Join-Path $K '..\..\K1456\s1\serve_multi.mjs'), "$Port", $B, "s=$Sha") `
  -RedirectStandardOutput (Join-Path $out 'serve.out.txt') -RedirectStandardError (Join-Path $out 'serve.err.txt')
$envKeys = @()
try {
  Start-Sleep -Seconds 1
  Log "run11c $OutName sha $Sha tags $Tags env '$Env' profile $prof (keep $keep) pairs $($Pairs -join ' ')"
  Log "busy: $(Busy)"
  Log "caches before: $((Caches) -join '; ')"
  foreach ($kv in ($Env -split ';' | Where-Object { $_ })) { $i = $kv.IndexOf('='); $ek = $kv.Substring(0, $i); Set-Item "Env:$ek" $kv.Substring($i + 1); $envKeys += $ek }
  $env:PROFILE = $prof; $env:TAGS = $Tags
  $stop = Join-Path $out 'cpu.stop'; Remove-Item -LiteralPath $stop -ErrorAction SilentlyContinue
  $cpu = Start-Process -PassThru -WindowStyle Hidden pwsh -ArgumentList @('-NoProfile', '-File', (Join-Path $K 'cpu11c.ps1'), (Join-Path $out 'cpu.txt'), $stop)
  node (Join-Path $K 'same11c.mjs') "http://localhost:$Port/s" $out @($Pairs) 2>&1 | Tee-Object -Append -FilePath (Join-Path $out 'same11c.log')
  Log "same11c exit $LASTEXITCODE"
  Log "caches after: $((Caches) -join '; ')"
  Log "busy: $(Busy)"
} finally {
  foreach ($ek in $envKeys + @('TAGS', 'PROFILE')) { Remove-Item "Env:$ek" -ErrorAction SilentlyContinue }
  if ($stop) { New-Item -ItemType File $stop -Force | Out-Null }
  Stop-Process -Id $srv.Id -ErrorAction SilentlyContinue
  if (-not $keep -and (Test-Path -LiteralPath $prof)) { Start-Sleep -Seconds 2; Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue }
}
exit 0
