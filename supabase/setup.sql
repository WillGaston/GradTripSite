begin;
create schema if not exists journal_private;
create table public.trip (
 id int primary key check(id=1), owner_id uuid not null references auth.users,
 start_date date, end_date date, currency text not null default 'AUD',
 route jsonb not null default '[{"city":"Singapore","nights":4},{"city":"Taiwan","nights":5},{"city":"Seoul","nights":6}]',
 rates jsonb not null default '{"SGD":1.15,"TWD":0.047,"KRW":0.0011}',
 companions text not null default '', check(end_date>=start_date)
);
create table public.members(email text primary key check(email=lower(trim(email))), user_id uuid unique references auth.users);
create table public.items (
 id uuid primary key default gen_random_uuid(), kind text not null check(kind in ('activity','food','day','stay','flight','expense','task','packing')),
 city text, data jsonb not null, created_by uuid not null default auth.uid() references auth.users,
 author text not null default lower(auth.jwt()->>'email'), created_at timestamptz not null default now()
);
create table public.tastes (
 item_id uuid references public.items on delete cascade, user_id uuid default auth.uid() references auth.users,
 tried boolean not null default false, rating int check(rating between 0 and 5), primary key(item_id,user_id)
);
create table public.updates(user_id uuid primary key references auth.users, changed uuid not null default gen_random_uuid());
create function journal_private.member() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.members where user_id=auth.uid()) or exists(select from public.trip where owner_id=auth.uid())
$$;
create function journal_private.owner() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.trip where owner_id=auth.uid())
$$;
create function public.accept_invite() returns void language sql security definer set search_path='' as $$
 update public.members m set user_id=auth.uid() from auth.users u where u.id=auth.uid() and u.email_confirmed_at is not null and m.email=lower(u.email) and m.user_id is null
$$;
revoke all on function public.accept_invite() from public, anon;
grant execute on function public.accept_invite() to authenticated;
grant usage on schema journal_private to authenticated;
alter table public.trip enable row level security;
alter table public.members enable row level security;
alter table public.items enable row level security;
alter table public.tastes enable row level security;
alter table public.updates enable row level security;
revoke all on public.trip,public.members,public.items,public.tastes,public.updates from anon,authenticated;
grant select on public.trip,public.members,public.items,public.tastes,public.updates to authenticated;
grant update(start_date,end_date,currency,route,rates,companions) on public.trip to authenticated;
grant insert(email),delete on public.members to authenticated;
grant insert(kind,city,data),update(data,city),delete on public.items to authenticated;
grant insert(item_id,user_id,tried,rating),update(tried,rating) on public.tastes to authenticated;
create policy trip_read on public.trip for select using(journal_private.member());
create policy trip_edit on public.trip for update using(journal_private.owner());
create policy members_read on public.members for select using(journal_private.member());
create policy invite on public.members for insert with check(journal_private.owner());
create policy remove_member on public.members for delete using(journal_private.owner() and user_id is distinct from auth.uid());
create policy item_access on public.items for all using(journal_private.member() and (kind<>'packing' or created_by=auth.uid())) with check(journal_private.member() and (kind<>'packing' or created_by=auth.uid()));
create policy taste_access on public.tastes for all using(journal_private.member() and user_id=auth.uid()) with check(journal_private.member() and user_id=auth.uid() and exists(select from public.items where id=item_id and kind='food'));
create policy own_updates on public.updates for select using(user_id=auth.uid());
create function journal_private.notify_change() returns trigger language plpgsql security definer set search_path='' as $$
declare target uuid;
begin
 if tg_table_name='tastes' then target:=coalesce(new.user_id,old.user_id);
 elsif tg_table_name='items' then
  if coalesce(new.kind,old.kind)='packing' then target:=coalesce(new.created_by,old.created_by); end if;
 elsif tg_table_name='members' and tg_op='DELETE' then
  update public.updates set changed=gen_random_uuid() where user_id=old.user_id;
 end if;
 insert into public.updates(user_id) select uid from (select user_id uid from public.members union select owner_id from public.trip) s where uid is not null and (target is null or target=uid)
 on conflict(user_id) do update set changed=gen_random_uuid();
 return null;
end $$;
create trigger trip_signal after insert or update on public.trip for each row execute function journal_private.notify_change();
create trigger member_signal after insert or update or delete on public.members for each row execute function journal_private.notify_change();
create trigger item_signal after insert or update or delete on public.items for each row execute function journal_private.notify_change();
create trigger taste_signal after insert or update or delete on public.tastes for each row execute function journal_private.notify_change();
alter publication supabase_realtime add table public.updates;
commit;
