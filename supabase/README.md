# Supabase source-of-truth notes

## Edge Functions

The `functions/*/index.ts` files in this repository are synchronized from the deployed project. Keep source changes and deployments paired. The `config.toml` file records the deployed `verify_jwt` setting for each tracked function.

## Migrations

The connected production project currently reports migration history beginning at `20260824054610` and continuing through `20261218143412`.

The repository contains the recent 2026-12 migrations, but does **not** yet contain every historical migration recorded by the production database (including a number of 2026-08 through 2026-10 entries). Those missing migration bodies have not been reconstructed because migration names alone are not enough to safely recreate their SQL.

Until the missing historical migration files are recovered, do not treat this repository as a complete clean-install migration chain, and do not use a database reset/rebuild against production. The live database remains the authority for the already-applied historical changes.

## Legacy storage helper

`migrations/mandala_media_storage_policies.sql` is retained as a legacy bucket bootstrap helper, not as a timestamped migration. It creates the public bucket/read policy only. Current staff permissions must come from the timestamped role-aware migrations.
