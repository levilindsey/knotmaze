# diag1206 sleepers: variant.ts results as a case x variant grid of sleep times (- = awake at the
# end of the run), plus the after-state torn counts.   pwsh var_tab.ps1 <jsonl>...
param([string[]]$Paths)
$Paths = @($Paths | ForEach-Object { $_ -split ',' }); $rows = foreach ($p in $Paths) { Get-Content $p | ForEach-Object { $_ | ConvertFrom-Json } }
$cases = $rows | ForEach-Object { "$($_.query -replace '&gs=6','')R$($_.R)F$($_.F)" } | Select-Object -Unique
$vars = $rows | ForEach-Object { $_.variant } | Select-Object -Unique
"case`t" + ($vars -join "`t")
foreach ($c in $cases) {
  $cells = foreach ($v in $vars) {
    $r = $rows | Where-Object { "$($_.query -replace '&gs=6','')R$($_.R)F$($_.F)" -eq $c -and $_.variant -eq $v } | Select-Object -First 1
    if (-not $r) { '?' } elseif ($null -ne $r.slept) { "$($r.slept)s/sep$($r.after.maxSep)" } else { "-/mm$($r.after.maxMove)/sep$($r.after.maxSep)" }
  }
  "$c`t" + ($cells -join "`t")
}
