# Durable projects and private files

The Next starter includes an opt-in example at `/records/durable`. It combines the copied `RecordWorkflow` block with `UploadQueue`, a Postgres revision policy, and a private Supabase bucket. `/records` and `/documents` retain their credential-free demonstrations. The copied registry blocks are unchanged; the new host supplies persistence and transport.

## Run the disposable example

Requirements: the installed Supabase CLI, a running Docker-compatible engine, Node, and the workspace dependencies. The checked-in `supabase/config.toml` creates the isolated `evenkit-durable-example` project on ports 56321 and 56322. It does not link to a hosted project. Set `DOCKER_HOST` explicitly when using a separate local engine.

From the repository root:

```sh
supabase start -x studio,imgproxy,inbucket,realtime,edge-runtime,logflare,vector,supavisor
npm run build:admin
umask 077
supabase status -o json > /tmp/evenkit-durable-status.json
EVENKIT_LOCAL_STATUS=/tmp/evenkit-durable-status.json node apps/admin-starter/scripts/verify-local-workspace.mjs
rm /tmp/evenkit-durable-status.json
supabase stop --project-id evenkit-durable-example
```

The verifier refuses providers other than `http://127.0.0.1:56321`. It creates confirmed fictional users and separate workspaces, starts one built Next server on port 5348, runs API and Chromium checks, then removes its users, workspace rows, stored objects, and server process. It writes a redacted report under `.artifacts/durable-workspace`. The normal `supabase stop` keeps local database volumes for another run; `--no-backup` also removes this disposable project's data. Do not stop another project's containers or the shared engine.

