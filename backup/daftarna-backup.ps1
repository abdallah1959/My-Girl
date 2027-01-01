[CmdletBinding()]
param(
    [ValidateSet("Backup", "Snapshots", "Check", "Restore")]
    [string]$Action = "Backup",
    [string]$SourcePath,
    [string]$RepositoryPath,
    [string]$RestorePath,
    [string]$SnapshotId,
    [switch]$DeepCheck
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

function Get-FullPath {
    param([Parameter(Mandatory = $true)][string]$Path)
    return [System.IO.Path]::GetFullPath((Resolve-Path -LiteralPath $Path -ErrorAction Stop).Path)
}

function Test-PathsOverlap {
    param([string]$A, [string]$B)
    $aFull = [System.IO.Path]::GetFullPath($A).TrimEnd([System.IO.Path]::DirectorySeparatorChar, [System.IO.Path]::AltDirectorySeparatorChar)
    $bFull = [System.IO.Path]::GetFullPath($B).TrimEnd([System.IO.Path]::DirectorySeparatorChar, [System.IO.Path]::AltDirectorySeparatorChar)
    $aPrefix = $aFull + [System.IO.Path]::DirectorySeparatorChar
    $bPrefix = $bFull + [System.IO.Path]::DirectorySeparatorChar
    return (
        $aFull.Equals($bFull, [System.StringComparison]::OrdinalIgnoreCase) -or
        $aPrefix.StartsWith($bPrefix, [System.StringComparison]::OrdinalIgnoreCase) -or
        $bPrefix.StartsWith($aPrefix, [System.StringComparison]::OrdinalIgnoreCase)
    )
}

function Convert-SecureStringToPlainText {
    param([Parameter(Mandatory = $true)][Security.SecureString]$SecureValue)
    $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($SecureValue)
    try {
        return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
    }
    finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
    }
}

function Invoke-Restic {
    param([Parameter(Mandatory = $true)][string[]]$Arguments)
    & $script:ResticPath @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "Restic failed with exit code $LASTEXITCODE. No source files were deleted."
    }
}

# Find Restic without downloading or installing anything automatically.
$resticCommand = Get-Command "restic.exe" -ErrorAction SilentlyContinue
if (-not $resticCommand) {
    $localRestic = Join-Path $PSScriptRoot "restic.exe"
    if (Test-Path -LiteralPath $localRestic -PathType Leaf) {
        $script:ResticPath = $localRestic
    }
    else {
        throw "Restic was not found. Download the Windows executable only from https://restic.net/ or https://github.com/restic/restic/releases, then put restic.exe beside this script or add it to PATH."
    }
}
else {
    $script:ResticPath = $resticCommand.Source
}

if ([string]::IsNullOrWhiteSpace($RepositoryPath)) {
    $RepositoryPath = Read-Host "Enter the local backup repository folder (example: D:\Daftarna-Backup)"
}
if ([string]::IsNullOrWhiteSpace($RepositoryPath)) {
    throw "RepositoryPath is required."
}

$RepositoryPath = [System.IO.Path]::GetFullPath($RepositoryPath)
if ($RepositoryPath -match '^[A-Za-z]:\\?$' -or $RepositoryPath -eq [System.IO.Path]::DirectorySeparatorChar) {
    throw "Choose a dedicated folder for the repository, not a drive root."
}

if (-not (Test-Path -LiteralPath $RepositoryPath)) {
    if ($Action -ne "Backup") {
        throw "The repository folder does not exist. Run Action Backup first to initialize it."
    }
    New-Item -ItemType Directory -Path $RepositoryPath -Force | Out-Null
}
elseif (-not (Test-Path -LiteralPath $RepositoryPath -PathType Container)) {
    throw "RepositoryPath exists but is not a folder."
}

$repoConfig = Join-Path $RepositoryPath "config"
$isNewRepository = -not (Test-Path -LiteralPath $repoConfig -PathType Leaf)
if ($isNewRepository -and $Action -ne "Backup") {
    throw "This folder is not an initialized Restic repository. Run Action Backup with a dedicated empty folder first."
}
if ($isNewRepository) {
    $existingItems = @(Get-ChildItem -LiteralPath $RepositoryPath -Force)
    if ($existingItems.Count -gt 0) {
        throw "The repository folder is not empty and has no Restic config. Choose an empty folder; the script will not overwrite existing data."
    }
}

