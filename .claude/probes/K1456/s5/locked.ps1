# K1456 s5: run a script under the perf lock (scripts/perf_lock.ps1, owner "claude K1456 s5"), all output to <Log>.
# Start it detached: Start-Process pwsh -WindowStyle Hidden -ArgumentList '-NoProfile','-File',<this>,'-What',<w>,'-Log',<log>,'-Script',<ps1>
param([Parameter(Mandatory)][string]$What, [Parameter(Mandatory)][string]$Log, [Parameter(Mandatory)][string]$Script)
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..\..')).Path
Set-Location $repo
& pwsh -NoProfile -File (Join-Path $repo 'scripts\perf_lock.ps1') -Owner 'claude K1456 s5' -What $What -Cmd "& '$Script'" *> $Log
"exit $LASTEXITCODE $(Get-Date -Format HH:mm:ss)" | Out-File -Append $Log
