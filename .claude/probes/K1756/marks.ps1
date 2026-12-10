# K1756 s1: a PROBE-ONLY instrumented build. Adds performance.mark("k:<name>") at the cold load's landmarks to the
# source tree <Src> (a worktree), for tl.mjs to read; -Revert restores the touched files with git checkout. Never
# committed: run it, build, revert.
#   & .\marks.ps1 -Src <worktree> [-Revert]
param([string]$Src, [switch]$Revert)
$files = @("src/main.ts", "src/app/scene.ts", "src/app/lifecycle.ts", "src/physics/worker_host.ts")
if ($Revert) { git -C $Src checkout -- @files; "reverted"; return }
$edits = @(
  @("src/main.ts", "const app = new Application();", "performance.mark(`"k:mod`");`nconst app = new Application();"),
  @("src/main.ts", "async function main(): Promise<void> {", "async function main(): Promise<void> {`n  performance.mark(`"k:main`");"),
  @("src/main.ts", "  await app.init({", "  performance.mark(`"k:init0`");`n  await app.init({"),
  @("src/main.ts", "  const warmup = startShaderWarmup(app.renderer, (n) =>", "  performance.mark(`"k:warm0`");`n  const warmup = startShaderWarmup(app.renderer, (n) =>"),
  @("src/main.ts", "  warmup.afterWave1(() => {`n    background.container.renderable = true;", "  warmup.afterWave1(() => {`n    performance.mark(`"k:wave1`");`n    background.container.renderable = true;"),
  @("src/app/scene.ts", "    const sceneParams = { ...params, title: deps.dailyTitle(), glyphs2: GLYPHS2 };", "    performance.mark(`"k:gen0`");`n    const sceneParams = { ...params, title: deps.dailyTitle(), glyphs2: GLYPHS2 };"),
  @("src/app/scene.ts", "    ps = host.build(graph, sceneParams);", "    performance.mark(`"k:gen1`");`n    ps = host.build(graph, sceneParams);`n    performance.mark(`"k:build1`");"),
  @("src/app/lifecycle.ts", "  function beginSettle(): void {", "  function beginSettle(): void {`n    performance.mark(`"k:bs`");"),
  @("src/app/lifecycle.ts", "  function finishPresettle(): void {", "  function finishPresettle(): void {`n    performance.mark(`"k:fp`");"),
  @("src/app/lifecycle.ts", "      physState = `"live`";`n      host.goLive(params.settleBudget);", "      physState = `"live`";`n      performance.mark(`"k:pic`");`n      host.goLive(params.settleBudget);"),
  @("src/physics/worker_host.ts", "  private onMessage(msg: WorkerToMain): void {", "  private onMessage(msg: WorkerToMain): void {`n    if (msg.type !== `"snap`" && performance.getEntriesByName(`"k:w:`" + msg.type).length === 0) performance.mark(`"k:w:`" + msg.type);")
)
foreach ($e in $edits) {
  $p = Join-Path $Src $e[0]
  $t = [IO.File]::ReadAllText($p) -replace "`r`n", "`n"
  $n = ([regex]::Matches($t, [regex]::Escape($e[1]))).Count
  if ($n -ne 1) { throw "marks: '$($e[1])' found $n times in $($e[0])" }
  $t = $t.Replace($e[1], $e[2])
  [IO.File]::WriteAllText($p, $t)
}
"marked $($edits.Count)"
