# Rebuild the bundled mono PCM announcements with Windows' offline Mandarin voice.
# Run from v0.5 in PowerShell 7. Requires Node.js with TypeScript support.
param([switch]$MissingOnly)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
$names = node --input-type=module -e "import {stopNames} from './src/transit/planner.ts'; console.log(JSON.stringify(stopNames))" | ConvertFrom-Json
if ($LASTEXITCODE -ne 0 -or !$names) { throw 'No stops found' }
$voice = [System.Speech.Synthesis.SpeechSynthesizer]::new()
$format = [System.Speech.AudioFormat.SpeechAudioFormatInfo]::new(16000, 'Sixteen', 'Mono')
$clips = [ordered]@{}
if ($MissingOnly) { $existing = Get-Content 'src/transit/voice.json' -Raw -Encoding utf8 | ConvertFrom-Json -AsHashtable }
try {
    $voice.SelectVoice('Microsoft Huihui Desktop')
    $voice.Rate = 1
    foreach ($name in $names) {
        if ($MissingOnly -and $existing[$name]) { $clips[$name] = $existing[$name]; continue }
        $label = $name.Replace('蟳埔','寻谱').Replace('福厦','福夏').Replace('（桥南）','桥南').Replace('1916','一九一六').Replace('陈埭','陈代')
        $label = $label.Replace('（','，').Replace('）','').Replace('洛伽寺','洛迦寺').Replace('大红埔','大红谱')
        $label = $label.Replace('上埔村','上谱村').Replace('晋江SM广场','晋江 S M 广场')
        $label = $label.Replace('小岞','小作').Replace('大岞','大作').Replace('田墘','田前').Replace('东埔','东谱').Replace('埔仔村','谱仔村').Replace('洪濑','洪赖').Replace('清濛','清蒙')
        $label = $label.Replace('坵洋','秋洋').Replace('西埔村','西谱村').Replace('苏厝','苏措').Replace('蔡厝','蔡措')
        $audio = [System.IO.MemoryStream]::new()
        $voice.SetOutputToAudioStream($audio, $format)
        $voice.Speak("$label，到了。")
        $voice.SetOutputToNull()
        if ($audio.Length -lt 16000) { throw "Failed to render $name" }
        $clips[$name] = [Convert]::ToBase64String($audio.ToArray())
        Write-Output ('{0} {1:N2}s' -f $name,($audio.Length/32000))
        $audio.Dispose()
    }
} finally {
    $voice.Dispose()
}
$clips | ConvertTo-Json -Compress | Set-Content -LiteralPath 'src/transit/voice.json' -Encoding utf8NoBOM
