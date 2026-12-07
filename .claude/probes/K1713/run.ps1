# K1713 s1: run cap.ps1 sequences under the machine perf lock (waits inside this one command). Usage:
#   pwsh run.ps1 -Seq "5960|dbg|A_4|none||dbg.json|;5961|m0|A_4,D_1|none|||"   (sequences split by ;, each port|tag|mazes|hashFrom|pinFrom|patch|extra)
param([Parameter(Mandatory)][string]$Seq, [int]$MaxWaitMin = 120)
$here = $PSScriptRoot
$repo = (Resolve-Path (Join-Path $here '..\..\..')).Path
$Seqs = $Seq.Split(";"); $lines = foreach ($s in $Seqs) { $f = $s.Split('|'); "& '$here\cap.ps1' -Port $($f[0]) -Tag '$($f[1])' -Mazes '$($f[2])' -HashFrom '$($f[3])' -PinFrom '$($f[4])' -Patch '$($f[5])' -Extra '$($f[6])'" }
$cmd = ($lines -join '; ') + " *> '$here\out\run.log'"
New-Item -ItemType Directory (Join-Path $here 'out') -Force | Out-Null
Set-Location $repo
pwsh -NoProfile -File (Join-Path $repo 'scripts\perf_lock.ps1') -Owner 'claude K1713 s1' -What "K1713 captures ($($Seqs.Count) seq)" -Cmd $cmd -MaxWaitMin $MaxWaitMin
"exit $LASTEXITCODE"