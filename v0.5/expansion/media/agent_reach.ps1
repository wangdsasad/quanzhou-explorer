param(
    [Parameter(Mandatory = $true)]
    [ValidateSet('doctor', 'check', 'bilibili-search', 'bilibili-read', 'bilibili-hot', 'xhs-search', 'web-search', 'web-read')]
    [string]$Operation,

    [string]$Target,

    [ValidateSet('bilibili', 'xiaohongshu', 'web')]
    [string]$Channel = 'bilibili',

    [ValidateRange(1, 20)]
    [int]$Limit = 8
)

$ErrorActionPreference = 'Stop'
$runtimeHome = Join-Path $PSScriptRoot '.agent-home'
New-Item -ItemType Directory -Force -Path $runtimeHome | Out-Null
$env:HOME = $runtimeHome

if (-not (Get-Command agent-reach -ErrorAction SilentlyContinue)) {
    throw 'agent-reach was not found on PATH. Install or enable the existing Agent Reach command first.'
}

switch ($Operation) {
    'doctor' {
        & agent-reach doctor --text
    }
    'check' {
        & agent-reach check $Channel --text
    }
    'bilibili-search' {
        if ([string]::IsNullOrWhiteSpace($Target)) { throw 'Target must contain a search query.' }
        & agent-reach bilibili search $Target --limit $Limit
    }
    'bilibili-read' {
        if ([string]::IsNullOrWhiteSpace($Target)) { throw 'Target must contain a BV id or Bilibili URL.' }
        & agent-reach bilibili read $Target
    }
    'bilibili-hot' {
        & agent-reach bilibili hot --limit $Limit
    }
    'xhs-search' {
        if ([string]::IsNullOrWhiteSpace($Target)) { throw 'Target must contain a search query.' }
        & agent-reach xiaohongshu search $Target --limit $Limit
    }
    'web-search' {
        if ([string]::IsNullOrWhiteSpace($Target)) { throw 'Target must contain a search query.' }
        & agent-reach web search $Target --limit $Limit
    }
    'web-read' {
        if ([string]::IsNullOrWhiteSpace($Target)) { throw 'Target must contain a public page URL.' }
        & agent-reach web read $Target
    }
}

exit $LASTEXITCODE
