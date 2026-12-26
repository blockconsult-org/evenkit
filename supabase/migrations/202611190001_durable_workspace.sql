-- This example deliberately exposes no data-plane access to browser credentials.
-- The Next server verifies identity/eligibility; every RPC rechecks membership.
create table public.evenkit_workspaces (
  id uuid primary key default gen_random_uuid(), name text not null check (length(name) between 1 and 120)
);
create table public.evenkit_memberships (
  workspace_id uuid not null references public.evenkit_workspaces on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role text not null check (role in ('editor', 'viewer')), primary key (workspace_id, user_id)
);
create table public.evenkit_records (
  id uuid primary key, workspace_id uuid not null references public.evenkit_workspaces on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 160), notes text not null check (length(notes) <= 10000),
  status text not null check (status in ('draft', 'active')), revision integer not null default 1 check (revision > 0),
  updated_at timestamptz not null default now()
);
create index on public.evenkit_records(workspace_id);
create table public.evenkit_record_receipts (
  actor_id uuid not null references auth.users on delete cascade,
  workspace_id uuid not null references public.evenkit_workspaces on delete cascade,
  operation text not null check (operation = 'save'), request_id uuid not null,
  payload jsonb not null, result jsonb not null, created_at timestamptz not null default now(),
  primary key(actor_id, workspace_id, operation, request_id)
);
create table public.evenkit_uploads (
  id uuid primary key, workspace_id uuid not null references public.evenkit_workspaces,
  owner_id uuid not null references auth.users, object_path text unique not null,
  file_name text not null check (length(file_name) between 1 and 180 and file_name !~ '[[:cntrl:]/\\]'),
  mime_type text not null check (mime_type in ('image/png', 'image/jpeg', 'application/pdf')),
  size_bytes integer not null check (size_bytes between 1 and 5242880), sha256 text not null check (sha256 ~ '^[a-f0-9]{64}$'),
  state text not null default 'prepared' check (state in ('prepared', 'ready', 'cancelled')),
  expires_at timestamptz not null default now() + interval '15 minutes', created_at timestamptz not null default now(),
  cleanup_attempted_at timestamptz
);
create index on public.evenkit_uploads(workspace_id, state);
create index on public.evenkit_uploads(state, expires_at, cleanup_attempted_at);

alter table public.evenkit_workspaces enable row level security;
alter table public.evenkit_memberships enable row level security;
alter table public.evenkit_records enable row level security;
alter table public.evenkit_record_receipts enable row level security;
alter table public.evenkit_uploads enable row level security;
revoke all on public.evenkit_workspaces, public.evenkit_memberships, public.evenkit_records,
  public.evenkit_record_receipts, public.evenkit_uploads from public, anon, authenticated;
grant all on public.evenkit_workspaces, public.evenkit_memberships, public.evenkit_records,
  public.evenkit_record_receipts, public.evenkit_uploads to service_role;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('evenkit-workspace-files', 'evenkit-workspace-files', false, 5242880, array['image/png', 'image/jpeg', 'application/pdf']);
-- Restrictive policies also block accidental broad permissive policies in this project.
create policy evenkit_private_objects on storage.objects as restrictive for all to anon, authenticated
using (bucket_id <> 'evenkit-workspace-files') with check (bucket_id <> 'evenkit-workspace-files');

