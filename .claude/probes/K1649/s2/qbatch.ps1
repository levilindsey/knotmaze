# K1649 s2: run one perf-lock batch after a previous batch's log says it released the lock (never two of mine queued
# at once: perf_lock.ps1 then makes this owner wait its 45 s, so another waiter gets a turn).
#   & .\qbatch.ps1 -After <previous log> -What <what> -Cmd <command>
param([string]$After = "", [Parameter(Mandatory)][string]$What, [Parameter(Mandatory)][string]$Cmd)
if ($After) { while (-not ((Test-Path $After) -and (Select-String -Path $After -Pattern '^lock released' -Quiet))) { Start-Sleep -Seconds 5 } }
$repo = Resolve-Path (Join-Path $PSScriptRoot '..\..\..\..')
Set-Location $repo
pwsh -NoProfile -File (Join-Path $repo 'scripts\perf_lock.ps1') -Owner "claude K1649 s2" -What $What -Cmd $Cmd
