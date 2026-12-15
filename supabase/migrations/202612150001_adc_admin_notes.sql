-- ADM-LIC-01: observaciones privadas por administrador y motivo, con CAS e historial.
begin;
create table public.adc_admin_notes (
 owner_id uuid not null references auth.users(id) on delete cascade,
 reason_id text not null check(reason_id ~ '^ADM-LIC-[0-9]{3}$'),
 body text not null check(length(body)<=20000),
 revision bigint not null check(revision>0),
 updated_at timestamptz not null default now(),
 primary key(owner_id,reason_id)
);
create table public.adc_admin_notes_history (
 owner_id uuid not null references auth.users(id) on delete cascade,
 reason_id text not null,
 body text not null,
 revision bigint not null,
 updated_at timestamptz not null,
 primary key(owner_id,reason_id,revision)
);
alter table public.adc_admin_notes enable row level security;
alter table public.adc_admin_notes_history enable row level security;
revoke all on public.adc_admin_notes, public.adc_admin_notes_history from public,anon,authenticated;

create function public.adc_admin_notes_get(p_reason text) returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
declare result jsonb;
begin
 if auth.uid() is null or coalesce(auth.jwt()->'app_metadata'->>'adc_role','')<>'admin'
 or lower(coalesce(auth.jwt()->>'email',''))<>'prof.josemiguelgomez@gmail.com' then raise exception 'Sólo administración' using errcode='42501'; end if;
 if p_reason is null or p_reason !~ '^ADM-LIC-[0-9]{3}$' then raise exception 'Motivo inválido' using errcode='22023'; end if;
 select jsonb_build_object('body',n.body,'revision',n.revision,'updatedAt',n.updated_at) into result from public.adc_admin_notes n where n.owner_id=auth.uid() and n.reason_id=p_reason;
 return coalesce(result,jsonb_build_object('body','','revision',0,'updatedAt',null)) || jsonb_build_object('history',coalesce((select jsonb_agg(x.item order by x.revision desc) from (select h.revision,jsonb_build_object('body',h.body,'revision',h.revision,'updatedAt',h.updated_at) item from public.adc_admin_notes_history h where h.owner_id=auth.uid() and h.reason_id=p_reason order by h.revision desc limit 20) x),'[]'::jsonb));
end $$;

create function public.adc_admin_notes_put(p_reason text,p_body text,p_expected_revision bigint) returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
declare n public.adc_admin_notes%rowtype;
begin
 if auth.uid() is null or coalesce(auth.jwt()->'app_metadata'->>'adc_role','')<>'admin'
 or lower(coalesce(auth.jwt()->>'email',''))<>'prof.josemiguelgomez@gmail.com' then raise exception 'Sólo administración' using errcode='42501'; end if;
 if p_reason is null or p_reason !~ '^ADM-LIC-[0-9]{3}$' or p_body is null or length(p_body)>20000 or p_expected_revision is null or p_expected_revision<0 then raise exception 'Observación inválida' using errcode='22023'; end if;
 if p_expected_revision=0 then
  insert into public.adc_admin_notes(owner_id,reason_id,body,revision) values(auth.uid(),p_reason,p_body,1) on conflict do nothing returning * into n;
 else
  select * into n from public.adc_admin_notes where owner_id=auth.uid() and reason_id=p_reason for update;
  if n.revision=p_expected_revision then
   insert into public.adc_admin_notes_history values(n.owner_id,n.reason_id,n.body,n.revision,n.updated_at);
   update public.adc_admin_notes set body=p_body,revision=revision+1,updated_at=clock_timestamp() where owner_id=auth.uid() and reason_id=p_reason returning * into n;
  else n:=null;
  end if;
 end if;
 if n.revision is null then raise exception 'Otra sesión modificó esta observación' using errcode='PT409'; end if;
 return jsonb_build_object('body',n.body,'revision',n.revision,'updatedAt',n.updated_at);
end $$;
revoke all on function public.adc_admin_notes_get(text),public.adc_admin_notes_put(text,text,bigint) from public,anon;
grant execute on function public.adc_admin_notes_get(text),public.adc_admin_notes_put(text,text,bigint) to authenticated;
commit;
