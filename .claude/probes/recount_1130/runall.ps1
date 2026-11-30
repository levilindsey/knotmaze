$h=$PSScriptRoot; $cap=Join-Path $h 'cap.ps1'
function Run($jobs){ $ps=foreach($j in $jobs){ Start-Process pwsh -ArgumentList (@('-NoProfile','-File',$cap)+$j) -PassThru -NoNewWindow -RedirectStandardOutput (Join-Path $h ("out\log_"+($j -join '_').Replace('\','').Replace(':','')+".txt")) }; $ps|Wait-Process }
New-Item -ItemType Directory (Join-Path $h out) -Force|Out-Null
$env:FRAME_TIMEOUT_MS='480000'
$env:WARM='1'
Run @(@('-Port',5800,'-Tag','w1','-Mazes','A_3','-Prof','out\p1'),@('-Port',5800,'-Tag','w2','-Mazes','A_3','-Prof','out\p2'),@('-Port',5800,'-Tag','w3','-Mazes','A_3','-Prof','out\p3'),@('-Port',5801,'-Tag','w4','-Mazes','A_3','-Prof','out\p4'),@('-Port',5802,'-Tag','w5','-Mazes','A_3','-Prof','out\p5'))
$env:WARM=$null
'warm done '+(Get-Date)
Run @(@('-Port',5800,'-Tag','m0','-Mazes','A_3,A_5,A_8,A_b','-Prof','out\p1','-Gw','1'),@('-Port',5800,'-Tag','m0','-Mazes','A_4,A_6,A_9,A_c','-Prof','out\p2','-Gw','1'),@('-Port',5800,'-Tag','m0','-Mazes','A_7,A_a,A_d','-Prof','out\p3','-Gw','1'))
'm0 done '+(Get-Date)
$pin=Join-Path $h 'out\m0'
Run @(@('-Port',5800,'-Tag','m1','-Mazes','A_3,A_5,A_8,A_b','-Prof','out\p1','-PinRoot',$pin),@('-Port',5800,'-Tag','m1','-Mazes','A_4,A_6,A_9,A_c','-Prof','out\p2','-PinRoot',$pin),@('-Port',5800,'-Tag','m1','-Mazes','A_7,A_a,A_d','-Prof','out\p3','-PinRoot',$pin))
'm1 done '+(Get-Date)
$k='C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1604-s7\.claude\probes\K1604\s7\out\m0'
Run @(@('-Port',5801,'-Tag','old','-Mazes','A_3,A_4','-Prof','out\p4','-PinRoot',$k,'-Gw','1'),@('-Port',5802,'-Tag','oldfix','-Mazes','A_3,A_4','-Prof','out\p5','-PinRoot',$k,'-Gw','1'))
'ALL DONE '+(Get-Date)
