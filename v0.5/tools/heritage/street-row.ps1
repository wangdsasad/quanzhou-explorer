# Work in street order. Each Blender invocation, GLB pack and placement
# must finish before the next address is started. Never parallelize this loop.
param([Parameter(Mandatory=$true)][string[]]$Codes)
$ErrorActionPreference = 'Stop'
$catalog=Get-Content -LiteralPath (Join-Path $PSScriptRoot '..\..\src\poiCatalogOld.ts') -Raw -Encoding UTF8
foreach($code in $Codes){
    $match=[regex]::Match($catalog,("$code"+":'([^']+)'"))
    if(-not $match.Success){throw "No address $code"}
    $id="front-"+$code.ToLowerInvariant()
    & (Join-Path $PSScriptRoot 'next.ps1') -Id $id -Label $match.Groups[1].Value
}
