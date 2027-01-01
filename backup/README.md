# Daftarna local encrypted backup (Windows)

This is a cautious first layer for the Daftarna archive. It creates encrypted, versioned local backups using Restic, a free and open-source program. It does not upload anything to a cloud provider and does not delete source files or old snapshots.

## What this protects against

- Accidental edits or deletions after a snapshot exists.
- Someone reading the backup folder without the Restic password.
- Detectable repository damage, when checks are run.
- Moving the repository to another computer later.

It does not protect against loss of the only laptop, theft or fire affecting the same location, forgetting the password, or a backup that is never tested. Keep another independent copy and test restores.

## 1. Prepare a dedicated source folder

Create a folder such as C:\Daftarna-Export. Put only Daftarna exports, photos, videos, and database exports there. Do not point this tool at the whole Windows profile or a drive root.

The backup repository must be a different folder, for example D:\Daftarna-Backup. The source and repository must not be inside one another.

Before copying a large archive, check that the laptop has enough free disk space. Do not delete originals after backup.

## 2. Download Restic

Download the Windows executable from the official project:
- https://restic.net/
- https://github.com/restic/restic/releases

Use the official Windows 64-bit build for a typical modern laptop. Put restic.exe beside daftarna-backup.ps1, or add it to PATH. The script does not download software or run an installer.

## 3. Run the first backup

Open PowerShell in the folder containing the script and run:

~~~powershell
powershell -ExecutionPolicy Bypass -File .\daftarna-backup.ps1 -Action Backup -SourcePath "C:\Daftarna-Export" -RepositoryPath "D:\Daftarna-Backup"
~~~

The first run initializes an encrypted repository. Use a unique password with at least 16 characters. Restic prompts for it; it is not stored in the script. Save the password in a trusted password manager and keep a separate offline recovery copy. If the password is lost, the encrypted backup cannot be recovered.

Later backups use the same command and password. Restic creates snapshots and deduplicates unchanged data. The script deliberately does not run forget or prune, so old snapshots are not automatically removed.

## 4. List snapshots and check integrity

~~~powershell
powershell -ExecutionPolicy Bypass -File .\daftarna-backup.ps1 -Action Snapshots -RepositoryPath "D:\Daftarna-Backup"
powershell -ExecutionPolicy Bypass -File .\daftarna-backup.ps1 -Action Check -RepositoryPath "D:\Daftarna-Backup"
~~~

For a full read of stored data (more time and disk activity):

~~~powershell
powershell -ExecutionPolicy Bypass -File .\daftarna-backup.ps1 -Action Check -DeepCheck -RepositoryPath "D:\Daftarna-Backup"
~~~

Run a full check periodically and after copying the repository to another device.

## 5. Test a restore

~~~powershell
powershell -ExecutionPolicy Bypass -File .\daftarna-backup.ps1 -Action Restore -RepositoryPath "D:\Daftarna-Backup" -RestorePath "C:\Daftarna-Restore-Test"
~~~

Choose a new, empty restore folder. Open several restored photos and videos and verify the database export before treating the backup as proven.

## 6. Move to the old laptop later

1. Finish and close any running backup process.
2. Copy the entire Daftarna-Backup repository folder to the old laptop using an ordinary file copy. Do not move or delete the original yet.
3. Install or download Restic on the old laptop from the official site.
4. Run Action Check with DeepCheck against the copied repository.
5. Restore a test snapshot to a separate empty folder and inspect files.
6. Keep the old and new copies until the restore test passes.

Do not copy a repository while Restic is actively writing to it.

## Important limitations

- This is a local backup tool, not a complete cloud architecture.
- The script has not been run on the user's laptop; verify it on a small test folder before using real data.
- It backs up only the source folder you specify. Supabase database exports and cloud media must first be exported or downloaded into that folder.
- Keep the password separate from the repository and all cloud copies.
- Do not put private media, backup repositories, database dumps, passwords, OAuth tokens, or provider secrets in the public GitHub repository.
- A single laptop is not a safe 8-year archive by itself. The long-term design still needs independently stored copies and routine restore tests.


---

# Daftarna Supabase database export

This helper exports the Daftarna Supabase database and immediately puts the export into an already initialized encrypted Restic repository. It does not upload the export to a cloud provider.

## Sensitive data warning

Supabase's current migration/restore documentation warns that the data dump can include Auth password hashes, MFA factor secrets, and active refresh tokens. Treat the export as highly sensitive.

- Run this only on a trusted personal Windows laptop.
- Use a BitLocker/device-encrypted drive for the temporary work folder.
- Never send the database connection string or database password in ChatGPT, email, GitHub, or a public issue.
- The connection string is entered through a hidden PowerShell prompt. The CLI still receives it as a process argument briefly while running; do not run this on a shared or untrusted device.
- The script removes the temporary plaintext export only after the encrypted Restic backup and repository check succeed. On failure, it leaves the temporary export so you can retry; the error message identifies the folder. Keep that folder on an encrypted drive and remove it after recovery.
- Deleting temporary files is not a certified secure erase, especially on SSDs. Full-disk encryption is important.

## Prerequisites

1. An initialized Restic repository. Create one first with the local backup script using a small test folder.
2. Supabase CLI installed from https://supabase.com/docs/guides/local-development/cli/getting-started.
3. Docker Desktop installed and running. The current Supabase database dump command uses Docker to run the database dump tooling.
4. A dedicated temporary work directory on a BitLocker/device-encrypted volume.
5. The database password and connection string for the Daftarna project, copied from the Supabase Dashboard Connect panel. Use the direct connection or Session Pooler string as appropriate.

## Run

Open PowerShell in the folder containing the script:

~~~powershell
powershell -ExecutionPolicy Bypass -File .\daftarna-supabase-backup.ps1 -RepositoryPath "D:\Daftarna-Backup" -WorkRoot "C:\Daftarna-Work"
~~~

The script prompts for the database connection string and Restic password with hidden input. It exports roles, schema, and data as separate SQL files, writes a SHA-256 manifest, backs the temporary folder into Restic, checks the repository, and then removes the temporary plaintext files after success.

The database dump can include account credentials and session data. Keep the Restic password outside both the repository and any cloud copies.

## What is included and what is not

- The Supabase CLI applies Supabase-specific filtering and exports roles, project schema, and data.
- The data dump may include Supabase Auth records such as password hashes, MFA factors, and refresh-token records.
- Object bytes stored in external media providers are not part of this database dump. Download and back up those files separately.
- Supabase-managed service configuration (for example provider settings, secrets, functions, and some Auth/Storage settings) may need separate backup or reconfiguration. Follow the current official Supabase restore documentation.
- This script does not restore anything. Always test restoration in an isolated project/local environment before relying on it.

Official references:
- https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore
- https://supabase.com/docs/guides/self-hosting/restore-from-platform
