# K1456 S1e: build several refs one at a time into one root (scripts/preview.ps1 -BuildOnly), and check each
# build's stamp names its commit. Serve them with serve_multi.mjs <port> <root> tag=<short sha> ...
#   & .\s1e_build.ps1 -Root <dir> -Refs <sha>,<sha>,...
param([Parameter(Mandatory)][string]$Root, [Parameter(Mandatory)][string[]]$Refs)
$repo = Resolve-Path (Join-Path $PSScriptRoot "..\..\..\..")
foreach ($r in $Refs) {
  $short = (git -C $repo rev-parse --short=9 $r).Trim()
  "$(Get-Date -Format HH:mm:ss) build $short"
  & pwsh -NoProfile -File (Join-Path $repo "scripts\preview.ps1") -Ref $short -Root $Root -BuildOnly *> (Join-Path $Root "build-$short.log")
  $dir = Join-Path $Root $short
  $hit = Get-ChildItem (Join-Path $dir "assets") -Filter *.js -ErrorAction SilentlyContinue | Select-String -Pattern $short.Substring(0, 7) -SimpleMatch -List | Select-Object -First 1
  "  exit $LASTEXITCODE dir $(Test-Path $dir) stamp $([bool]$hit)"
}
