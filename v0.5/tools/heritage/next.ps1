param([Parameter(Mandatory=$true)][string]$Id,[Parameter(Mandatory=$true)][string]$Label,[string[]]$Pose)
$ErrorActionPreference='Stop'
Push-Location -LiteralPath (Join-Path $PSScriptRoot '..\..')
try {
  $env:PYTHONUTF8='1'
  if (-not $env:QZ_FONT) { $env:QZ_FONT=Join-Path $env:WINDIR 'Fonts\simkai.ttf' }
  $blender=$env:QZ_BLENDER
  if (-not $blender) {
    $launcher=Join-Path $PSScriptRoot '..\..\..\..\tools\blender.cmd'
    if (Test-Path -LiteralPath $launcher) { $blender=$launcher }
    else { $blender=(Get-Command blender.exe -CommandType Application -ErrorAction Stop).Source }
  }
  if ($Id -eq 'mintai-body') {
    node tools/heritage/mintai.mjs
    if ($LASTEXITCODE -ne 0) { throw "Museum extraction failed" }
  }
  if ($Id -eq 'laojun') {
    node tools/heritage/carving.mjs
    if ($LASTEXITCODE -ne 0) { throw "Stone carving extraction failed" }
  }
  & $blender --background --factory-startup --python-exit-code 1 --python .\tools\heritage\author.py -- $Id | Select-String 'AUTHOR |Saved as|Traceback|Error|line [0-9]+'
  if ($LASTEXITCODE -ne 0) { throw "Blender failed for $Id" }
  node tools/heritage/pack.mjs $Id
  if ($LASTEXITCODE -ne 0) { throw "Packing failed for $Id" }
  node tools/heritage/register.mjs $Id $Label @Pose
  if ($LASTEXITCODE -ne 0) { throw "Placement failed for $Id" }
} finally { Pop-Location }
