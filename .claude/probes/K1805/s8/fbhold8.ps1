# K1805 s8 (fbhold8.ps1): the forced WebGPU fallbacks against a plain WebGL load, cold (a fresh profile per load,
# k1805s8-prof-fb-<id>, deleted by exact name after), in one perf-lock hold. Kinds: gl (the link, no key: today's
# WebGL), or a gfw= fault under gfb=wgpu (noad soft fxc limit fmt hang devhang ctx wgsl pipe). The kind order rotates
# by round. -Shots: the kinds whose round-1 load shoots its end state (out\<Tag>\<id>.png). One fb8.mjs line per load
# in out\<Tag>\loads.txt, the json per load beside it. Build: $env:TEMP\k1805s8-b\<Chg>\.
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1805 s8 agent' -What 'fbhold8' -Cmd "& '<this>' -Chg <sha> -Kinds gl+noad"
param([Parameter(Mandatory)][string]$Chg, [int]$Port = 5982, [int]$Rounds = 3, [string]$Kinds = 'gl+noad+limit+pipe+hang+ctx',
  [string]$Shots = 'all', [string]$Link = '?4.FGH1HtvQeDjm6e4BII&snd=none', [string]$Tag = 'fb', [int]$Cap = 90, [int]$BudgetMin = 22)
$K = $PSScriptRoot; $O = "$K\out\$Tag"; New-Item -ItemType Directory $O -Force | Out-Null
$B = "$env:TEMP\k1805s8-b"
$log = "$O\loads.txt"
function Log($m) { "$(Get-Date -Format HH:mm:ss) $m" | Tee-Object -Append $log }
if (-not (Test-Path "$B\$Chg\index.html")) { Log "no build $B\$Chg"; exit 2 }
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { Log "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList @("$K\..\..\K1456\s1\serve_multi.mjs", "$Port", $B, "s=$Chg") -PassThru -WindowStyle Hidden
$t0 = Get-Date
try {
  Log "fb start chg $Chg rounds $Rounds kinds $Kinds link $Link"
  $kl = @($Kinds -split '[,+ ]' | Where-Object { $_ })
  $shotKinds = if ($Shots -eq 'all') { $kl } else { @($Shots -split '[,+ ]' | Where-Object { $_ }) }
  :outer for ($r = 1; $r -le $Rounds; $r++) {
    $sh = ($r - 1) % $kl.Count
    $order = @($kl[$sh..($kl.Count - 1)]) + @(if ($sh -gt 0) { $kl[0..($sh - 1)] })
    foreach ($kd in $order) {
      if (((Get-Date) - $t0).TotalMinutes -gt $BudgetMin) { Log "budget reached: stop"; break outer }
      $q = if ($kd -eq 'gl') { '' } elseif ($kd -eq 'wg') { '&gfb=wgpu' } else { "&gfb=wgpu&gfw=$kd" }
      $url = "http://localhost:$Port/s/$Link$q"
      $id = "${kd}_r$r"
      $prof = "$env:TEMP\k1805s8-prof-fb-$id"
      $env:SHOT = if ($r -eq 1 -and $shotKinds -contains $kd) { "$O\$id.png" } else { $null }
      $line = node "$K\fb8.mjs" $url $prof "$O\$id.json" $Cap 2>&1 | Select-Object -Last 1
      $env:SHOT = $null
      Log "$id | $line"
      if ($prof -like '*\k1805s8-prof-fb-*') { Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue }
    }
  }
} finally {
  $env:SHOT = $null
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
  Log "fb end ($([int]((Get-Date) - $t0).TotalMinutes) min)"
}
exit 0
