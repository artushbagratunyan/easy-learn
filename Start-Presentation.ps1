param([switch]$Check)
$ErrorActionPreference = 'Stop'
$presentationPython = Join-Path $PSScriptRoot '.wave30-qa\venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $presentationPython -PathType Leaf)) {
    $presentationPython = Join-Path $PSScriptRoot 'backend\.venv\Scripts\python.exe'
}
if (-not (Test-Path -LiteralPath $presentationPython -PathType Leaf)) {
    throw 'Python environment not found. Check the Easy Learn installation.'
}
$presentationArgs = @((Join-Path $PSScriptRoot 'tools\presentation_runtime.py'))
if ($Check) { $presentationArgs += '--check' }
& $presentationPython @presentationArgs
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
