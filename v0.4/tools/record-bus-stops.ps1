# Rebuild the bundled mono PCM announcements with Windows' offline Mandarin voice.
# Run from v0.4 in PowerShell 7. Requires Node.js with TypeScript support.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
$names = node --input-type=module -e "import {stopNames} from './src/transit/planner.ts'; console.log(JSON.stringify(stopNames))" | ConvertFrom-Json
if ($LASTEXITCODE -ne 0 -or !$names) { throw 'No stops found' }
$voice = [System.Speech.Synthesis.SpeechSynthesizer]::new()
$format = [System.Speech.AudioFormat.SpeechAudioFormatInfo]::new(16000, 'Sixteen', 'Mono')
$clips = [ordered]@{}
try {
    $voice.SelectVoice('Microsoft Huihui Desktop')
    $voice.Rate = 1
    foreach ($name in $names) {
        $label = $name.Replace('蟳埔','寻谱').Replace('福厦','福夏').Replace('（桥南）','桥南').Replace('1916','一九一六').Replace('陈埭','陈代')
        $label = $label.Replace('（','，').Replace('）','')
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
