# K1637 s1: run the arm census (arms.mts) and the face census (faces.mts) on every census maze in parallel.
#   pwsh .claude/probes/K1637/run.ps1 -Tag <tag> [-Mazes A_3,A_4] [-Par 8] [-NoFaces]
param([Parameter(Mandatory)][string]$Tag, [string]$Mazes = "", [int]$Par = 8, [switch]$NoFaces)
$root = (Resolve-Path "$PSScriptRoot\..\..\..").Path
$all = @("A_3","A_4","A_5","A_6","A_7","A_8","A_9","A_a","A_b","A_c","A_d","D_1","D_2","D_3","D_4","D_5","D_6","D_7","D_8","D_9","D_a","L")
$list = if ($Mazes) { $Mazes.Split(",") } else { $all }
$log = Join-Path $PSScriptRoot "out\$Tag"; New-Item -ItemType Directory -Force $log | Out-Null
$jobs = @()
if (-not $NoFaces) {
  $jobs += Start-Process -FilePath node -ArgumentList @("scripts/run_node.mjs", ".claude/probes/K1637/faces.mts", $Tag, "900", ($list -join ",")) -WorkingDirectory $root -RedirectStandardOutput "$log\faces.log" -RedirectStandardError "$log\faces.err" -NoNewWindow -PassThru
}
$queue = [System.Collections.Queue]::new($list)
$running = @()
while ($queue.Count -gt 0 -or $running.Count -gt 0) {
  $running = @($running | Where-Object { -not $_.HasExited })
  while ($queue.Count -gt 0 -and $running.Count -lt $Par) {
    $m = $queue.Dequeue()
    $running += Start-Process -FilePath node -ArgumentList @("scripts/run_node.mjs", ".claude/probes/K1637/arms.mts", $Tag, $m) -WorkingDirectory $root -RedirectStandardOutput "$log\arms_$m.log" -RedirectStandardError "$log\arms_$m.err" -NoNewWindow -PassThru
  }
  Start-Sleep -Seconds 3
}
foreach ($j in $jobs) { $j.WaitForExit() }
Get-Content "$log\arms_*.log" | Where-Object { $_ -match "^\w+ tw=" }
if (-not $NoFaces) { Get-Content "$log\faces.log" | Where-Object { $_ -match "splices" } }