The local email provider remains enabled while global signup is disabled. In the tested CLI, setting `[auth.email] enable_signup = false` disables email login as well; `[auth] enable_signup = false` closes registration without disabling the provider. See the [CLI migration reference](https://supabase.com/docs/guides/local-development/cli/migrating-to-v3).

## Configure a persistent installation

Apply `supabase/migrations/202611190001_durable_workspace.sql` to the intended application's database using its normal migration process. The migration creates new `evenkit_*` tables, two RPCs, and the private `evenkit-workspace-files` bucket. Review existing Storage policies before using this schema in an established project.

Configure these server environment variables alongside the existing auth settings:

```dotenv
EVENKIT_AUTH_MODE=supabase
EVENKIT_DATA_MODE=supabase
EVENKIT_APP_ORIGIN=https://your-application.example
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_PUBLISHABLE_KEY=your-publishable-key
SUPABASE_SERVICE_ROLE_KEY=your-server-secret
EVENKIT_ALLOWED_USER_IDS=confirmed-user-uuid
EVENKIT_ALLOW_SIGNUP=false
```

Never prefix the service secret with `NEXT_PUBLIC_` or pass it to a client component. The server validates the auth mode and service-key shape before constructing the privileged client. A missing setup returns a recoverable service error instead of silently switching to browser storage.

Provision confirmed accounts using your existing administrative process. Add each eligible account to `EVENKIT_ALLOWED_USER_IDS`, then create a workspace and membership through an administrative database connection:

```sql
insert into public.evenkit_workspaces(id, name)
values ('11111111-1111-4111-8111-111111111111', 'Project workspace');

insert into public.evenkit_memberships(workspace_id, user_id, role)
values ('11111111-1111-4111-8111-111111111111', '<confirmed-auth-user-uuid>', 'editor');
```

Membership roles are `editor` and `viewer`. Both can read their workspace and download finalized files. Editors can save projects and prepare uploads; only an upload's owner can finalize or cancel it. Applications own account provisioning, member administration, deployment rate limits, backups, retention, and quota policy.

## Authorization boundary

Every API operation verifies the current Supabase user and the starter's eligibility policy. Mutation requests must have the configured same-origin `Origin` header. Actor identity comes from verified authentication, never request JSON. Database functions recheck workspace membership before reading, writing, or returning an old idempotency receipt. Membership rows are locked during a database operation so concurrent revocation cannot race a committed mutation.

This is a server-authorized example. Its service-role client bypasses RLS, so authenticated browser credentials cannot invoke either RPC or read/write the tables directly. Explicit grants restrict the functions to `service_role`; RLS and revoked table grants deny direct client access. A restrictive Storage policy denies browser access to this bucket even if a broader permissive policy exists. See [Supabase function permissions](https://supabase.com/docs/guides/database/functions) and [Storage access control](https://supabase.com/docs/guides/storage/security/access-control).

The maintenance RPC is also service-only. It intentionally works across expired uploads whose owners have lost membership. It is exposed only to the standalone server scheduler script, not as an unauthenticated HTTP route.

## Record revision and retry policy

Each project has a stable UUID and integer revision. Create uses expected revision zero; update requires the revision that the editor opened. SQL updates the row only if that revision still matches. A stale edit returns HTTP 409 and preserves the draft. To resolve it, retain the changes you need, close the editor, refresh the workspace, and reopen the latest project. There is no silent overwrite or automatic merge.

The unchanged copied block spreads the original record into its draft. This host passes a record with its revision and validates that retained revision on save; the browser regression covers create, edit, and reload through that block. If you replace the block, preserve this starting-revision contract explicitly.

The request receipt key contains actor, workspace, operation, and request UUID. A retry with the same payload returns the saved response; changed payloads using that key are rejected. Current membership is checked before receipt lookup. The browser retains request IDs for failed attempts and a stable creation ID until the editor closes. Cancelling an HTTP request cannot roll back a database operation already committed; refresh before deciding whether to retry or create another project.

## Upload lifecycle

1. The browser computes a SHA-256 digest and prepares a durable upload ID with filename, MIME type, and size. The server allows PNG, JPEG, and PDF files from 1 byte through 5 MiB, with matching extensions and no path or control characters in filenames.
2. A same-origin PUT streams through the server with a byte cap independent of `Content-Length`. Exact size, file signature, and SHA-256 must match the reservation. The server generates the bucket path from workspace, owner, and upload UUID; clients cannot choose it.
3. Storage writes are immutable (`upsert: false`). A duplicate upload verifies the existing bytes before treating the retry as transferred. The adapter recognizes current symbolic Storage error codes and older numeric responses.
4. Finalize reads and verifies the stored bytes, then commits `ready` metadata after checking current membership and state. Only ready files appear in the saved list.

Signatures and digests detect type mismatches and changed content; they are not malware scanning or complete document decoding. Files download as attachments with `nosniff`, `no-store`, and a sandbox response policy. Each download checks current membership and proxies the bytes, so this example does not distribute reusable signed download URLs. The UI progress values mark preparation, completed transfer, and finalization; they are not byte-by-byte network progress.

Cancelling first writes a durable tombstone, then removes the object. An upload that finishes after cancellation rechecks state and removes its late object. If the request or cleanup response is lost, the prepared reservation expires after 15 minutes. Tombstones remain available for repeated cleanup so a late write cannot permanently escape a prior sweep. Removing a queue row after completion only removes that local row; it does not delete a saved file.

## Schedule orphan cleanup

Run this script regularly from a server scheduler with `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` provided by the deployment environment:

```sh
node apps/admin-starter/scripts/cleanup-workspace-uploads.mjs
```

Each run marks expired preparations cancelled and attempts up to 100 object removals. Candidates rotate by last cleanup attempt. A nonzero exit indicates removals that need another run. The page's cleanup button handles only the current editor's abandoned uploads; the scheduled job also covers revoked memberships and interrupted sessions. Keep it running even when the UI has no active users.

Workspace deletion is restricted while upload metadata exists. Administrative deletion must cancel uploads, remove their Storage objects through the Storage API, then remove upload rows and the workspace. Deleting Storage metadata directly does not delete the stored bytes.

## Verification

`apps/admin-starter/lib/workspace-data/storage.test.ts` covers streamed body limits, file metadata/signature/digest checks, authorization before storage access, provider duplicate error shapes, cancellation races, retry behavior, and cleanup failure. Run it with `npx vitest run --config tests/workspace-data.config.ts`; the app's Bundler TypeScript configuration covers the test and the Next source.

The real-service verifier covers unauthorized and foreign-workspace requests, viewer write rejection, direct-client privilege denial, revision conflicts, idempotent retries, real upload/download bytes, incorrect file data, cancelled/expired uploads, revoked membership, cleanup, and record reload through Chromium. Observed run outcomes are recorded separately in `.artifacts/durable-workspace/local-provider.json` and the expansion evidence ledger. Hosted deployment, malware scanning, physical devices, and a production data migration are not established by a local run.

On 19 November 2026, all 11 focused tests passed, the admin TypeScript check and production build passed, and all six real-service verification groups passed against disposable Supabase on Colima. The service run included two simultaneous updates with the same revision (one accepted, one rejected), a conflicting browser edit that retained its draft, actual browser queue upload, reload, and an authorized download with matching bytes. Its report recorded successful fixture and Next-process cleanup. The first run's local email-provider configuration failure is retained in `local-provider-01.json`; a later assertion omitted the copied block's error suffix and is retained in `local-provider-04.json`. The corrected final run is `local-provider.json`. The screenshot records rendered output, without claiming the later full design review is complete.
