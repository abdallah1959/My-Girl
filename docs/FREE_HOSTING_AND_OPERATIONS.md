# Daftarna — Free Hosting & Operations Plan

Status: Supabase Free project provisioned; initial schema and RLS migration applied. Media storage remains blocked pending a zero-cost activation path.
Target: two invited accounts, private shared space, zero recurring spend.

## Non-negotiable constraints
- No paid subscription, paid domain, paid hosting, automatic upgrade, or usage-based service unless Abdallah explicitly approves a changed budget.
- Never put provider secret/service-role keys in browser code or the public repository.
- Do not put private photos, videos, message contents, credentials, signed URLs, or personal exports in this public GitHub repository.
- The current GitHub Pages site remains untouched until the replacement is tested and explicitly approved for cutover.

## Proposed free-tier architecture
- GitHub Pages: static frontend and public application shell. The repository is public, so only source code and non-sensitive assets/configuration belong here.
- Supabase Free: PostgreSQL, Auth, Realtime and small structured records. Current published limits include 500 MB database, 1 GB file storage, 5 GB egress and automatic pausing after one week of low activity. Supabase Free Storage has a 50 MB maximum per file, so it cannot directly satisfy the selected 250 MB video limit.
- Cloudflare R2 Standard: not currently eligible under the strict no-payment-method rule. The account API returned 403 until R2 activation. Official setup requires an R2 subscription checkout and a billing profile/payment method. Do not activate it under the zero-cost constraint.
- Google Drive is the leading alternative to investigate for private media: personal accounts get up to 15 GB shared across Drive, Gmail and Photos, and Drive API supports resumable uploads for large files. It needs a carefully designed OAuth flow, shared-folder permissions and private streaming tests; the storage belongs to the Google account owner and shares that account's quota. Do not implement until OAuth persistence and privacy are validated.
- Cloudflare Worker: authorization and short-lived upload/download URL broker. Browser uploads directly to R2; do not proxy 250 MB files through a Worker because the Free plan request-body limit is 100 MB.
- Cloudflare Cron: operational health checks, quota checks and backup reminders. Do not represent Cron pings as a guaranteed way to defeat Supabase inactivity pausing. Supabase says a few user database requests daily may help but is not a guarantee; the Free project can still be paused. Treat resumption as a documented recovery procedure.

## Video policy
- Maximum file size: 250 MB per video.
- Default quality: balanced.
- Upload direct to private R2 using short-lived, narrowly scoped authorization; multipart upload for larger files.
- Validate actual byte size, content type, ownership, object key and upload completion server-side.
- Prefer browser-side compression only when supported and when the user opts in; retain a clear fallback to original upload. Do not promise universal transcoding before testing browser/device support.
- Serve video through short-lived authorized access; never expose a public bucket URL.
- Add per-space storage caps and a conservative upload stop threshold below the provider free allowance.

## Security model
- Exactly two invited users; public sign-up disabled after the two accounts are provisioned.
- Shared-space membership stored in a database table; RLS checks membership, not merely authenticated status.
- All exposed tables have RLS enabled and least-privilege policies.
- Never use editable user metadata for authorization.
- Worker secrets stay in Cloudflare secrets; frontend uses only publishable Supabase configuration.
- Capsule message body must not be readable before its release timestamp; enforce this in a trusted server/database path, not client-side hiding alone.
- Because GitHub Pages is public, authentication protects private content but does not make the frontend source or bundled static assets private.

## Backup and recovery
- Export structured database data to a user-downloadable archive.
- Export R2 object inventory and download media files in a resumable way.
- Keep backups encrypted on the owners' devices; do not claim an independent cloud backup unless a second free destination and its limits are verified.
- Include a restore manifest with object keys, checksums, metadata and schema version.
- Test restore to a separate test project/local environment before relying on backups.
- Supabase Free does not include managed automatic backups; schedule owner-visible exports and reminders rather than promising silent cloud backups.

## Quota and cost guardrails
- Track database size, egress, R2 storage and operation counts.
- Warn at 70% and 85% of conservative application caps.
- Stop new media uploads before the provider free allowance is exhausted.
- No billing-enabled overage path, automatic plan change, or paid API is to be enabled without explicit approval.
- If a provider requires a payment method or paid subscription to activate a required feature, stop and present a genuinely free alternative before proceeding.

## Reliability and monitoring
- Check frontend availability, auth, a minimal database read, R2 authorization and backup status.
- Cron checks are monitoring, not a guarantee of uptime or an SLA.
- Record last successful check and actionable errors in an admin diagnostics view.
- Document recovery steps for a paused Supabase project and provider outage.
- Avoid high-frequency synthetic traffic intended solely to bypass provider policies.

## Implementation sequence
1. Audit and preserve the existing website and encrypted story payload.
2. Provision a Supabase Free project only after the owner selects the organization and confirms the quoted cost is $0.
3. Provision R2 only after verifying the account can use it without a paid subscription or unexpected billing commitment.
4. Create schema, membership/RLS policies, Auth and storage authorization.
5. Build direct private media upload/download and 250 MB validation.
6. Build dashboard, quota guardrails, backup export and restore test.
7. Test with two accounts and a third unauthorized account.
8. Deploy to a preview branch/site; cut over the existing live URL only after explicit approval.

## Current implementation status
- Supabase project `daftarna` was created in `eu-central-1` and reports `ACTIVE_HEALTHY`.
- Initial schema migration applied successfully; 14 public tables were verified and RLS is enabled on all of them.
- One shared space row has been created; no user accounts have been invited or attached yet.
- Cloudflare R2 bucket listing returned HTTP 403 with error requiring R2 activation in the dashboard. Official R2 setup says an R2 subscription checkout is required and a billing profile/payment method is needed for activation. This is not being enabled under the zero-cost rule.
- Supabase Free Storage limit is 50 MB per file; it does not meet the approved 250 MB per-video target. A different no-payment-method media strategy must be verified before implementation.

## Current blockers / owner decisions
- Supabase organization must be selected by the owner before project creation.
- Confirm the Supabase project quote is $0 before provisioning.
- Validate Google Drive as a no-billing alternative for private 250 MB video upload/playback, or present another verified no-payment option. Supabase Storage Free is capped at 50 MB per file; Cloudflare R2 activation requires a billing profile/payment method. Preserve the 250 MB requirement unless the owner explicitly changes it.
- Confirm the two account email addresses before invitations; never commit them to this public repository.
