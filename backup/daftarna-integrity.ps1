[CmdletBinding()]
param(
    [ValidateSet("Create", "Verify")]
    [string]$Action = "Create",

    [Parameter(Mandatory = $true)]
    [string]$SourcePath,

    [Parameter(Mandatory = $true)]
    [string]$ManifestPath
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

function Get-NormalizedPath {
    param([Parameter(Mandatory = $true)][string]$Path)
    return [System.IO.Path]::GetFullPath($Path).TrimEnd(
        [System.IO.Path]::DirectorySeparatorChar,
        [System.IO.Path]::AltDirectorySeparatorChar
    )
}

function Test-PathInside {
    param([string]$Parent, [string]$Child)
    $parentPath = Get-NormalizedPath $Parent
    $childPath = [System.IO.Path]::GetFullPath($Child)
    $prefix = $parentPath + [System.IO.Path]::DirectorySeparatorChar
    return $childPath.Equals($parentPath, [System.StringComparison]::OrdinalIgnoreCase) -or
        $childPath.StartsWith($prefix, [System.StringComparison]::OrdinalIgnoreCase)
}

function Get-RelativeArchivePath {
    param([string]$Root, [string]$FullName)
    $rootWithSeparator = $Root + [System.IO.Path]::DirectorySeparatorChar
    if (-not $FullName.StartsWith($rootWithSeparator, [System.StringComparison]::OrdinalIgnoreCase)) {
        throw "A file was enumerated outside the selected archive root."
    }
    return $FullName.Substring($rootWithSeparator.Length).Replace("\", "/")
}

$source = Get-NormalizedPath $SourcePath
if (-not (Test-Path -LiteralPath $source -PathType Container)) {
    throw "SourcePath must be an existing folder."
}

$manifestFullPath = [System.IO.Path]::GetFullPath($ManifestPath)
if (Test-PathInside -Parent $source -Child $manifestFullPath) {
    throw "ManifestPath must be outside the source folder, otherwise the manifest would list itself."
}

$manifestParent = Split-Path -Parent $manifestFullPath
if (-not (Test-Path -LiteralPath $manifestParent -PathType Container)) {
    New-Item -ItemType Directory -Path $manifestParent -Force | Out-Null
}

if ($Action -eq "Create") {
    Write-Host "Scanning files and calculating SHA-256. Large archives can take time."

    $files = New-Object System.Collections.Generic.List[object]
    [long]$totalBytes = 0
    $allFiles = @(Get-ChildItem -LiteralPath $source -File -Recurse -Force)

    $index = 0
    foreach ($file in $allFiles) {
        $index++
        if (($file.Attributes -band [System.IO.FileAttributes]::ReparsePoint) -ne 0) {
            Write-Warning "Skipping reparse-point file: $($file.FullName)"
            continue
        }

        $relative = Get-RelativeArchivePath -Root $source -FullName $file.FullName
        $hash = (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash

        $files.Add([ordered]@{
            path = $relative
            size_bytes = [long]$file.Length
            sha256 = $hash
        })

        $totalBytes += [long]$file.Length
        if (($index % 25) -eq 0 -or $index -eq $allFiles.Count) {
            Write-Progress -Activity "Hashing Daftarna archive" -Status "$index / $($allFiles.Count) files" -PercentComplete ([math]::Floor(($index / [math]::Max(1, $allFiles.Count)) * 100))
        }
    }
    Write-Progress -Activity "Hashing Daftarna archive" -Completed

    $manifest = [ordered]@{
        format = "daftarna-sha256-manifest"
        schema_version = 1
        created_at_utc = (Get-Date).ToUniversalTime().ToString("o")
        root_label = (Split-Path -Leaf $source)
        file_count = $files.Count
        total_bytes = $totalBytes
        algorithm = "SHA-256"
        files = $files.ToArray()
    }

    $json = $manifest | ConvertTo-Json -Depth 8
    $temporaryPath = $manifestFullPath + ".tmp"
    Set-Content -LiteralPath $temporaryPath -Value $json -Encoding UTF8
    Move-Item -LiteralPath $temporaryPath -Destination $manifestFullPath -Force

    Write-Host "Manifest created: $manifestFullPath"
    Write-Host "Files: $($files.Count)"
    Write-Host "Bytes: $totalBytes"
    Write-Host "Keep a copy of this manifest with the backup records, but outside the source folder."
    exit 0
}

if (-not (Test-Path -LiteralPath $manifestFullPath -PathType Leaf)) {
    throw "ManifestPath does not exist. Run Action Create on the original archive first."
}

$manifest = Get-Content -LiteralPath $manifestFullPath -Raw | ConvertFrom-Json
if ($manifest.format -ne "daftarna-sha256-manifest" -or $manifest.schema_version -ne 1) {
    throw "Unsupported or invalid Daftarna manifest format."
}

$expected = @{}
foreach ($entry in $manifest.files) {
    $relative = [string]$entry.path
    if ([string]::IsNullOrWhiteSpace($relative) -or
        [System.IO.Path]::IsPathRooted($relative) -or
        $relative.Split("/") -contains "..") {
        throw "Manifest contains an unsafe relative path."
    }
    if ($expected.ContainsKey($relative)) {
        throw "Manifest contains a duplicate path: $relative"
    }
    $expected[$relative] = $entry
}

$missing = New-Object System.Collections.Generic.List[string]
$mismatched = New-Object System.Collections.Generic.List[string]
$checked = 0

foreach ($relative in $expected.Keys) {
    $candidate = Join-Path $source ($relative.Replace("/", [System.IO.Path]::DirectorySeparatorChar))
    if (-not (Test-Path -LiteralPath $candidate -PathType Leaf)) {
        $missing.Add($relative)
        continue
    }

    $item = Get-Item -LiteralPath $candidate -Force
    $actualHash = (Get-FileHash -LiteralPath $candidate -Algorithm SHA256).Hash
    if ([long]$item.Length -ne [long]$expected[$relative].size_bytes -or
        $actualHash -ne [string]$expected[$relative].sha256) {
        $mismatched.Add($relative)
    }

    $checked++
    if (($checked % 25) -eq 0 -or $checked -eq $expected.Count) {
        Write-Progress -Activity "Verifying Daftarna archive" -Status "$checked / $($expected.Count) files" -PercentComplete ([math]::Floor(($checked / [math]::Max(1, $expected.Count)) * 100))
    }
}
Write-Progress -Activity "Verifying Daftarna archive" -Completed

$extra = New-Object System.Collections.Generic.List[string]
$currentFiles = @(Get-ChildItem -LiteralPath $source -File -Recurse -Force)
foreach ($file in $currentFiles) {
    if (($file.Attributes -band [System.IO.FileAttributes]::ReparsePoint) -ne 0) { continue }
    $relative = Get-RelativeArchivePath -Root $source -FullName $file.FullName
    if (-not $expected.ContainsKey($relative)) {
        $extra.Add($relative)
    }
}

Write-Host "Verification finished."
Write-Host "Expected files: $($expected.Count)"
Write-Host "Checked files: $checked"
Write-Host "Missing files: $($missing.Count)"
Write-Host "Changed or corrupted files: $($mismatched.Count)"
Write-Host "Additional files: $($extra.Count)"

if ($missing.Count -gt 0) {
    Write-Host "MISSING:"
    $missing | ForEach-Object { Write-Host "  $_" }
}
if ($mismatched.Count -gt 0) {
    Write-Host "MISMATCHED:"
    $mismatched | ForEach-Object { Write-Host "  $_" }
}
if ($extra.Count -gt 0) {
    Write-Host "EXTRA:"
    $extra | ForEach-Object { Write-Host "  $_" }
}

if ($missing.Count -gt 0 -or $mismatched.Count -gt 0) {
    throw "Archive verification FAILED. Do not delete or overwrite the original copy."
}

if ($extra.Count -gt 0) {
    Write-Warning "All files in the original manifest match, but this folder also contains additional files. Review them before calling this an exact copy."
}
else {
    Write-Host "PASS: all files match the original manifest."
}
