# K1756 s1 (copy of K1749's batch.ps1): one measurement batch under the perf lock (owner "claude K1756 s1"), its run lines from a file
# (one run9.ps1 argument string per line, relative to this folder; # comments). Writes <Out>\<name>.done at the end.
#   pwsh -File batch.ps1 -Name b1 -Lines <file> -Out <dir>
# -EndBy "HH:mm": no run starts that would end after it (run9's -Est), whatever the lock's 20 min leave.
param([string]$Name, [string]$Lines, [string]$Out, [string]$EndBy = "")
$here = $PSScriptRoot
$repo = Resolve-Path "$here\..\..\.."
New-Item -ItemType Directory $Out -Force | Out-Null
Remove-Item "$Out\$Name.done" -ErrorAction SilentlyContinue
$endCap = if ($EndBy) { "; `$e = [datetime]::ParseExact('$EndBy', 'HH:mm', `$null); if (`$e -lt `$global:K1749Deadline) { `$global:K1749Deadline = `$e }" } else { "" }
$cmd = "`$global:K1749Deadline = (Get-Date).AddSeconds(1185)$endCap; Get-Content '$Lines' | Where-Object { `$_ -and -not `$_.StartsWith('#') } | ForEach-Object { `"[{0:HH:mm:ss}] `$_`" -f (Get-Date); Invoke-Expression `"& '$here\run9.ps1' -Out '$Out\$Name' `$_`" }"
& pwsh -NoProfile -File "$repo\scripts\perf_lock.ps1" -Owner "claude K1756 s1" -What "K1756 $Name cold/warm load frame captures" -Cmd $cmd -MaxWaitMin 60
"exit $LASTEXITCODE at {0:HH:mm:ss}" -f (Get-Date) | Set-Content "$Out\$Name.done"
