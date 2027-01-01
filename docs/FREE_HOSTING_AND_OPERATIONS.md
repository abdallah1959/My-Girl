# Daftarna — Free Hosting & Operations Plan

Status: Supabase Free project provisioned; initial schema and RLS migration applied. Private media storage is not yet selected or implemented.
Target: two invited accounts, private shared space, and zero recurring spend. A payment card may be used only for a genuinely free service with no paid activation, recurring charge, usage-based overage, or automatic upgrade; any temporary verification hold must be disclosed first.

## Non-negotiable constraints
- No paid subscription, paid domain, paid hosting, automatic upgrade, billing commitment, or usage-based overage. A card is permitted only for a genuinely free plan with no billable path or automatic conversion; never activate a paid subscription or add a billing commitment.
- Never put provider secret/service-role keys, refresh tokens, private signed URLs, or personal exports in browser code or this public repository.
- Do not put private photos, videos, message contents, credentials, or personal exports in this public GitHub repository.
- The current GitHub Pages site remains untouched until the replacement is tested and explicitly approved for cutover.

## Proposed free-tier architecture
- GitHub Pages: static frontend and public application shell only. The repository is public, so source code and non-sensitive assets/configuration are the only appropriate contents.
- Supabase Free: PostgreSQL, Auth, Realtime and small structured records. The project currently reports ACTIVE_HEALTHY. Free Storage has a 50 MB maximum per file, so it cannot directly satisfy the selected 250 MB video limit. Free projects may be paused after seven days of low activity; a few database requests per day may help but do not guarantee that it will remain active.
- Cloudflare R2: rejected for now. The account API returned 403 until activation; activation requires a billing profile/payment method and subscription checkout. Do not activate under the strict zero-cost rule.
- Google Drive: technically supports resumable large uploads and personal accounts have a larger free storage pool, but long-lived private access requires OAuth refresh-token handling. External OAuth apps left in Testing can receive refresh tokens that expire after seven days for non-profile scopes. It is not selected until production OAuth status and private streaming are proven.
- Dropbox Basic: promising alternative for a controlled proof of concept. Basic includes 2 GB total free storage; files over 150 MiB must use upload sessions, and Dropbox temporary streaming links expire after four hours. OAuth supports offline refresh tokens. The 250 MB per-video cap fits its per-file API upload mechanism, but total capacity is only 2 GB and private playback/range requests must be tested before adoption. Do not use public shared links as the site's security boundary.
- Any selected media provider must be accessed through a trusted server-side authorization layer. Keep refresh tokens and provider secrets server-side; issue only short-lived access to a member after checking Supabase Auth and space membership. Never expose provider credentials in the browser.
- Cloudflare Cron may monitor availability and quotas, but must not be represented as a guarantee against Supabase inactivity pausing. Do not generate high-frequency artificial traffic.

## Video policy
- Approved target remains 250 MB maximum per video; balanced quality.
- Do not upload 250 MB videos to Supabase Storage Free.
- Do not deploy a provider integration until upload, interrupted-upload recovery, private playback, byte-range seeking, and third-user denial are tested.
- Validate actual byte size, MIME type, ownership, object key and upload completion server-side.
- Add conservative storage caps and stop uploads before exhausting the provider's free quota.

## Security model
- Exactly two invited users; public sign-up disabled after the two accounts are provisioned.
- Shared-space membership stored in a database table; RLS checks membership, not merely authenticated status.
- All exposed tables have RLS enabled and least-privilege policies.
- Never use editable user metadata for authorization.
- Provider secrets and refresh tokens stay in server-side secret storage; frontend uses only publishable Supabase configuration.
- Capsule message body must not be readable before its release timestamp; enforce this in a trusted server/database path, not client-side hiding alone.
- Because GitHub Pages is public, authentication protects private content but does not make the frontend source or bundled static assets private.

