[CmdletBinding()]
param(
    [string]$RepositoryPath,
    [string]$WorkRoot
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

function Get-ExistingPath {
    param([string]$Path)
    $candidate = [System.IO.Path]::GetFullPath($Path)
    while (-not (Test-Path -LiteralPath $candidate)) {
        $parent = Split-Path -Parent $candidate
        if ([string]::IsNullOrWhiteSpace($parent) -or $parent -eq $candidate) {
            throw "Could not find an existing parent for: $Path"
        }
        $candidate = $parent
    }
    return (Resolve-Path -LiteralPath $candidate).Path
}

function Get-DriveInfo {
    param([string]$Path)
    $existing = Get-ExistingPath -Path $Path
    $root = [System.IO.Path]::GetPathRoot($existing)
    $driveId = $root.TrimEnd("\")
    $volume = Get-CimInstance Win32_LogicalDisk -Filter "DeviceID='$driveId'" -ErrorAction SilentlyContinue
    if (-not $volume) {
        return [pscustomobject]@{
            PathRole = $Path
            Drive = $driveId
            FreeGB = "Unknown"
            TotalGB = "Unknown"
            DriveType = "Unknown"
            Encryption = "Unknown"
            Protection = "Unknown"
            EncryptionDetails = "Could not query this volume"
        }
    }

    $encryption = "Unknown"
    $protection = "Unknown"
    $details = "BitLocker status could not be queried"

    $bitlockerCommand = Get-Command "Get-BitLockerVolume" -ErrorAction SilentlyContinue
    if ($bitlockerCommand) {
        try {
            $bitlocker = Get-BitLockerVolume -MountPoint $driveId -ErrorAction Stop
            $encryption = [string]$bitlocker.VolumeStatus
            $protection = [string]$bitlocker.ProtectionStatus
            $details = "Get-BitLockerVolume"
        }
        catch {
            $details = "Get-BitLockerVolume query failed: $($_.Exception.Message)"
        }
    }
    else {
        $manageBde = Get-Command "manage-bde.exe" -ErrorAction SilentlyContinue
        if ($manageBde) {
            try {
                $raw = (& $manageBde.Source -status $driveId 2>&1 | Out-String)
                if ($LASTEXITCODE -eq 0) {
                    $details = (($raw -split '\r?\n' | Where-Object { $_ -match "Conversion Status|Percentage Encrypted|Protection Status|تحويل|تشفير|حماية" }) -join " | ")
                    $encryption = "See details (localized output)"
                    $protection = "See details (localized output)"
                }
            }
            catch {
                $details = "manage-bde query failed"
            }
        }
    }

    return [pscustomobject]@{
        PathRole = $Path
        Drive = $driveId
        FreeGB = [math]::Round(($volume.FreeSpace / 1GB), 2)
        TotalGB = [math]::Round(($volume.Size / 1GB), 2)
        DriveType = [string]$volume.DriveType
        Encryption = $encryption
        Protection = $protection
        EncryptionDetails = $details
    }
}

Write-Host "DAFTARNA - LOCAL BACKUP PREFLIGHT"
Write-Host "Read-only check: this script does not change Windows settings or create backup files."
Write-Host "PowerShell: $($PSVersionTable.PSVersion)"
Write-Host "Windows: $([System.Environment]::OSVersion.VersionString)"

$commands = @(
    @{ Name = "restic"; Label = "Restic" },
    @{ Name = "supabase"; Label = "Supabase CLI" },
    @{ Name = "docker"; Label = "Docker Desktop CLI" }
)
$toolResults = foreach ($entry in $commands) {
    $found = Get-Command ($entry.Name + ".exe") -ErrorAction SilentlyContinue
    if (-not $found) { $found = Get-Command $entry.Name -ErrorAction SilentlyContinue }
    [pscustomobject]@{
        Tool = $entry.Label
        Available = [bool]$found
        Path = if ($found) { $found.Source } else { "Not installed or not on PATH" }
    }
}

Write-Host ""
Write-Host "TOOLS"
$toolResults | Format-Table -AutoSize

$pathResults = @()
if (-not [string]::IsNullOrWhiteSpace($RepositoryPath)) {
    $pathResults += Get-DriveInfo -Path $RepositoryPath
}
if (-not [string]::IsNullOrWhiteSpace($WorkRoot)) {
    $pathResults += Get-DriveInfo -Path $WorkRoot
}

if ($pathResults.Count -gt 0) {
    Write-Host ""
    Write-Host "TARGET VOLUMES"
    $pathResults | Format-Table -AutoSize
}

$restic = Get-Command "restic.exe" -ErrorAction SilentlyContinue
if (-not $restic) { $restic = Get-Command "restic" -ErrorAction SilentlyContinue }
if ($restic) {
    Write-Host ""
    Write-Host "RESTIC VERSION"
    & $restic.Source version
}

Write-Host ""
Write-Host "SAFETY NOTES"
Write-Host "- For a real database export, use a trusted Windows account and an encrypted work volume."
Write-Host "- If Encryption or Protection is Unknown, do not put plaintext database exports on that drive until encryption is verified in Windows Settings."
Write-Host "- Keep the Restic password outside the backup repository and outside GitHub."
Write-Host "- A successful preflight does not prove that a backup can be restored; perform a restore test."
