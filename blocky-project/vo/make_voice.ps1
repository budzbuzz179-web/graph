# Placeholder voice-over: reads script.txt with a built-in Windows voice into vo/voice.wav (44.1 kHz mono 16-bit).
param([string]$Script = "script.txt", [string]$Out = "vo\voice.wav", [string]$Voice = "Microsoft Zira Desktop", [int]$Rate = 1)
Add-Type -AssemblyName System.Speech
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer
$s.SelectVoice($Voice)
$s.Rate = $Rate
$fmt = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(44100, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
$s.SetOutputToWaveFile((Resolve-Path -LiteralPath (Split-Path $Out)).Path + "\" + (Split-Path $Out -Leaf), $fmt)
$text = (Get-Content -LiteralPath $Script -Encoding UTF8 | Where-Object { $_.Trim() }) -join "`n"
$s.Speak($text)
$s.SetOutputToNull()
$s.Dispose()
