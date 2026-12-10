# K1762 s1: one perf-lock hold (under 20 min): A_4 whole at rest, m against f (the 0 px check, out\<CapDir>), then
# drag10 again with -Rounds 4 and a 60 s warm-up cap (the profile kept from hold A is warm) into out\drag2 - the second
# sample of gf pass ms at rest and mid-drag after hold A's spread (m drag 13.6-21.8 ms per pass).
#   pwsh hold_d.ps1 -Tags 'm=<base>,f=<tip>' [-CapDir c5] [-Rounds 4] [-MaxWait <min>]
param([Parameter(Mandatory)][string]$Tags, [string]$CapDir = 'c5', [int]$Rounds = 4, [int]$MaxWait = 300)
$here = $PSScriptRoot
$wt = (Resolve-Path (Join-Path $here '..\..\..')).Path
$out = Join-Path $here 'out'
$lock = Join-Path $wt 'scripts\perf_lock.ps1'
$k56 = Join-Path $wt '.claude\probes\K1456'
$tm = @($Tags -split ',')
$cmd = @"
`$t0 = Get-Date
`$srv = Start-Process node -ArgumentList @('$k56\s1\serve_multi.mjs', '5990', '$env:TEMP\k1762-prev', '$($tm[0])', '$($tm[1])') -PassThru -WindowStyle Hidden
Start-Sleep 3
& '$here\run_cap.ps1' -Dir $CapDir -Links A_4 -Builds 'm=http://localhost:5990/m','f=http://localhost:5990/f' -Rest
Stop-Process -Id `$srv.Id -Force -ErrorAction SilentlyContinue
"cap done at `$([int]((Get-Date) - `$t0).TotalMinutes) min" | Out-File -Append '$out\drag2.log'
& '$k56\s10\drag10.ps1' -Root '$env:TEMP\k1762-prev' -Tags '$Tags' -Out '$out\drag2' -Port 5993 -Rounds $Rounds -WarmCapS 60 -Prof '$env:TEMP\k1762-prof' *>> '$out\drag2.log'
"drag done at `$([int]((Get-Date) - `$t0).TotalMinutes) min" | Out-File -Append '$out\drag2.log'
"@
& pwsh $lock -Owner 'claude K1762 s1' -What 'A_4 rest m vs fix, then gf rest+drag again' -MaxWaitMin $MaxWait -Cmd $cmd *> (Join-Path $out 'lockD.log')
