# K1762 s2: one perf-lock hold (keep it under 20 min): build the -Tags previews that are missing under
# $env:TEMP\k1762s2-prev (scripts/preview.ps1 -BuildOnly; builds are load, so they run inside the hold), then K1456
# S10's drag10.ps1 (A_4, gf pass ms at rest and mid-drag, one kept profile, a 60 s warm-up cap) into out\<Out>,
# optionally after an A_4 rest capture of the first two tags (-CapDir, the 0 px check).
#   pwsh hold.ps1 -Tags 'm=<sha>,f=<sha>[,u=<sha>]' -Out d1 [-Rounds 2] [-CapDir c1] [-MaxWait <min>]
#   node agg.mjs out\<Out>...   (medians per tag)
param([Parameter(Mandatory)][string]$Tags, [Parameter(Mandatory)][string]$Out, [int]$Rounds = 2, [string]$CapDir = '',
  [int]$MaxWait = 300, [int]$WarmCapS = 60)
$here = $PSScriptRoot
$wt = (Resolve-Path (Join-Path $here '..\..\..\..')).Path
$od = Join-Path $here 'out'
New-Item -ItemType Directory -Force $od | Out-Null
$lock = Join-Path $wt 'scripts\perf_lock.ps1'
$k56 = Join-Path $wt '.claude\probes\K1456'
$root = Join-Path $env:TEMP 'k1762s2-prev'
$tm = @($Tags -split ',')
$refs = $tm | ForEach-Object { ($_ -split '=', 2)[1] }
$log = Join-Path $od "$Out.log"
$build = ($refs | ForEach-Object { "if (-not (Test-Path '$root\$_\index.html')) { & pwsh '$wt\scripts\preview.ps1' -Ref $_ -Root '$root' -BuildOnly *>> '$od\build_$_.log'; ""built $_ exit `$LASTEXITCODE at `$([int]((Get-Date) - `$t0).TotalSeconds) s"" | Out-File -Append '$log' }" }) -join "`n"
$cap = ''
if ($CapDir) {
  $cap = @"
`$srv = Start-Process node -ArgumentList @('$k56\s1\serve_multi.mjs', '5990', '$root', '$($tm[0])', '$($tm[1])') -PassThru -WindowStyle Hidden
Start-Sleep 3
& '$here\..\run_cap.ps1' -Dir 's2\$CapDir' -Links A_4 -Builds 'm=http://localhost:5990/$((($tm[0]) -split '=')[0])','f=http://localhost:5990/$((($tm[1]) -split '=')[0])' -Rest
Stop-Process -Id `$srv.Id -Force -ErrorAction SilentlyContinue
"cap done at `$([int]((Get-Date) - `$t0).TotalSeconds) s" | Out-File -Append '$log'
"@
}
$cmd = @"
`$t0 = Get-Date
"hold start `$(Get-Date -Format HH:mm:ss)" | Out-File -Append '$log'
$build
$cap
& '$k56\s10\drag10.ps1' -Root '$root' -Tags '$Tags' -Out '$od\$Out' -Port 5993 -Rounds $Rounds -WarmCapS $WarmCapS -Prof '$env:TEMP\k1762s2-prof' *>> '$log'
"drag done at `$([int]((Get-Date) - `$t0).TotalSeconds) s" | Out-File -Append '$log'
"@
& pwsh $lock -Owner 'claude K1762 s2' -What "builds + gf rest/drag A_4 $Tags" -MaxWaitMin $MaxWait -Cmd $cmd *> (Join-Path $od "lock_$Out.log")
"lock exit $LASTEXITCODE" | Out-File -Append $log
