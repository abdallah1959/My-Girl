# Live Supabase schema reference snapshot

File: 20270101_live_public_schema.sql

Captured from the live daftarna Supabase project on 2027-01-01.

It records:
- The 14 application tables in public.
- Column types, defaults and not-null attributes.
- Primary keys, foreign keys, checks and unique constraints.
- Non-constraint indexes.
- Private helper functions.
- The two-member trigger.
- RLS enablement and the current 49 policies.

## Important limitations

This is a reference snapshot, not an authoritative complete backup and not a replacement for the missing original migration history.

It does not include:
- Rows/data from any table.
- Supabase-managed auth, storage, realtime, vault, cron schemas or their internal definitions.
- Database roles, all grants/default privileges, API/JWT/SMTP/Auth provider settings, project secrets, Edge Functions, storage objects, or provider OAuth credentials.
- Complete storage/publication configuration (the current Realtime publication includes media_items, memories, and messages).

The snapshot is stored outside supabase/migrations intentionally. Do not run it as a migration or use it to overwrite an existing project. Use the owner-run supabase db dump workflow and the current official Supabase restore guide for a real backup. Restore into a separate test environment first, then compare schema, policies, function privileges, triggers, Auth configuration, and object counts.

The original applied migration history has seven versions; only the last four migration source files are currently present in the repository. See supabase/migrations/README.md.
