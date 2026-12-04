# K1687 s1: one gf pass timing on A_4, master (5870) against the fix (5872), under the perf lock.
#   pwsh timing.ps1 [-Rounds 2] [-Out out/passms_a4.json] [-Log out/lock_t.log]
# Labels master, fix, masterB, fixB (each url twice, alternating), passms.mjs's SUMMARY lines go to the log.
param([int]$Rounds = 2, [string]$Out = 'out/passms_a4.json', [string]$Log = 'out/lock_t.log')
$here = $PSScriptRoot
$q = '?4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&bgs=0&fw=0&snd=none&phw=0&prp=off'
$pm = Join-Path $here 'passms.mjs'; $pf = Join-Path $here 'out/prof1'; $o = Join-Path $here $Out
$repo = (Resolve-Path (Join-Path $here '../../../..')).Path
$env:SEC = '10'
$cmd = "node `"$pm`" `"$pf`" `"$o`" $Rounds 'master=http://localhost:5870/$q' 'fix=http://localhost:5872/$q' 'masterB=http://localhost:5870/$q' 'fixB=http://localhost:5872/$q'"
Set-Location $repo
pwsh -NoProfile -File scripts/perf_lock.ps1 -Owner "claude K1687 s1" -What "gf pass timing A_4, master vs fix" -Cmd $cmd *> (Join-Path $here $Log)
