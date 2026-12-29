param([string]$MC=$env:MC_VERSION_DIR,[ValidateSet('test','release','reload','lobby')][string]$Mode='test')
$ErrorActionPreference='Stop'
if (-not $MC) { $MC=Join-Path $env:APPDATA '.minecraft/versions/26.4' }
$MC=(Resolve-Path -LiteralPath $MC).Path
$id=Split-Path $MC -Leaf
$manifest=Get-Content -Raw -LiteralPath "$MC/$id.json" | ConvertFrom-Json
$libraries=foreach ($lib in $manifest.libraries) {
 if ($lib.downloads.artifact -and $lib.name -notmatch 'natives-') {
   $path=Join-Path "$MC/../../libraries" $lib.downloads.artifact.path
   if (Test-Path $path) {(Resolve-Path $path).Path}
 }
}
$root=$PWD.Path
$lab=New-Item -Force -ItemType Directory -Path "lab/$Mode-$(Get-Date -Format yyyyMMdd-HHmmss-fff)"
$env:CLASSPATH="$($lab.FullName);$MC/$id.jar;" + ($libraries -join ';')
if ($Mode -eq 'lobby') {
 New-Item -ItemType Directory -Path "$lab/CloudBuild/datapacks" | Out-Null
 Copy-Item ./CloudBuild-Lobby-26.4.zip "$lab/CloudBuild/datapacks/"
} elseif ($Mode -eq 'reload') {
 Expand-Archive -LiteralPath ./CloudBuild-World-26.4.zip -DestinationPath $lab
} else {
 New-Item -ItemType Directory -Path "$lab/CloudBuild/datapacks" | Out-Null
 if(Test-Path ./CloudBuild-26.4.zip){Copy-Item ./CloudBuild-26.4.zip "$lab/CloudBuild/datapacks/"}
}
Push-Location $lab
try {
 javac -encoding UTF-8 -d . "$root/Verify.java" "$root/LobbyTest.java"
 if($LASTEXITCODE){throw 'compile error'}
 java -Xmx1600m -XX:ActiveProcessorCount=5 --enable-native-access=ALL-UNNAMED Verify $Mode
 if($LASTEXITCODE){throw 'check failed'}
} finally { Pop-Location }
