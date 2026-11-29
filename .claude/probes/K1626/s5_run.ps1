# K1626 s5: hook-law variants. Runs s4_var.ps1 (census.ts under globalThis.__K1626S4 = the json; a tag
# ending in _f is frozen: set after a plain settle to sleep), then s5_tip.ts on each variant's states
# (tips + paper dumps in out/s4v_<tag>/), then a side-by-side of J28 and J149 against out/s4_<Base>.
#   & .claude/probes/K1626/s5_run.ps1 -Vars 'tag=json' ... [-Mazes L] [-Base master] [-Eyes J28xX64,J149xX305]
param([string[]]$Vars, [string[]]$Mazes = @('L'), [string]$Base = 'master', [string]$Eyes = 'J28xX64,J149xX305')
$wt = Resolve-Path "$PSScriptRoot/../../.."
Set-Location $wt
$o = '.claude/probes/K1626/out'
& "$PSScriptRoot/s4_var.ps1" -Vars $Vars -Mazes $Mazes -Base $Base | Select-String -Pattern '^===|sleep=|^total|J28x|J149x|J138x|J64x|J13x|moved' | ForEach-Object { $_.Line }
$procs = @()
$dirs = @("$o/s4_$Base") + ($Vars | ForEach-Object { "$o/s4v_$(($_ -split '=', 2)[0])" })
foreach ($d in $dirs) {
  $env:DUMP = $d
  $procs += Start-Process node -ArgumentList (@('scripts/run_node.mjs', '.claude/probes/K1626/s5_tip.ts', '.claude/probes/K1626/out/rm', "$d/tip.json", $d) + $Mazes) `
    -RedirectStandardOutput "$d/tip.txt" -RedirectStandardError "$d/tip.err" -NoNewWindow -PassThru
}
$procs | Wait-Process
$env:DUMP = $null
foreach ($d in $dirs) { "--- $d"; Get-Content "$d/tip.txt" | Select-String -Pattern 'J28x|J149x|J145x|J27x' | ForEach-Object { $_.Line } }
python "$PSScriptRoot/s5_cmp.py" "$o/s5_cmp.png" ($dirs -join ',') $Eyes 0.6
