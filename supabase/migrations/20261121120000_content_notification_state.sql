create table if not exists public.content_notification_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  tracking_started_at timestamptz not null
);

-- Existing accounts start at their original account creation time. Existing
-- rows are never overwritten, so deploys cannot reset a member's baseline.
insert into public.content_notification_profiles (user_id, tracking_started_at)
select id, created_at from auth.users
on conflict (user_id) do nothing;

create or replace function public.initialize_content_notification_profile()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.content_notification_profiles(user_id, tracking_started_at)
  values (new.id, new.created_at)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

do $$ begin
  if not exists (
    select 1 from pg_trigger
    where tgname = 'initialize_content_notification_profile'
      and tgrelid = 'auth.users'::regclass and not tgisinternal
  ) then
    create trigger initialize_content_notification_profile
    after insert on auth.users
    for each row execute function public.initialize_content_notification_profile();
  end if;
end $$;

create table if not exists public.content_notification_reads (
  user_id uuid not null references auth.users(id) on delete cascade,
  content_kind text not null check (content_kind in ('thought', 'article', 'update')),
  content_id text not null,
  read_at timestamptz not null default now(),
  primary key (user_id, content_kind, content_id)
);

alter table public.content_notification_profiles enable row level security;
alter table public.content_notification_reads enable row level security;

create policy "members read own notification profile"
  on public.content_notification_profiles for select to authenticated
  using (auth.uid() = user_id);

create policy "members read own content receipts"
  on public.content_notification_reads for select to authenticated
  using (auth.uid() = user_id);

create policy "members insert own content receipts"
  on public.content_notification_reads for insert to authenticated
  with check (auth.uid() = user_id);

grant select on public.content_notification_profiles to authenticated;
grant select, insert on public.content_notification_reads to authenticated;
