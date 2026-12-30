param([int]$From=1,[int]$Through=14)
$ErrorActionPreference='Stop'
$groups=(Get-Content -LiteralPath (Join-Path $PSScriptRoot 'chongwu-plan.json') -Raw -Encoding UTF8 | ConvertFrom-Json).groups
foreach ($i in $From..$Through) {
  $code='wall'+$i.ToString('00')
  $part=$groups.$code
  if ($null -eq $part) { throw "Missing wall section $code" }
  $pose=@([string]$part.x,[string]$part.z,'6.31','0','@fort')
  & (Join-Path $PSScriptRoot 'next.ps1') -Id ('chongwu-'+$code) -Label ('崇武古城 · 城垣'+$i.ToString('00')+'段') -Pose $pose
}
