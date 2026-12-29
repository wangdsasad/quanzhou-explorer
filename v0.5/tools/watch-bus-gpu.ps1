# Run concurrently with check-bus.mjs on Windows. Use a fresh SHOTS directory.
param([Parameter(Mandatory)][string]$Shots)
$ErrorActionPreference = 'Stop'
$journal = Join-Path $Shots 'browser.jsonl'
$out = Join-Path $Shots 'gpu.jsonl'
if (Test-Path -LiteralPath $out) { throw "Existing GPU journal $out" }
$deadline = (Get-Date).AddMinutes(3)
do {
    if ((Get-Date) -gt $deadline) { throw "No run header in $journal" }
    Start-Sleep -Seconds 1
    if (Test-Path -LiteralPath $journal) {
        $run = Get-Content -LiteralPath $journal -Encoding utf8 | ConvertFrom-Json | Where-Object event -EQ run | Select-Object -Last 1
    }
} until ($run)
while (Get-Process -Id $run.nodePid -ErrorAction SilentlyContinue) {
    $rows = Get-Content -LiteralPath $journal -Encoding utf8 | ConvertFrom-Json
    $latest = $rows | Where-Object gpuPid | Select-Object -Last 1
    if ($latest) {
        $gpu = $latest.gpuPid
        $memory = @(Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUProcessMemory -Filter "Name LIKE 'pid_$($gpu)_%'" |
            Where-Object { $_.Name.StartsWith("pid_$($gpu)_") } | Select-Object Name,DedicatedUsage,SharedUsage)
        [ordered]@{at=[datetime]::UtcNow.ToString('o');phase=$rows[-1].phase;gpuPid=$gpu;adapters=$memory} |
            ConvertTo-Json -Compress -Depth 4 | Add-Content -LiteralPath $out -Encoding utf8
    }
    if ($rows[-1].event -eq 'passed') { break }
    Start-Sleep -Seconds 4
}
