# Supabase migration history reconciliation

The remote Supabase project currently reports these applied migration versions:

| Version | Applied migration |
|---|---|
| 20270101143850 | initial_private_shared_space |
| 20270101143945 | index_foreign_keys_for_performance |
| 20270101152529 | tighten_record_ownership_policies |
| 20270101153259 | enforce_two_members_per_space |
| 20270101162815 | harden_two_member_trigger |
| 20270101170010 | isolate_question_answers_by_user_and_space |
| 20270101171256 | enforce_single_space_admin |
| 20270101172006 | index_question_answers_question_space |

The repository currently contains source SQL files for the last five versions. The first three applied SQL files are not yet present in this folder.

**Do not run the Supabase CLI db push command, migration repair, or attempt a fresh-project rebuild from this migration directory yet.** The local migration history is incomplete and must first be reconciled with the remote history. The backup helper exports the current database roles, schema, and data independently of this migration directory, but that dump must also be stored in the encrypted Restic repository and a restore must be tested.

Next reconciliation step: use the documented Supabase CLI dump on the owner's Windows laptop to export the current schema, compare it with the applied migration history, recover or reconstruct the missing migration files, and then validate a clean local rebuild before allowing schema pushes.

The remote migration list is the source of truth for applied version IDs. Keep future local migration filenames aligned to the exact version IDs returned by Supabase.

A separate current-state reference snapshot is available at ../schema-snapshots/20270101_live_public_schema.sql. It helps inspect the latest application schema but does not recreate the historical migrations or replace a Supabase database dump. It is intentionally outside this migration folder.
