[CmdletBinding()]
param()

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$node = Get-Command "node.exe" -ErrorAction SilentlyContinue
if (-not $node) { $node = Get-Command "node" -ErrorAction SilentlyContinue }
if (-not $node) {
    throw "Node.js was not found. Install a current Node.js LTS release before checking frontend syntax."
}

$frontendPath = Join-Path $PSScriptRoot "..\daftarna\app.js"
if (-not (Test-Path -LiteralPath $frontendPath -PathType Leaf)) {
    throw "Daftarna frontend JavaScript file was not found: $frontendPath"
}

Write-Host "Checking ES module syntax for daftarna/app.js..."
Get-Content -LiteralPath $frontendPath -Raw | & $node.Source --input-type=module --check
if ($LASTEXITCODE -ne 0) {
    throw "Frontend JavaScript syntax check failed."
}

Write-Host "PASS: Daftarna frontend JavaScript syntax is valid."
