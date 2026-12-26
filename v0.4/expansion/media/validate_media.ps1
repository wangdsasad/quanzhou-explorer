$ErrorActionPreference = 'Stop'
$mediaDirectory = Split-Path -Parent $MyInvocation.MyCommand.Path

python (Join-Path $mediaDirectory 'validate_evidence.py') (Join-Path $mediaDirectory 'evidence.json')
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

python (Join-Path $mediaDirectory 'validate_index.py') (Join-Path $mediaDirectory 'baseline-v0.3-index.json')
exit $LASTEXITCODE
