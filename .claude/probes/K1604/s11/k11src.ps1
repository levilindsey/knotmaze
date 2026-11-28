# K1604 s11: the gf sources the compile worker gets and links (k11src.mjs), master vs the port, each build
# on its own warmed profile (out/profM1, out/profP1 from caps11), runs in the order M P M P. Run under the lock:
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1604 s11" -What "K1604 s11 gwMs A_4" -Cmd "& '<this>' -Port <ref>"
param([string]$MasterRef = '385f53ebe', [string]$PortRef = 'HEAD', [int]$PortM = 5697, [int]$PortP = 5698, [int]$Sec = 10, [string]$Tags = 'M,P,M,P')
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot; $repo = (git -C $here rev-parse --show-toplevel).Trim(); $out = Join-Path $here 'out'
function Kill-Tree([int]$id) { Get-CimInstance Win32_Process -Filter "ParentProcessId=$id" | ForEach-Object { Kill-Tree $_.ProcessId }; Stop-Process -Id $id -Force -ErrorAction SilentlyContinue }
$procs = @(); $srv = @{}
try {
  foreach ($b in @(@('M', $MasterRef, $PortM), @('P', $PortRef, $PortP))) {
    $tag, $ref, $port = $b; $sha = (git -C $repo rev-parse $ref).Trim()
    if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) { throw "port $port busy" }
    $root = Join-Path $env:TEMP "knotmaze-K1604s11-perf$tag"; $log = Join-Path $out "preview_perf$tag.log"
    $p = Start-Process pwsh -ArgumentList @('-NoProfile', '-File', (Join-Path $repo 'scripts/preview.ps1'), '-Port', "$port", '-Ref', $sha, '-Root', $root) -PassThru -WindowStyle Hidden -RedirectStandardOutput $log -RedirectStandardError "$log.err"
    $procs += $p; $srv[$tag] = @($port, $root, $sha, $p)
  }
  foreach ($tag in 'M', 'P') {
    $port, $root, $sha, $p = $srv[$tag]; $t0 = Get-Date; $ready = $false
    while (((Get-Date) - $t0).TotalSeconds -lt 900) {
      if ($p.HasExited) { throw "preview $tag exited" }
      try { $r = Invoke-WebRequest -UseBasicParsing "http://localhost:$port/" -TimeoutSec 5; if ($r.StatusCode -eq 200) { $ready = $true; break } } catch { Start-Sleep -Seconds 3 }
    }
    if (-not $ready) { throw "preview $tag not ready" }
    $cmd = (Get-CimInstance Win32_Process -Filter "ProcessId=$((Get-NetTCPConnection -LocalPort $port -State Listen | Select-Object -First 1).OwningProcess)").CommandLine
    if ($cmd -notlike "*$root*") { throw "listener on $port is not this preview: $cmd" }
    "preview $tag $sha on $port ready $(Get-Date -Format HH:mm:ss)"
  }
  $q = '4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&tlk=border&bgs=0&fw=0&snd=none'
  $env:SEC = "$Sec"
  Push-Location $repo
  $i = 0
  foreach ($tag in ($Tags -split ',')) {
    $i++; $port = $srv[$tag][0]; $prof = Join-Path $out "prof${tag}1"
    $env:LINK = if ($tag -eq 'P') { '1' } else { '' }
    "== gw run $i $tag $(Get-Date -Format HH:mm:ss)"
    & node (Join-Path $here 'k11src.mjs') $prof (Join-Path $out "k11src_$tag.json") "http://localhost:$port/?$q" 2>&1 | ForEach-Object { "$_" }
  }
  Pop-Location
} finally { foreach ($p in $procs) { Kill-Tree $p.Id }; "servers stopped $(Get-Date -Format HH:mm:ss)" }


