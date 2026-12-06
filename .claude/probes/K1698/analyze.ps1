# K1698: summarize a grid jsonl (awake / torn / median) or compare two load censuses.
#   pwsh analyze.ps1 -Grid .claude/probes/K1698/out/grid1.jsonl
#   pwsh analyze.ps1 -LoadMaster <master.jsonl> -LoadNew <new.jsonl>
param([string]$Grid = '', [string]$LoadMaster = '', [string]$LoadNew = '')
if ($Grid) {
  $r = Get-Content $Grid | ForEach-Object { $_ | ConvertFrom-Json }
  $awake = @($r | Where-Object { $null -eq $_.sleptAfter })
  $slept = @($r | Where-Object { $null -ne $_.sleptAfter } | Sort-Object sleptAfter)
  $median = if ($slept.Count) { $slept[[int]($slept.Count / 2)].sleptAfter } else { $null }
  $slowest = if ($slept.Count) { $slept[-1].sleptAfter } else { $null }
  "grid $Grid : n=$($r.Count) awake=$($awake.Count) torn=$(($r | Measure-Object torn -Sum).Sum) median=$median slowest=$slowest"
  $awake | ForEach-Object { "  awake $($_.q) R$($_.R) F$($_.F)" }
}
if ($LoadMaster -and $LoadNew) {
  $m = @{}; Get-Content $LoadMaster | ForEach-Object { $j = $_ | ConvertFrom-Json; $m[$j.query] = $j.firstSleep }
  $newAwake = @(); $changed = @()
  Get-Content $LoadNew | ForEach-Object {
    $j = $_ | ConvertFrom-Json
    if ($null -eq $j.firstSleep -and $null -ne $m[$j.query]) { $newAwake += $j.query }
    if ($null -ne $m[$j.query] -and $m[$j.query] -lt 15 -and $j.firstSleep -ne $m[$j.query]) { $changed += "$($j.query): $($m[$j.query]) -> $($j.firstSleep)" }
  }
  "load compare: newlyAwake=$($newAwake.Count) $($newAwake -join ' ') ; earlyFirstSleepChanged=$($changed.Count)"
  $changed | ForEach-Object { "  $_" }
}