create function public.evenkit_data_action(p_actor uuid, p_workspace uuid, p_action text, p_payload jsonb default '{}'::jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  member_role text; saved public.evenkit_records; receipt public.evenkit_record_receipts;
  upload public.evenkit_uploads; response jsonb; requested_id uuid; requested_revision integer;
begin
  if p_actor is null then raise sqlstate 'PT401' using message = 'Sign in to continue.'; end if;
  if p_action = 'workspaces' then
    return coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'name', w.name) order by w.name, w.id)
      from public.evenkit_workspaces w join public.evenkit_memberships m on m.workspace_id = w.id where m.user_id = p_actor), '[]'::jsonb);
  end if;
  select role into member_role from public.evenkit_memberships where workspace_id = p_workspace and user_id = p_actor for share;
  if member_role is null then raise sqlstate 'PT403' using message = 'This workspace is not available to your account.'; end if;
  if p_action = 'snapshot' then
    return jsonb_build_object('workspace', (select to_jsonb(w) from public.evenkit_workspaces w where id = p_workspace),
      'records', coalesce((select jsonb_agg(to_jsonb(r) order by updated_at desc, id) from public.evenkit_records r where workspace_id = p_workspace), '[]'::jsonb),
      'files', coalesce((select jsonb_agg(to_jsonb(u) order by created_at desc, id) from public.evenkit_uploads u where workspace_id = p_workspace and state = 'ready'), '[]'::jsonb));
  end if;
  if p_action <> 'download' and member_role <> 'editor' then raise sqlstate 'PT403' using message = 'This workspace requires editor access.'; end if;
  if p_action = 'save' then
    requested_id := (p_payload->>'recordId')::uuid;
    requested_revision := (p_payload->>'expectedRevision')::integer;
    perform pg_advisory_xact_lock(hashtextextended(p_actor::text || p_workspace::text || 'save' || (p_payload->>'requestId'), 0));
    select * into receipt from public.evenkit_record_receipts where actor_id = p_actor and workspace_id = p_workspace and operation = 'save' and request_id = (p_payload->>'requestId')::uuid;
    if found then
      if receipt.payload <> p_payload then raise sqlstate 'PT409' using message = 'A retry key was reused for different changes.'; end if;
      return receipt.result;
    end if;
    if requested_revision = 0 then
      insert into public.evenkit_records(id, workspace_id, name, notes, status)
      values (requested_id, p_workspace, btrim(p_payload->>'name'), p_payload->>'notes', p_payload->>'status')
      on conflict(id) do nothing returning * into saved;
    else
      update public.evenkit_records set name = btrim(p_payload->>'name'), notes = p_payload->>'notes', status = p_payload->>'status', revision = revision + 1, updated_at = now()
      where id = requested_id and workspace_id = p_workspace and revision = requested_revision returning * into saved;
    end if;
    if saved.id is null then raise sqlstate 'PT409' using message = 'This project changed. Keep your draft, reload the latest version, and review your changes.'; end if;
    response := to_jsonb(saved);
    insert into public.evenkit_record_receipts(actor_id, workspace_id, operation, request_id, payload, result)
    values(p_actor, p_workspace, 'save', (p_payload->>'requestId')::uuid, p_payload, response);
    return response;
  end if;
  if p_action = 'cleanup' then
    update public.evenkit_uploads set state = 'cancelled' where workspace_id = p_workspace and owner_id = p_actor and state = 'prepared' and expires_at <= now();
    with candidates as (
      select id from public.evenkit_uploads where workspace_id = p_workspace and owner_id = p_actor and state = 'cancelled'
      order by cleanup_attempted_at nulls first, created_at limit 100 for update skip locked
    ), changed as (
      update public.evenkit_uploads u set cleanup_attempted_at = now() from candidates c where u.id = c.id returning u.*
    ) select coalesce(jsonb_agg(to_jsonb(changed)), '[]'::jsonb) into response from changed;
    return response;
  end if;
  requested_id := (p_payload->>'uploadId')::uuid;
  if p_action = 'prepare' then
    insert into public.evenkit_uploads(id, workspace_id, owner_id, object_path, file_name, mime_type, size_bytes, sha256)
    values(requested_id, p_workspace, p_actor, p_workspace::text || '/' || p_actor::text || '/' || requested_id::text,
      p_payload->'file'->>'fileName', p_payload->'file'->>'mimeType', (p_payload->'file'->>'sizeBytes')::integer, p_payload->'file'->>'sha256')
    on conflict(id) do nothing;
  end if;
  select * into upload from public.evenkit_uploads where id = requested_id and workspace_id = p_workspace for update;
  if not found or (p_action <> 'download' and upload.owner_id <> p_actor) then raise sqlstate 'PT404' using message = 'This upload is not available.'; end if;
  if p_action = 'prepare' and (upload.file_name <> p_payload->'file'->>'fileName' or upload.mime_type <> p_payload->'file'->>'mimeType'
    or upload.size_bytes <> (p_payload->'file'->>'sizeBytes')::integer or upload.sha256 <> p_payload->'file'->>'sha256') then
    raise sqlstate 'PT409' using message = 'An upload key was reused for another file.';
  end if;
  if p_action = 'cancel' then
    update public.evenkit_uploads set state = 'cancelled' where id = requested_id returning * into upload;
    return to_jsonb(upload);
  end if;
  if upload.state = 'cancelled' or (upload.state = 'prepared' and upload.expires_at <= now()) then
    raise sqlstate 'PT410' using message = 'This upload was cancelled or expired. Select the file again.';
  end if;
  if p_action = 'download' then
    if upload.state <> 'ready' then raise sqlstate 'PT404' using message = 'This file is not ready to download.'; end if;
  elsif p_action = 'finalize' then
    update public.evenkit_uploads set state = 'ready' where id = requested_id returning * into upload;
  elsif p_action not in ('prepare', 'upload') then
    raise sqlstate 'PT400' using message = 'Unsupported workspace operation.';
  end if;
  return to_jsonb(upload);
end;
$$;
revoke all on function public.evenkit_data_action(uuid, uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.evenkit_data_action(uuid, uuid, text, jsonb) to service_role;

-- Server maintenance only: revocation of membership must not strand old objects.
-- Keep tombstones so a late in-flight Storage write is removed by a later sweep.
create function public.evenkit_cleanup_uploads()
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare response jsonb;
begin
  update public.evenkit_uploads set state = 'cancelled' where state = 'prepared' and expires_at <= now();
  with candidates as (
    select id from public.evenkit_uploads where state = 'cancelled'
    order by cleanup_attempted_at nulls first, created_at limit 100 for update skip locked
  ), changed as (
    update public.evenkit_uploads u set cleanup_attempted_at = now() from candidates c where u.id = c.id returning u.*
  ) select coalesce(jsonb_agg(to_jsonb(changed)), '[]'::jsonb) into response from changed;
  return response;
end;
$$;
revoke all on function public.evenkit_cleanup_uploads() from public, anon, authenticated;
grant execute on function public.evenkit_cleanup_uploads() to service_role;
