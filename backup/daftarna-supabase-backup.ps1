[CmdletBinding()]
param(
    [string]$RepositoryPath,
    [string]$WorkRoot,
    [string]$ProjectRef = "kzurbfugwepmydgtomhl"
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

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

function Invoke-CheckedCommand {
    param(
        [Parameter(Mandatory = $true)][string]$Executable,
        [Parameter(Mandatory = $true)][string[]]$Arguments,
        [Parameter(Mandatory = $true)][string]$Label
    )
    & $Executable @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "$Label failed with exit code $LASTEXITCODE."
    }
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

if ([string]::IsNullOrWhiteSpace($RepositoryPath)) {
    $RepositoryPath = Read-Host "Enter the EXISTING Restic repository folder"
}
if ([string]::IsNullOrWhiteSpace($RepositoryPath) -or -not (Test-Path -LiteralPath $RepositoryPath -PathType Container)) {
    throw "RepositoryPath must point to an existing Restic repository folder."
}
$RepositoryPath = (Resolve-Path -LiteralPath $RepositoryPath).Path
if (-not (Test-Path -LiteralPath (Join-Path $RepositoryPath "config") -PathType Leaf)) {
    throw "This is not an initialized Restic repository. Initialize it first with daftarna-backup.ps1."
}

if ([string]::IsNullOrWhiteSpace($WorkRoot)) {
    $WorkRoot = Read-Host "Enter a temporary work folder on a BitLocker/device-encrypted drive (example: C:\Daftarna-Work)"
}
if ([string]::IsNullOrWhiteSpace($WorkRoot)) {
    throw "WorkRoot is required."
}
$WorkRoot = [System.IO.Path]::GetFullPath($WorkRoot)
if (-not (Test-Path -LiteralPath $WorkRoot)) {
    New-Item -ItemType Directory -Path $WorkRoot -Force | Out-Null
}
elseif (-not (Test-Path -LiteralPath $WorkRoot -PathType Container)) {
    throw "WorkRoot exists but is not a folder."
}
if (Test-PathsOverlap -A $RepositoryPath -B $WorkRoot) {
    throw "WorkRoot and RepositoryPath must be separate folders."
}

$cli = Get-Command "supabase.exe" -ErrorAction SilentlyContinue
if (-not $cli) { $cli = Get-Command "supabase" -ErrorAction SilentlyContinue }
if (-not $cli) {
    throw "Supabase CLI was not found. Install it from https://supabase.com/docs/guides/local-development/cli/getting-started."
}
$docker = Get-Command "docker.exe" -ErrorAction SilentlyContinue
if (-not $docker) { $docker = Get-Command "docker" -ErrorAction SilentlyContinue }
if (-not $docker) {
    throw "Docker was not found. Current Supabase db dump uses Docker to run pg_dump. Start Docker Desktop first."
}

$restic = Get-Command "restic.exe" -ErrorAction SilentlyContinue
if (-not $restic) { $restic = Get-Command "restic" -ErrorAction SilentlyContinue }
if (-not $restic) {
    $localRestic = Join-Path $PSScriptRoot "restic.exe"
    if (Test-Path -LiteralPath $localRestic -PathType Leaf) {
        $resticPath = $localRestic
    }
    else {
        throw "Restic was not found. Put restic.exe beside this script or add it to PATH."
    }
}
else {
    $resticPath = $restic.Source
}
$cliPath = $cli.Source
$dockerPath = $docker.Source

Write-Host "Checking Docker..."
& $dockerPath info *> $null
if ($LASTEXITCODE -ne 0) {
    throw "Docker is installed but not running. Start Docker Desktop and retry."
}

$connectionSecure = $null
$resticSecure = $null
$connectionString = $null
$resticPassword = $null
$exportPath = $null
$backupSucceeded = $false

try {
    $connectionSecure = Read-Host "Paste the Supabase database connection string here (input hidden)" -AsSecureString
    $connectionString = Convert-SecureStringToPlainText -SecureValue $connectionSecure
    $dbUri = $null
    if (-not [System.Uri]::TryCreate($connectionString, [System.UriKind]::Absolute, [ref]$dbUri)) {
        throw "The connection string is not a valid URI."
    }
    if ($dbUri.Scheme -notin @("postgres", "postgresql") -or
        ($dbUri.Host -notlike "*.supabase.co" -and $dbUri.Host -notlike "*.pooler.supabase.com")) {
        throw "The URI must be a Supabase Postgres connection string copied from the project's Connect panel."
    }
    if ($ProjectRef -notmatch "^[a-z0-9]{20}$") {
        throw "ProjectRef must be the expected 20-character Supabase project reference."
    }

    $resticSecure = Read-Host "Enter the Restic repository password (input hidden)" -AsSecureString
    $resticPassword = Convert-SecureStringToPlainText -SecureValue $resticSecure
    $env:RESTIC_REPOSITORY = $RepositoryPath
    $env:RESTIC_PASSWORD = $resticPassword
    $resticPassword = $null

    $stamp = Get-Date -Format "yyyyMMdd-HHmmss"
    $exportPath = Join-Path $WorkRoot ("daftarna-db-export-" + $stamp)
    New-Item -ItemType Directory -Path $exportPath -Force | Out-Null

    Write-Host "Verifying the encrypted backup repository..."
    Invoke-CheckedCommand -Executable $resticPath -Arguments @("snapshots") -Label "Restic repository check"

    $rolesFile = Join-Path $exportPath "roles.sql"
    $schemaFile = Join-Path $exportPath "schema.sql"
    $dataFile = Join-Path $exportPath "data.sql"

    Write-Host "Exporting database roles..."
    $rolesArgs = @("db", "dump", ("--remote=" + $connectionString), "-f", $rolesFile, "--role-only")
    Invoke-CheckedCommand -Executable $cliPath -Arguments $rolesArgs -Label "Supabase roles export"

    Write-Host "Exporting database schema, policies and functions..."
    $schemaArgs = @("db", "dump", ("--remote=" + $connectionString), "-f", $schemaFile)
    Invoke-CheckedCommand -Executable $cliPath -Arguments $schemaArgs -Label "Supabase schema export"

    Write-Host "Exporting database data (this can include highly sensitive Auth records)..."
    $dataArgs = @(
        "db", "dump", ("--remote=" + $connectionString),
        "-f", $dataFile,
        "--use-copy",
        "--data-only",
        "-x", "storage.buckets_vectors",
        "-x", "storage.vector_indexes",
        "-x", "storage.buckets_analytics"
    )
    Invoke-CheckedCommand -Executable $cliPath -Arguments $dataArgs -Label "Supabase data export"

    $hashes = @{}
    foreach ($name in @("roles.sql", "schema.sql", "data.sql")) {
        $path = Join-Path $exportPath $name
        if (-not (Test-Path -LiteralPath $path -PathType Leaf)) {
            throw "Expected export file was not created: $name"
        }
        $hashes[$name] = (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash
    }

    $cliVersion = (& $cliPath --version 2>&1 | Out-String).Trim()
    $manifest = [ordered]@{
        archive = "Daftarna database export"
        project_ref = $ProjectRef
        exported_at_utc = (Get-Date).ToUniversalTime().ToString("o")
        supabase_cli_version = $cliVersion
        database_engine = "PostgreSQL"
        files_sha256 = $hashes
        sensitive_contents = @(
            "Database schema, tables, functions, policies and triggers",
            "Database rows",
            "Potential Supabase Auth password hashes, MFA factors and session/refresh-token records"
        )
        restore_note = "Use current Supabase backup/restore documentation and restore to an isolated project first. Provider-managed auth/storage internals and object files can require separate configuration or transfer."
    }
    $manifest | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $exportPath "manifest.json") -Encoding UTF8

    Write-Host "Encrypting the database export into the existing Restic repository..."
    Invoke-CheckedCommand -Executable $resticPath -Arguments @("backup", $exportPath, "--tag", "daftarna-database", "--host", $env:COMPUTERNAME) -Label "Restic database backup"

    Write-Host "Checking repository structure..."
    Invoke-CheckedCommand -Executable $resticPath -Arguments @("check") -Label "Restic repository integrity check"

    Write-Host "Latest snapshots:"
    Invoke-CheckedCommand -Executable $resticPath -Arguments @("snapshots") -Label "Restic snapshot listing"
    $backupSucceeded = $true
    Write-Host "Database export has been stored in the encrypted Restic repository."
}
catch {
    Write-Error $_
    if ($exportPath -and (Test-Path -LiteralPath $exportPath)) {
        Write-Warning "A plaintext temporary export may remain at: $exportPath. Keep it on an encrypted drive and remove it after resolving the backup failure."
    }
    throw
}
finally {
    $connectionString = $null
    $resticPassword = $null
    if ($connectionSecure) { $connectionSecure.Dispose() }
    if ($resticSecure) { $resticSecure.Dispose() }
    Remove-Item Env:\RESTIC_PASSWORD -ErrorAction SilentlyContinue
    Remove-Item Env:\RESTIC_REPOSITORY -ErrorAction SilentlyContinue

    if ($backupSucceeded -and $exportPath -and (Test-Path -LiteralPath $exportPath)) {
        Remove-Item -LiteralPath $exportPath -Recurse -Force
        Write-Host "Temporary plaintext SQL export was removed. This is not a certified secure-erase operation."
    }
}
