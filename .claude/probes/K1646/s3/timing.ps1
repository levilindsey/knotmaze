# K1646 s3: s2's timing.ps1 on 5955 (master 87ed66338) / 5956 (candidate), tbench on src-87ed66338 and out/b/A_4.
# K1646 s2 (from K1687 s1's timing.ps1): one gf pass timing on A_4, master (5880) against the candidate (5882),
# then the table build bench (tbench.mts, master src against this worktree), both inside one perf lock.
#   pwsh timing.ps1 [-Rounds 2] [-Out out/passms_a4.json] [-Log out/lock_t.log]
# Labels master, fix, masterB, fixB (each url twice, alternating); passms.mjs's SUMMARY lines and tbench's two lines go to the log.
param([int]$Rounds = 2, [string]$Out = 'out/passms_a4.json', [string]$Log = 'out/lock_t.log')
$here = $PSScriptRoot
$q = '?4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&bgs=0&fw=0&snd=none&phw=0&prp=off'
$repo = (Resolve-Path (Join-Path $here '../../../..')).Path
$pm = Join-Path $repo '.claude/probes/K1687/s1/passms.mjs'; $pf = Join-Path $here 'out/prof1'; $o = Join-Path $here $Out
$tb = Join-Path $here 'tbench.mts'; $msrc = Join-Path $env:TEMP 'k1646s3pv\src-87ed66338'; $cap = Join-Path $here 'out/b/A_4'
$env:SEC = '10'
$cmd = "node `"$pm`" `"$pf`" `"$o`" $Rounds 'master=http://localhost:5955/$q' 'fix=http://localhost:5956/$q' 'masterB=http://localhost:5955/$q' 'fixB=http://localhost:5956/$q'; npx tsx `"$tb`" `"$msrc`" `"$repo`" `"$cap`" 8 5"
Set-Location $repo
pwsh -NoProfile -File scripts/perf_lock.ps1 -Owner "k1646-s3" -What "gf pass timing + table build A_4, master vs candidate" -Cmd $cmd *> (Join-Path $here $Log)