## Backup and recovery
- Export structured database data to a user-downloadable archive.
- Export media inventory and download media files in a resumable way.
- Use a local encrypted Restic repository on the currently available laptop as a temporary first backup, then copy the repository to the old laptop when it is available. Verify the copied repository and perform a test restore before removing or repurposing any copy.
- Keep the Restic password outside the repository and outside this public repository; losing it means losing access to the encrypted backup.
- The PowerShell starter tool is in `backup/daftarna-backup.ps1`, with Windows instructions in `backup/README.md`. It is a local backup layer only; it does not yet export Supabase or fetch cloud media automatically.
- Do not claim an independent cloud backup until a second free destination, account inactivity policy, quotas, private access and restore flow have been verified.
- Include a restore manifest with object keys, checksums, metadata and schema version.
- Test restore to a separate test project/local environment before relying on backups.
- Supabase Free does not include managed automatic backups; schedule owner-visible exports and reminders rather than promising silent cloud backups.

## Quota and cost guardrails
- Track database size, egress, media storage and operation counts.
- Warn at 70% and 85% of conservative application caps.
- Stop new media uploads before the provider free allowance is exhausted.
- No billing-enabled overage path, automatic plan change, or paid API is to be enabled without explicit approval.
- If a provider requires a payment method or paid subscription to activate a required feature, stop and present a genuinely free alternative before proceeding.

## Reliability and monitoring
- Check frontend availability, auth, a minimal database read, media authorization and backup status.
- Monitoring is not an uptime guarantee or SLA.
- Record last successful check and actionable errors in an admin diagnostics view.
- Document recovery steps for a paused Supabase project and provider outage.

## Implementation sequence
1. Preserve the existing website and encrypted story payload; keep the current public site unchanged.
2. Complete a media-provider proof of concept for 250 MB private upload/playback, without billing or a payment card.
3. Finish Auth, two-member invitation, membership/RLS hardening and private media authorization.
4. Build the new responsive experience and shared admin dashboard on the development branch.
5. Implement quota guardrails, encrypted export and restore test.
6. Test with both authorized accounts and a third unauthorized account.
7. Deploy a preview; cut over the existing live URL only after explicit approval.

## Current implementation status
- Supabase project `daftarna` was created in `eu-central-1` and reports `ACTIVE_HEALTHY`.
- Initial schema migration applied successfully; 14 public tables were verified and RLS is enabled on all of them. A database trigger now enforces a hard maximum of two members per space, including concurrent membership inserts.
- One shared space row exists; no user accounts have been invited or attached yet. Authenticated account provisioning/invitations still require a trusted admin path; no public client-side invite or service-role secret has been added.
- 19 foreign-key indexes were added after the initial schema.
- Ownership and admin-only mutation policies were hardened in a follow-up migration: ordinary members can now update/delete only records they created; a space admin may manage all records. Capsule reads remain gated by release time.
- Supabase security advisor currently reports no security lint findings. Runtime isolation still needs a real two-user and third-user test once accounts exist.
- Cloudflare R2 is not activated. Its current activation flow requires a billing profile/payment method and usage-based billing, so it remains excluded unless a genuinely zero-charge activation with no possible overage is proven.
- Supabase Free Storage limit is 50 MB per file; it does not meet the approved 250 MB per-video target.
- Google Drive and Dropbox have been evaluated at the documentation level only. Dropbox connection is being offered for the storage proof of concept, but no provider token, media bucket, or private playback endpoint has been configured.
- The development branch now contains the Arabic login shell, member-gated section navigation, and initial create forms for memories, messages, albums, love notes, promises, wishes and special dates. Questions and capsules remain read-only until their answer and encryption flows are implemented. The existing GitHub Pages site and default branch have not been changed.

## Current blockers / owner decisions
- Confirm whether Dropbox Basic's 2 GB total capacity is acceptable for the media library, pending a private-streaming proof of concept. If not, retain 250 MB only if another truly free, no-card provider passes the same tests.
- Confirm the two account email addresses before invitations; never commit them to this public repository.
- Provider OAuth app credentials and refresh tokens must be entered only into server-side secret storage, never sent in chat or committed to Git.
