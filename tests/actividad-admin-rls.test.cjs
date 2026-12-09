const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {PGlite}=require('@electric-sql/pglite');

test('Actividad: permisos reales, identidad del servidor y tiempo sin duplicar pestañas',async()=>{
 const db=new PGlite();
 const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222';
 const s1='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',s2='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
 try{
  await db.exec(`create role anon;create role authenticated;create schema auth;
   create table auth.users(id uuid primary key,email text);
   create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
   create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
   grant usage on schema public,auth to authenticated,anon;
   insert into auth.users values('${a}','docente@example.test'),('${b}','admin@example.test');`);
  await db.exec(fs.readFileSync(path.join(__dirname,'../supabase/migrations/202611130001_adc_tester_profiles.sql'),'utf8'));
  await db.exec(fs.readFileSync(path.join(__dirname,'../supabase/migrations/202612090001_adc_activity.sql'),'utf8'));
  await db.exec(`set role authenticated;select set_config('request.jwt.claim.sub','${a}',false);`);
  assert.equal((await db.query('select public.adc_activity_status() as enabled')).rows[0].enabled,true);
  await db.query("select public.adc_activity_write($1,'start')",[s1]);
  await db.query("select public.adc_activity_write($1,'start')",[s2]);
  await db.query("select public.adc_activity_write($1,'download_requested','dj')",[s1]);
  await assert.rejects(db.query('select * from public.adc_activity_sessions'),/permission denied/i);
  await assert.rejects(db.query("select public.adc_activity_write($1,'diagnostico','dj')",[s1]),/Evento no permitido/);
  await assert.rejects(db.query("select public.adc_activity_write($1,'navigation','secreto-personal')",[s1]),/Evento no permitido/);
  await assert.rejects(db.query("select public.adc_activity_report(now()-interval '1 day',now()+interval '1 day')"),/Sólo administración/);
  await db.exec(`select set_config('request.jwt.claim.sub','${b}',false);`);
  await assert.rejects(db.query("select public.adc_activity_write($1,'heartbeat')",[s1]),/Sesión ajena/);
  await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({app_metadata:{adc_role:'admin'},email:'otro@example.test'})]);
  await assert.rejects(db.query("select public.adc_activity_report(now()-interval '1 day',now()+interval '1 day')"),/Sólo administración/);
  await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({user_metadata:{adc_role:'admin'},email:'prof.josemiguelgomez@gmail.com'})]);
  await assert.rejects(db.query("select public.adc_activity_report(now()-interval '1 day',now()+interval '1 day')"),/Sólo administración/);
  await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({app_metadata:{adc_role:'admin'},email:'prof.josemiguelgomez@gmail.com'})]);
  const report=(await db.query("select public.adc_activity_report(now()-interval '1 day',now()+interval '1 day') as data")).rows[0].data;
  assert.equal(report.users.length,1);assert.equal(report.users[0].accesses,2);
  assert.equal(report.users[0].active_seconds,30,'Dos pestañas en el mismo intervalo cuentan una vez');
  assert.equal(report.events[0].owner_id,a);assert.equal(report.events[0].target,'dj');
  assert.equal(report.totals.download_requested,1);
  await assert.rejects(db.query("select public.adc_activity_report(now()-interval '40 days',now())"),/hasta 31 días/);
  await db.exec('reset role;set role anon;');
  await assert.rejects(db.query('select public.adc_activity_status()'),/permission denied/i);
  await assert.rejects(db.query('select * from public.adc_activity_events'),/permission denied/i);
  await db.exec('reset role;update public.adc_activity_settings set enabled=false;set role authenticated;');
  assert.equal((await db.query('select public.adc_activity_status() as enabled')).rows[0].enabled,false);
 }finally{await db.close();}
});
