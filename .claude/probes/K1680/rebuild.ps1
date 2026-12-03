# K1680 s1: stop the old servers, rebuild this worktree (min :5853, nomin :5854), build master 2bc4dc994 and serve it on :5855.
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot
$repo = (Resolve-Path (Join-Path $here '..\..\..')).Path
& (Join-Path $here 'serve.ps1') -Stop
& (Join-Path $here 'serve.ps1') -Build
$pv = Join-Path $env:TEMP 'k1680s1p\pv'
& pwsh -NoProfile -File (Join-Path $repo 'scripts\preview.ps1') -Ref 2bc4dc994 -Root $pv -BuildOnly *> (Join-Path $here 'out\pv_build.log')
$dir = Get-ChildItem $pv -Directory | Where-Object { $_.Name -like '2bc4dc*' } | Select-Object -First 1
if (-not $dir) { throw "no master build under $pv" }
if (Get-NetTCPConnection -State Listen -LocalPort 5855 -ErrorAction SilentlyContinue) { throw "port 5855 is busy" }
$vite = Join-Path $repo 'node_modules\vite\bin\vite.js'
$log = Join-Path $here 'out\serve_5855.log'
$p = Start-Process -FilePath node -ArgumentList @($vite, 'preview', '--outDir', $dir.FullName, '--port', 5855, '--strictPort') -WorkingDirectory $repo -WindowStyle Hidden -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
[pscustomobject]@{ port = 5855; pid = $p.Id; out = $dir.FullName } | ConvertTo-Json | Set-Content (Join-Path $here 'out\server_5855.json')
for ($t = 0; $t -lt 60; $t++) { try { if ((Invoke-WebRequest 'http://localhost:5855/' -UseBasicParsing -TimeoutSec 2).StatusCode -eq 200) { break } } catch { Start-Sleep -Milliseconds 500 } }
$own = (Get-NetTCPConnection -State Listen -LocalPort 5855 -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
"serving :5855 master $($dir.Name) pid $($p.Id) listener $own"
