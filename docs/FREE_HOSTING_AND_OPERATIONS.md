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
- The PowerShell starter tool is in `backup/daftarna-backup.ps1`, with Windows instructions in `backup/README.md`. The Supabase export helper is `backup/daftarna-supabase-backup.ps1`. The SHA-256 manifest and copy-verification utility is `backup/daftarna-integrity.ps1`; the read-only Windows readiness check is `backup/daftarna-preflight.ps1`. These are local tools only; they have not yet been run on the owner's laptop.
- Do not claim an independent cloud backup until a second free destination, account inactivity policy, quotas, private access and restore flow have been verified.
- Include a restore manifest with object keys, checksums, metadata and schema version.
- Test restore to a separate test project/local environment before relying on backups.
- Supabase Free does not include managed automatic backups; schedule owner-visible exports and reminders rather than promising silent cloud backups.


## Eight-year archive strategy (2027–2035)

The owner’s priority is recoverability of irreplaceable memories, not just headline free capacity. No cloud provider can guarantee a free plan, account, or quota for eight years. Treat cloud storage as replaceable destinations and keep independent verified copies.

### Current candidate assessment (January 1, 2027)

- TeraBox Basic advertises 1,024 GB as **limited-time** free capacity. The current plan comparison also lists a 4 GB per-file upload cap, a 10-day deleted-file recovery window, a 200 MB encrypted-space allowance, and 480p playback on the free tier. It may be tested as a temporary extra copy, but it must not be the only copy or the canonical private archive.
- Oracle Cloud Always Free includes 20 GB combined Object Storage after the Free Trial ends, with up to 50,000 API requests per month. Oracle requires a payment card for identity verification and says periodic authorization holds may occur; those are described as temporary, not charges. Oracle also says accounts idle for 30 days or more may be considered abandoned and become eligible for suspension or termination. This makes it a poor unattended eight-year archive. Never upgrade the account or enable billable resources.
- Google personal accounts include 15 GB shared across Drive, Gmail and Photos. Google may delete a personal account and data after two years of inactivity. Schedule periodic real account activity and exports, but do not rely on this as the sole copy.
- Koofr Basic provides 10 GB. Its help center says accounts with no login for two years receive warning emails and may then be permanently deleted. It also reserves the right to restrict multiple free/basic accounts.
- Proton Free accounts must be used at least once every two years; the provider says an account inactive for more than 24 months could be deleted. Its 5 GB free tier is suitable only for a small critical subset.
- Dropbox Basic has 2 GB and may close/delete accounts it considers inactive. Its current help page defines activity using logins or file activity during the previous 12 months.
- These quotas are not additive unless each service permits the intended use and the data is actually duplicated there. Do not create multiple accounts to evade one provider’s limits.

### Practical copy layout

1. Working originals: the application’s approved private storage once selected and tested.
2. Encrypted Restic repository on the currently available laptop.
3. A verified copy of that repository on the old laptop once it is available. Keep the old and new repositories until a restore test passes.
4. A separate off-site cloud copy only after a provider passes the privacy, quota, inactivity, upload, download and restore tests. TeraBox may be an extra temporary copy, not the foundation.
5. Keep database exports, media files, a manifest/checksums, and the schema/migration history in the recovery set. Do not put any of them in this public GitHub repository.

The two laptops may still be exposed to one fire, theft, flood or electrical event if they are stored together. A genuinely independent off-site copy remains necessary for stronger protection; if no free provider can hold the whole archive, keep the most irreplaceable subset in multiple verified cloud destinations and the complete archive on local devices.

### Operating rules

