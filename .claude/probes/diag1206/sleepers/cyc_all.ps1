# diag1206 sleepers: one line per cycle.ts run (+ the most torn site crossing).
#   pwsh .claude/probes/diag1206/sleepers/cyc_all.ps1 [glob]
param([string]$Glob = ".claude/probes/diag1206/sleepers/out/cyc_*.json")
foreach ($f in Get-ChildItem $Glob) {
  $j = Get-Content $f | ConvertFrom-Json
  if ($null -ne $j.sleptAfter) { "$($f.BaseName) [$($j.variant)]: SLEPT +$($j.sleptAfter)"; continue }
  $src = $j.siteEnergy.PSObject.Properties | Where-Object { $_.Name -notin @('integrate') } | Sort-Object { -[double]$_.Value } | Select-Object -First 3 | ForEach-Object { "$($_.Name.Substring(0,[Math]::Min(8,$_.Name.Length)))=$([Math]::Round([double]$_.Value,3))" }
  $integ = [Math]::Round([double]$j.siteEnergy.integrate, 3)
  $torn = $j.siteXings | Sort-Object { -([Math]::Max([double]$_.over.lag, [double]$_.under.lag)) } | Select-Object -First 1
  $t = if ($torn) { "X$($torn.c) o c$($torn.over.ch)@$($torn.over.ctrl) lag$($torn.over.lag) jn$($torn.over.jnP)/$($torn.over.jnN) | u c$($torn.under.ch)@$($torn.under.ctrl) lag$($torn.under.lag) jn$($torn.under.jnP)/$($torn.under.jnN) | weld$($torn.weld) spd$($torn.speed)" } else { "-" }
  $jt = ($j.joints | ForEach-Object { "J$($_.id)d$($_.d)" }) -join ','
  "$($f.BaseName) [$($j.variant)] P$($j.period) mm$([Math]::Round($j.maxMove,3)) viol$($j.violN) site c$($j.siteSlot[0]):$($j.siteSlot[1]) integ=$integ src: $($src -join ' ')"
  "    torn: $t ; $jt"
}
