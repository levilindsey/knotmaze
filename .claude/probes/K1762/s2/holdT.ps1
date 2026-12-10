# K1762 s2: one perf-lock hold (under 20 min) of the three-build rise check: build the -Tags previews missing under
# $env:TEMP\k1762s2-prev, then drag11.ps1 (A_4, gf pass ms at rest and mid-drag, one kept profile k1762s2-tprof,
# rounds -From.. interleaved o k m / m k o) into out\<Out>. 7 rounds of 3 builds (~70 s a run) take two holds:
#   pwsh holdT.ps1 -Out r3 -From 1 -Rounds 4          (builds + warm-ups + 4 rounds, ~17 min)
#   pwsh holdT.ps1 -Out r3 -From 5 -Rounds 3 -NoWarm   (~11 min)
#   node agg.mjs out\r3      (medians per tag; agg's "vs m" column is against today's master)
param([Parameter(Mandatory)][string]$Out, [int]$From = 1, [int]$Rounds = 4, [switch]$NoWarm, [int]$MaxWait = 300, [switch]$Test,
  [string]$Tags = 'o=25d18a37a,k=3fece77c8,m=692347c52', [string]$Extra = 'o=&rp=gf&gfh=1')
$here = $PSScriptRoot
$wt = (Resolve-Path (Join-Path $here '..\..\..\..')).Path
$od = Join-Path $here 'out'
New-Item -ItemType Directory -Force $od | Out-Null
$lock = Join-Path $here 'perf_lock2.ps1'
$root = Join-Path $env:TEMP 'k1762s2-prev'
$refs = @($Tags -split ',') | ForEach-Object { ($_ -split '=', 2)[1] }
$log = Join-Path $od "$Out.log"
$build = ($refs | ForEach-Object { "if (-not (Test-Path '$root\$_\index.html')) { & pwsh '$wt\scripts\preview.ps1' -Ref $_ -Root '$root' -BuildOnly *>> '$od\build_$_.log'; ""built $_ exit `$LASTEXITCODE at `$([int]((Get-Date) - `$t0).TotalSeconds) s"" | Out-File -Append '$log' }" }) -join "`n"
$nw = if ($NoWarm) { ' -NoWarm' } else { '' }
# -Test (or a file out\<Out>-<From>.test, for a hold already queued): npm test in the worktree before the drag runs, in
# the same hold (out\test2.log), so the suite's re-run needs no second hand-over.
if (Test-Path (Join-Path $od "$Out-$From.test")) { $Test = $true }
$testCmd = if ($Test) { "Push-Location '$wt'; npm test *> '$od\test2.log'; ""npm test exit `$LASTEXITCODE"" | Out-File -Append '$od\test2.log'; Pop-Location; ""test done at `$([int]((Get-Date) - `$t0).TotalSeconds) s"" | Out-File -Append '$log'" } else { '' }
# A file out\<Out>-<From>.pre holds more commands for the same hold, run before the test and the drag runs (step 3's sheets).
$preFile = Join-Path $od "$Out-$From.pre"
$preCmd = if (Test-Path $preFile) { (Get-Content $preFile -Raw) + "; `"pre done at `$([int]((Get-Date) - `$t0).TotalSeconds) s`" | Out-File -Append '$log'" } else { '' }
$cmd = @"
`$t0 = Get-Date
"hold start `$(Get-Date -Format HH:mm:ss) rounds $From..$($From + $Rounds - 1)" | Out-File -Append '$log'
$build
$preCmd
$testCmd
& '$here\drag11.ps1' -Root '$root' -Tags '$Tags' -Extra '$Extra' -Out '$od\$Out' -Port 5993 -From $From -Rounds $Rounds$nw *>> '$log'
"drag done at `$([int]((Get-Date) - `$t0).TotalSeconds) s" | Out-File -Append '$log'
"@
& pwsh $lock -Owner 'claude K1762 s2' -What "three-build rise: gf rest/drag A_4 $Tags r$From+$Rounds" -MaxWaitMin $MaxWait -Cmd $cmd *> (Join-Path $od "lock_$Out-$From.log")
"lock exit $LASTEXITCODE" | Out-File -Append $log
