# K1604 s16: master and stage 16 captured side by side (A_3, A_4, A_6), pinned to s11's m0 views and hashes (../s14/out/m0).
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1604 s16" -What "K1604 s16 caps" -Cmd "& '<this>' -RefS <sha>"
param([string]$RefM = 'origin/master', [Parameter(Mandatory)][string]$RefS, [string]$Streams = 'A_3;A_4;A_6', [string]$TagM = 'm16', [string]$TagS = 's16')
$here = $PSScriptRoot; $run = Join-Path $here 'run16.ps1'; $out = Join-Path $here 'out'; New-Item -ItemType Directory $out -Force | Out-Null
$a = Start-Process pwsh -PassThru -NoNewWindow -RedirectStandardOutput (Join-Path $out "run_$TagM.log") -ArgumentList @('-NoProfile','-File',$run,'-Ref',$RefM,'-Port','5720','-Tag',$TagM,'-PinFrom','m0','-HashFrom','m0','-WarmMazes','A_3','-ProfPrefix','profM','-Streams',$Streams)
$b = Start-Process pwsh -PassThru -NoNewWindow -RedirectStandardOutput (Join-Path $out "run_$TagS.log") -ArgumentList @('-NoProfile','-File',$run,'-Ref',$RefS,'-Port','5721','-Tag',$TagS,'-PinFrom','m0','-HashFrom','m0','-WarmMazes','A_3','-ProfPrefix','profS','-Streams',$Streams)
$a,$b | Wait-Process
"CAPS16 DONE $(Get-Date -Format HH:mm:ss)"
