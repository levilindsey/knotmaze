# K1626 s6: s6_circle.ts over a grid of violent circles (radius x frames x link) on several src roots, N at a time.
# One line per run: root, link, R, F, then the probe's last line (asleep at ... / NOT asleep ...).
#   pwsh .claude/probes/K1626/s6_gestures.ps1 -Roots '.claude/probes/K1626/out/rm','.' [-Links '?7&gs=6','?11&gs=6'] [-R 2,3,3.5] [-F 30,40,50] [-N 8]
param([string[]]$Roots = @('.claude/probes/K1626/out/rm', '.'), [string[]]$Links = @('?7&gs=6', '?11&gs=6'),
  [double[]]$R = @(2, 3, 3.5), [int[]]$F = @(30, 40, 50), [int]$N = 8, [int]$Frames = 400, [string]$Tag = 'gest')
$wt = Resolve-Path (Join-Path $PSScriptRoot '..\..\..')
$o = Join-Path $wt ".claude\probes\K1626\out\$Tag"
New-Item -ItemType Directory -Force $o | Out-Null
$jobs = foreach ($root in $Roots) { foreach ($l in $Links) { foreach ($rad in $R) { foreach ($fr in $F) { [pscustomobject]@{ root = $root; link = $l; r = $rad; f = $fr } } } } }
$running = @()
$i = 0
foreach ($j in $jobs) {
  while (@($running | Where-Object { -not $_.p.HasExited }).Count -ge $N) { Start-Sleep -Milliseconds 300 }
  $env:R = "$($j.r)"; $env:F = "$($j.f)"; $env:QUIET = '1'
  $j | Add-Member log (Join-Path $o "g$i.log")
  $p = Start-Process node -WorkingDirectory $wt -NoNewWindow -PassThru -RedirectStandardOutput $j.log -RedirectStandardError (Join-Path $o "g$i.err") `
    -ArgumentList @('scripts/run_node.mjs', '.claude/probes/K1626/s6_circle.ts', $j.root, $j.link, "$Frames")
  $running += [pscustomobject]@{ p = $p; j = $j }
  $i++
}
$running | ForEach-Object { $_.p.WaitForExit() }
foreach ($x in $running) { "$($x.j.root) $($x.j.link) R$($x.j.r) F$($x.j.f) :: $(Get-Content $x.j.log -Tail 1)" }
