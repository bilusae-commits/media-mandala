# Supabase source-of-truth notes

## Edge Functions

The `functions/*/index.ts` files in this repository are synchronized from the deployed project. Keep source changes and deployments paired. The `config.toml` file records the deployed `verify_jwt` setting for each tracked function.

## Migrations

The timestamped SQL migration files are synchronized with the connected production project's applied migration history. Historical statements were recovered from the production migration ledger; they were copied into GitHub for source control and were **not re-applied** to production.

Use the timestamped files as the migration history. Do not run a database reset/rebuild against production as part of routine maintenance.

`schema.sql` is a schema reference/snapshot, not a substitute for the ordered migration history.

## Legacy storage helper

`migrations/mandala_media_storage_policies.sql` is retained as a legacy bucket bootstrap helper, not as a timestamped migration. It creates the public bucket/read policy only. Current staff permissions must come from the timestamped role-aware migrations.
