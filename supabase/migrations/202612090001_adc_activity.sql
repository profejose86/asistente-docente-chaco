-- Registro mínimo de uso. Aplicación remota sólo con autorización específica.
begin;
create table public.adc_activity_settings(id boolean primary key default true check(id), enabled boolean not null default true);
insert into public.adc_activity_settings values(true,true);
create table public.adc_activity_sessions(
 id uuid primary key, owner_id uuid not null references auth.users(id) on delete cascade,
 started_at timestamptz not null default now(), last_seen timestamptz not null default now(),
 ended_at timestamptz, last_event_at timestamptz
);
create index on public.adc_activity_sessions(owner_id,started_at);
create table public.adc_activity_presence(
 owner_id uuid not null references auth.users(id) on delete cascade,
 slot timestamptz not null, primary key(owner_id,slot)
);
create table public.adc_activity_events(
 id bigint generated always as identity primary key,
 session_id uuid not null references public.adc_activity_sessions(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade,
 occurred_at timestamptz not null default now(),
 action text not null check(action in ('navigation','form_view','preview_requested','download_requested','print_requested','step_prepared','technical_error')),
 target text not null check(target in ('inicio','profile','calendar','tramites2','license','dj','dj02','ol01','sc01','bd02','official','workflow','application'))
);
create index on public.adc_activity_events(occurred_at desc);
alter table public.adc_activity_settings enable row level security;
alter table public.adc_activity_settings force row level security;
alter table public.adc_activity_sessions enable row level security;
alter table public.adc_activity_sessions force row level security;
alter table public.adc_activity_presence enable row level security;
alter table public.adc_activity_presence force row level security;
alter table public.adc_activity_events enable row level security;
alter table public.adc_activity_events force row level security;
revoke all on public.adc_activity_settings,public.adc_activity_sessions,public.adc_activity_presence,public.adc_activity_events from public,anon,authenticated;

create function public.adc_activity_status() returns boolean language sql security definer set search_path='' as $$
 select auth.uid() is not null and coalesce((select enabled from public.adc_activity_settings where id),false);
$$;
create function public.adc_activity_write(p_session uuid,p_action text,p_target text default 'application')
returns void language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); session_row public.adc_activity_sessions; stamp timestamptz:=clock_timestamp();
begin
 if uid is null then raise exception 'Sesión requerida' using errcode='42501'; end if;
 if not public.adc_activity_status() then return; end if;
 if p_action not in ('start','heartbeat','end','navigation','form_view','preview_requested','download_requested','print_requested','step_prepared','technical_error')
 or p_target not in ('inicio','profile','calendar','tramites2','license','dj','dj02','ol01','sc01','bd02','official','workflow','application') then raise exception 'Evento no permitido'; end if;
 if p_action='start' then
  insert into public.adc_activity_sessions(id,owner_id) values(p_session,uid) on conflict(id) do nothing;
 end if;
 select * into session_row from public.adc_activity_sessions where id=p_session for update;
 if not found or session_row.owner_id<>uid then raise exception 'Sesión ajena o inexistente' using errcode='42501'; end if;
 if session_row.ended_at is not null then return; end if;
 if p_action='end' then update public.adc_activity_sessions set ended_at=stamp where id=p_session;return; end if;
 if p_action in ('start','heartbeat') then
  if p_action='heartbeat' and session_row.last_seen>stamp-interval '10 seconds' then return; end if;
  update public.adc_activity_sessions set last_seen=stamp where id=p_session;
  insert into public.adc_activity_presence(owner_id,slot) values(uid,to_timestamp(floor(extract(epoch from stamp)/30)*30)) on conflict do nothing;
 else
  if session_row.last_event_at>stamp-interval '1 second' then return; end if;
  insert into public.adc_activity_events(session_id,owner_id,action,target) values(p_session,uid,p_action,p_target);
  update public.adc_activity_sessions set last_event_at=stamp where id=p_session;
 end if;
end;
$$;

create function public.adc_activity_report(p_from timestamptz,p_until timestamptz)
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if auth.uid() is null or coalesce(auth.jwt()->'app_metadata'->>'adc_role','')<>'admin'
 or lower(coalesce(auth.jwt()->>'email',''))<>'prof.josemiguelgomez@gmail.com' then raise exception 'Sólo administración' using errcode='42501'; end if;
 if p_from is null or p_until is null or p_until<=p_from or p_until-p_from>interval '31 days' then raise exception 'Elegí hasta 31 días'; end if;
 -- Retención máxima: se depura al consultar el panel, sin trabajo remoto programado adicional.
 delete from public.adc_activity_presence where slot<now()-interval '90 days';
 delete from public.adc_activity_events where occurred_at<now()-interval '90 days';
 delete from public.adc_activity_sessions where last_seen<now()-interval '90 days';
 with users_in_range as (
  select owner_id from public.adc_activity_presence where slot>=p_from and slot<p_until
  union select owner_id from public.adc_activity_sessions where started_at>=p_from and started_at<p_until
 ), actors as (
  select x.owner_id,u.email,coalesce(p.display_name,'') as display_name,
   (select count(*) from public.adc_activity_sessions s where s.owner_id=x.owner_id and s.started_at>=p_from and s.started_at<p_until) as accesses,
   (select count(*)*30 from public.adc_activity_presence t where t.owner_id=x.owner_id and t.slot>=p_from and t.slot<p_until) as active_seconds,
   (select max(last_seen) from public.adc_activity_sessions s where s.owner_id=x.owner_id) as last_seen,
   exists(select 1 from public.adc_activity_sessions s where s.owner_id=x.owner_id and s.ended_at is null and s.last_seen>now()-interval '90 seconds') as online
  from users_in_range x join auth.users u on u.id=x.owner_id left join public.adc_tester_profiles p on p.id=x.owner_id
 )
 select jsonb_build_object(
  'enabled',public.adc_activity_status(),'generated_at',now(),
  'users',coalesce((select jsonb_agg(to_jsonb(a) order by a.last_seen desc) from actors a),'[]'::jsonb),
  'events',coalesce((select jsonb_agg(to_jsonb(e)) from (
    select e.id,e.owner_id,u.email,e.action,e.target,e.occurred_at from public.adc_activity_events e join auth.users u on u.id=e.owner_id
    where e.occurred_at>=p_from and e.occurred_at<p_until order by e.occurred_at desc limit 100
  ) e),'[]'::jsonb),
  'totals',coalesce((select jsonb_object_agg(action,n) from (select action,count(*) n from public.adc_activity_events where occurred_at>=p_from and occurred_at<p_until group by action)t),'{}'::jsonb)
 ) into result;
 return result;
end;
$$;
revoke all on function public.adc_activity_status(),public.adc_activity_write(uuid,text,text),public.adc_activity_report(timestamptz,timestamptz) from public,anon,authenticated;
grant execute on function public.adc_activity_status(),public.adc_activity_write(uuid,text,text),public.adc_activity_report(timestamptz,timestamptz) to authenticated;
commit;
