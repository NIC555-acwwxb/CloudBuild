param([switch]$Lobby)
$ErrorActionPreference='Stop'
if($Lobby){node build.mjs --lobby} else {node build.mjs}
if ($LASTEXITCODE) {throw 'Build failed'}
node icon.mjs
if ($LASTEXITCODE) {throw 'Icon failed'}
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zipPath=Join-Path $PWD $(if($Lobby){'CloudBuild-Lobby-26.4.zip'}else{'CloudBuild-26.4.zip'})
$stream=[IO.File]::Open($zipPath,[IO.FileMode]::Create)
$zip=[IO.Compression.ZipArchive]::new($stream,[IO.Compression.ZipArchiveMode]::Create)
try {
 $base=(Resolve-Path out).Path
 if($Lobby){$base=Join-Path $base 'lobby'; Copy-Item -LiteralPath out/pack.png -Destination "$base/pack.png"}
 foreach($name in Get-Content "$base/paths.txt") {
   [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,(Join-Path $base $name),$name) | Out-Null
 }
} finally { $zip.Dispose(); $stream.Dispose() }
