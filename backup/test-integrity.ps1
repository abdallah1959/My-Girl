[CmdletBinding()]
param()

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$integrityTool = Join-Path $PSScriptRoot "daftarna-integrity.ps1"
if (-not (Test-Path -LiteralPath $integrityTool -PathType Leaf)) {
    throw "Integrity utility not found: $integrityTool"
}

$engine = Get-Command "pwsh.exe" -ErrorAction SilentlyContinue
if (-not $engine) { $engine = Get-Command "pwsh" -ErrorAction SilentlyContinue }
if (-not $engine) { $engine = Get-Command "powershell.exe" -ErrorAction SilentlyContinue }
if (-not $engine) { $engine = Get-Command "powershell" -ErrorAction SilentlyContinue }
if (-not $engine) {
    throw "A PowerShell executable was not found."
}

$root = Join-Path ([System.IO.Path]::GetTempPath()) ("daftarna-integrity-test-" + [guid]::NewGuid().ToString("N"))
$source = Join-Path $root "source"
$manifest = Join-Path $root "manifests/original.json"
$restoreFolder = Join-Path $root "restored-copy"
New-Item -ItemType Directory -Path $source -Force | Out-Null

try {
    Set-Content -LiteralPath (Join-Path $source "memory.txt") -Value "synthetic memory"
    New-Item -ItemType Directory -Path (Join-Path $source "nested") -Force | Out-Null
    Set-Content -LiteralPath (Join-Path $source "nested/media-marker.txt") -Value "synthetic media marker"

    Write-Host "TEST 1: create a SHA-256 manifest"
    & $engine.Source -NoProfile -File $integrityTool -Action Create -SourcePath $source -ManifestPath $manifest
    if ($LASTEXITCODE -ne 0) { throw "Manifest creation test failed." }

    Write-Host "TEST 2: an unchanged archive must pass"
    & $engine.Source -NoProfile -File $integrityTool -Action Verify -SourcePath $source -ManifestPath $manifest
    if ($LASTEXITCODE -ne 0) { throw "An unchanged archive failed verification." }

    Write-Host "TEST 3: a changed file must fail"
    Set-Content -LiteralPath (Join-Path $source "memory.txt") -Value "modified synthetic memory"
    & $engine.Source -NoProfile -File $integrityTool -Action Verify -SourcePath $source -ManifestPath $manifest
    if ($LASTEXITCODE -eq 0) { throw "The integrity utility failed to detect a modified file." }

    Write-Host "TEST 4: a missing file must fail"
    Remove-Item -LiteralPath (Join-Path $source "nested/media-marker.txt")
    & $engine.Source -NoProfile -File $integrityTool -Action Verify -SourcePath $source -ManifestPath $manifest
    if ($LASTEXITCODE -eq 0) { throw "The integrity utility failed to detect a missing file." }

    Write-Host "TEST 5: restored files must pass"
    Set-Content -LiteralPath (Join-Path $source "memory.txt") -Value "synthetic memory"
    New-Item -ItemType Directory -Path (Join-Path $source "nested") -Force | Out-Null
    Set-Content -LiteralPath (Join-Path $source "nested/media-marker.txt") -Value "synthetic media marker"
    & $engine.Source -NoProfile -File $integrityTool -Action Verify -SourcePath $source -ManifestPath $manifest
    if ($LASTEXITCODE -ne 0) { throw "The restored synthetic archive did not pass verification." }

    Write-Host "PASS: all SHA-256 integrity tests completed."
}
finally {
    if (Test-Path -LiteralPath $root) {
        Remove-Item -LiteralPath $root -Recurse -Force
    }
}
