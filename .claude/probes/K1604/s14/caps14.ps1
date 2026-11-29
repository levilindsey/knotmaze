# K1604 s14: master now and stage 14 captured side by side (A_3, A_4, A_6), pinned to s11's m0 views and hashes.
param([string]$RefM = '081a87f19', [string]$RefS = 'd8312b3a9', [string]$Streams = 'A_3;A_4;A_6', [string]$TagM = 'mnow', [string]$TagS = 's14')
$here = $PSScriptRoot; $run = Join-Path $here 'run14.ps1'; $out = Join-Path $here 'out'
$a = Start-Process pwsh -PassThru -NoNewWindow -RedirectStandardOutput (Join-Path $out "run_$TagM.log") -ArgumentList @('-NoProfile','-File',$run,'-Ref',$RefM,'-Port','5710','-Tag',$TagM,'-PinFrom','m0','-HashFrom','m0','-WarmMazes','A_3','-ProfPrefix','profM','-Streams',$Streams)
$b = Start-Process pwsh -PassThru -NoNewWindow -RedirectStandardOutput (Join-Path $out "run_$TagS.log") -ArgumentList @('-NoProfile','-File',$run,'-Ref',$RefS,'-Port','5711','-Tag',$TagS,'-PinFrom','m0','-HashFrom','m0','-WarmMazes','A_3','-ProfPrefix','profS','-Streams',$Streams)
$a,$b | Wait-Process
"CAPS14 DONE $(Get-Date -Format HH:mm:ss)"