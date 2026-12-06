# diag1206 sleepers: one cycle.ts summary as a few lines (never the whole json).
#   pwsh .claude/probes/diag1206/sleepers/cyc_tab.ps1 <out/cyc_x.json> [subRows=6]
param([string]$Path, [int]$Rows = 6)
$j = Get-Content $Path | ConvertFrom-Json
if ($null -ne $j.sleptAfter) { "$($j.query) R$($j.R) F$($j.F) $($j.variant): SLEPT at +$($j.sleptAfter)"; return }
"$($j.query) R$($j.R) F$($j.F) var[$($j.variant)] site p$($j.site) c$($j.siteSlot[0]):$($j.siteSlot[1]) @$($j.siteXY -join ',') period $($j.period) resid $($j.periodResidMin) maxMove $([Math]::Round($j.maxMove,4)) viol $($j.violN) riders $($j.ridersPending) sticky $($j.sticky) emergent $($j.emergent) vOut2 $($j.vOutSqTotal)"
"  E all : " + (($j.energy.PSObject.Properties | % { "$($_.Name.Substring(0,[Math]::Min(9,$_.Name.Length)))=$($_.Value)" }) -join ' ')
"  E site: " + (($j.siteEnergy.PSObject.Properties | % { "$($_.Name.Substring(0,[Math]::Min(9,$_.Name.Length)))=$($_.Value)" }) -join ' ')
"  top: " + (($j.top | Select-Object -First 6 | % { "c$($_.slot[0]):$($_.slot[1])=$($_.vmax)" }) -join ' ')
foreach ($x in $j.siteXings) { "  X$($x.c) o(c$($x.over.ch) $($x.over.ctrl) lag$($x.over.lag) jn$($x.over.jnP)/$($x.over.jnN) disp$($x.over.disp)) u(c$($x.under.ch) $($x.under.ctrl) lag$($x.under.lag) jn$($x.under.jnP)/$($x.under.jnN) disp$($x.under.disp)) weld$($x.weld) spd$($x.speed)" }
foreach ($jt in $j.joints) { "  J$($jt.id) d$($jt.d) " + (($jt.members | % { "c$($_[0]):$($_[1])" }) -join ' ') }
$sub = $Path -replace '\.json$', '.sub.tsv'
if (Test-Path $sub) { Get-Content $sub -TotalCount ($Rows + 1) | % { "  " + ((($_ -split "`t")[0..15]) -join ' ') } }