if ($Action -eq "Backup") {
    if ([string]::IsNullOrWhiteSpace($SourcePath)) {
        $SourcePath = Read-Host "Enter the folder to back up (use a folder containing only Daftarna exports/media)"
    }
    if (-not (Test-Path -LiteralPath $SourcePath -PathType Container)) {
        throw "SourcePath must be an existing folder."
    }
    $SourcePath = Get-FullPath -Path $SourcePath
    if (Test-PathsOverlap -A $SourcePath -B $RepositoryPath) {
        throw "The source and backup repository folders must be separate and must not contain one another."
    }
}

# The password is prompted for and passed to Restic only through this process environment.
$securePassword = $null
$secureConfirm = $null
$confirmPassword = $null
$plainPassword = $null
$securePassword = Read-Host "Enter the Restic repository password (at least 16 characters for a new repository)" -AsSecureString
$plainPassword = Convert-SecureStringToPlainText -SecureValue $securePassword

if ($isNewRepository) {
    if ($plainPassword.Length -lt 16) {
        $plainPassword = $null
        throw "For a new repository, use a password with at least 16 characters."
    }
    $secureConfirm = Read-Host "Re-enter the new repository password" -AsSecureString
    $confirmPassword = Convert-SecureStringToPlainText -SecureValue $secureConfirm
    if (-not [string]::Equals($plainPassword, $confirmPassword, [System.StringComparison]::Ordinal)) {
        $plainPassword = $null
        $confirmPassword = $null
        throw "Passwords did not match. No repository was initialized."
    }
    $confirmPassword = $null
}

$env:RESTIC_REPOSITORY = $RepositoryPath
$env:RESTIC_PASSWORD = $plainPassword
$plainPassword = $null

try {
    if ($isNewRepository) {
        Write-Host "Initializing a new encrypted Restic repository..."
        Invoke-Restic -Arguments @("init")
    }
    else {
        Invoke-Restic -Arguments @("snapshots")
    }

    switch ($Action) {
        "Backup" {
            Write-Host "Creating an encrypted, versioned backup..."
            Invoke-Restic -Arguments @("backup", $SourcePath, "--tag", "daftarna")
            Write-Host "Checking repository structure..."
            Invoke-Restic -Arguments @("check")
            Write-Host "Backup completed. Existing snapshots were not deleted."
            Invoke-Restic -Arguments @("snapshots")
        }
        "Snapshots" {
            Invoke-Restic -Arguments @("snapshots")
        }
        "Check" {
            if ($DeepCheck) {
                Write-Warning "A full read-data check can take a long time on a large archive."
                Invoke-Restic -Arguments @("check", "--read-data")
            }
            else {
                Invoke-Restic -Arguments @("check")
            }
        }
        "Restore" {
            if ([string]::IsNullOrWhiteSpace($SnapshotId)) {
                Invoke-Restic -Arguments @("snapshots")
                $SnapshotId = Read-Host "Enter the snapshot ID to restore (or latest)"
            }
            if ([string]::IsNullOrWhiteSpace($RestorePath)) {
                $RestorePath = Read-Host "Enter a NEW empty folder for the restored files"
            }
            $RestorePath = [System.IO.Path]::GetFullPath($RestorePath)
            if (Test-PathsOverlap -A $RepositoryPath -B $RestorePath) {
                throw "RestorePath and RepositoryPath must be separate folders."
            }
            if (Test-Path -LiteralPath $RestorePath) {
                $restoreItems = @(Get-ChildItem -LiteralPath $RestorePath -Force)
                if ($restoreItems.Count -gt 0) {
                    throw "RestorePath is not empty. Choose a new empty folder; existing files will not be overwritten."
                }
            }
            else {
                New-Item -ItemType Directory -Path $RestorePath -Force | Out-Null
            }
            Invoke-Restic -Arguments @("restore", $SnapshotId, "--target", $RestorePath)
            Write-Host "Restore finished. Open and inspect the restored files before relying on them."
        }
    }
}
finally {
    Remove-Item Env:\RESTIC_PASSWORD -ErrorAction SilentlyContinue
    Remove-Item Env:\RESTIC_REPOSITORY -ErrorAction SilentlyContinue
    if ($securePassword) { $securePassword.Dispose() }
    if ($secureConfirm) { $secureConfirm.Dispose() }
    $securePassword = $null
    $secureConfirm = $null
    $confirmPassword = $null
    $plainPassword = $null
}
