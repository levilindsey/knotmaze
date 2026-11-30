param([string]$Ref,[int]$Port,[string]$Name)
$repo=(git rev-parse --show-toplevel).Trim(); $sha=(git rev-parse $Ref).Trim()
$root=Join-Path $env:TEMP "knotmaze-recount1130-$Name"
$log="$env:TEMP\recount1130_$Name.log"
$p=Start-Process pwsh -ArgumentList @('-NoProfile','-File',(Join-Path $repo 'scripts/preview.ps1'),'-Port',"$Port",'-Ref',$sha,'-Root',$root) -PassThru -WindowStyle Hidden -RedirectStandardOutput $log -RedirectStandardError "$log.err"
"$Name pid $($p.Id) sha $sha log $log"