- Create a snapshot after each meaningful batch of new memories and at least monthly while the archive is changing.
- Run a full Restic read-data check periodically and after copying the repository to another device.
- Perform a restore drill at least every three months. Open restored photos/videos and confirm database exports can be read.
- Keep the Restic password outside all repository copies, in a password manager and a separate offline recovery record. Losing the password makes the encrypted repository unrecoverable.
- Never auto-delete old snapshots until a written retention policy exists and at least two independent current copies plus a verified restore have been confirmed.
- No service may be activated if it creates an automatic paid conversion, usage-based billing risk, or recurring charge. A card may only be used for no-charge verification after any temporary authorization hold and account restrictions are understood and expressly accepted.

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
- Initial schema migration applied successfully; public tables have RLS enabled. A database trigger enforces a hard maximum of two members per space, including concurrent membership inserts. A partial unique index also limits each space to one administrator; an attempted promotion of the second test member to admin was rejected. The trigger was hardened in a second migration to separate INSERT and UPDATE counting logic. Transactional tests accepted two temporary test members and rejected a third; a second test also rejected moving an existing member into a full space. Both tests cleaned up their temporary users/spaces and left the original one space with zero users/members.
- One shared space row exists; no user accounts have been invited or attached yet. Authenticated account provisioning/invitations still require a trusted admin path; no public client-side invite or service-role secret has been added.
- 20 foreign-key indexes are now present after the initial schema. The latest migration adds `question_answers_question_space_idx` to cover the composite `(question_id, space_id)` foreign key. It appears as an unused-index notice only because this new project has not had normal question-answer traffic yet; keep it for foreign-key maintenance.
- Ownership and admin-only mutation policies were hardened in a follow-up migration: ordinary members can now update/delete only records they created; a space admin may manage all records. Capsule reads remain gated by release time.
- Supabase security checks currently report no security lint findings (latest full check completed after the question-answer foreign-key index migration). The latest full check reports no security findings and two informational unused-index notices. One is the media-to-album index (media uploads are not implemented yet); the other is the new composite question/space foreign-key index, which is intentionally retained because it supports referential-integrity checks even before real traffic.
- The live migration history contains eight applied versions, and the GitHub migration folder currently has SQL files for the latest five. The original three SQL files are still missing. See supabase/migrations/README.md. Do not run Supabase db push or treat the folder as a complete rebuild source until the missing initial schema, index and ownership-policy migrations are recovered and reconciled.
- A live schema reference snapshot was added at supabase/schema-snapshots/20270101_live_public_schema.sql: 14 public tables, 49 RLS policies, constraints, indexes, private functions and the membership-limit trigger. It excludes rows, Supabase-managed schemas/configuration, full grants and media object bytes. It is not an executable migration or complete backup; see the folder README.
- Cloudflare R2 is not activated. Its current activation flow requires a billing profile/payment method and usage-based billing, so it remains excluded unless a genuinely zero-charge activation with no possible overage is proven.
- Supabase Free Storage limit is 50 MB per file; it does not meet the approved 250 MB per-video target.
- Google Drive and Dropbox have been evaluated at the documentation level only. Dropbox connection is being offered for the storage proof of concept, but no provider token, media bucket, or private playback endpoint has been configured.
- The development branch now contains the Arabic login shell, member-gated section navigation, initial create forms for memories, messages, albums, love notes, promises, wishes and special dates, plus a working admin overview that reads the two membership records and per-section content counts. The admin page now includes a second-account invitation form wired to the Edge Function, but the form is explicitly disabled in the frontend until the function is deployed and its server-side secrets/redirect settings are configured. The Edge Function CORS allow-list includes the Supabase browser client's headers. Its validation helpers have six Deno unit tests (email normalization, fallback display name, name length, malformed payload rejection, exact bootstrap-secret comparison, and strict Bearer-token extraction). Normal admin callers are authenticated with the request's explicit access token through `auth.getUser(accessToken)`. A secure invitation Edge Function source is at supabase/functions/invite-member/index.ts; it supports one-time bootstrap of the first administrator and authenticated admin-only invitation of the second user. It is not deployed, its redirect/origin/bootstrap secrets are not configured, and no invitations or accounts have been created. The questions section now supports private per-member answers: it loads only the current user's answers and saves or updates against the question_id/user_id unique key. The other member's answer is not rendered. The database privacy policy and same-space question constraint have been applied and tested.
- Local encrypted backup tooling now includes a Restic PowerShell wrapper and a Supabase CLI export wrapper. The Supabase wrapper exports roles/schema/data, creates SHA-256 checksums, backs the temporary dump into the encrypted Restic repository, and removes temporary plaintext only after successful repository checks. Neither script has been run on the owner's laptop yet; Windows execution and restore testing remain required.
- An Arabic quick-start guide is available at `backup/START_HERE_AR.md`. GitHub Actions passed on both Windows and Ubuntu in run 53175395479: all backup PowerShell scripts parsed, the five invitation helper unit tests passed, the invitation Edge Function passed Deno type-check, the Daftarna frontend JavaScript passed Node's ES-module syntax check, and the SHA-256 integrity tests detected both changed and missing files before passing again after restoration. The database export and an actual laptop backup/restore have not yet been run. Capsules remain read-only until their encryption/creation flow is implemented. The existing GitHub Pages site and default branch have not been changed.

## Current blockers / owner decisions
- Confirm whether Dropbox Basic's 2 GB total capacity is acceptable for the media library, pending a private-streaming proof of concept. If not, retain 250 MB only if another truly free, no-card provider passes the same tests.
- In Supabase Dashboard → Authentication → Settings → General, verify `Allow new users to sign up` and `Allow anonymous sign-ins` are OFF before deployment. The connected project tooling does not expose these current Auth settings, so they remain unverified. See the invite-member README preflight checklist.
- Confirm the two account email addresses before invitations; never commit them to this public repository.
- Provider OAuth app credentials and refresh tokens must be entered only into server-side secret storage, never sent in chat or committed to Git.
