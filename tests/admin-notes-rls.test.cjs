const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {PGlite}=require('@electric-sql/pglite');
test('Observaciones admin: autorización en servidor, CAS, historial y aislamiento',async()=>{
 const db=new PGlite(),a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222';
 try{
  await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);insert into auth.users values('${a}'),('${b}');create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;grant usage on schema public,auth to authenticated,anon;`);
  await db.exec(fs.readFileSync(path.join(__dirname,'../supabase/migrations/202612150001_adc_admin_notes.sql'),'utf8'));
  await db.exec(`set role authenticated;select set_config('request.jwt.claim.sub','${a}',false);`);
  const read=()=>db.query("select public.adc_admin_notes_get('ADM-LIC-001') as note"),put=(text,revision)=>db.query("select public.adc_admin_notes_put('ADM-LIC-001',$1,$2) as note",[text,revision]);
  await assert.rejects(read(),/Sólo administración/);
  await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({user_metadata:{adc_role:'admin'},email:'prof.josemiguelgomez@gmail.com'})]);await assert.rejects(put('fraude',0),/Sólo administración/);
  await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({app_metadata:{adc_role:'admin'},email:'otro@example.test'})]);await assert.rejects(read(),/Sólo administración/);
  await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({app_metadata:{adc_role:'admin'},email:'prof.josemiguelgomez@gmail.com'})]);
  assert.equal((await read()).rows[0].note.revision,0);assert.equal((await put('Primera',0)).rows[0].note.revision,1);
  await assert.rejects(put('Otra pestaña',0),/Otra sesión/);assert.equal((await put('Segunda',1)).rows[0].note.revision,2);
  await assert.rejects(put('Desactualizada',1),/Otra sesión/);const note=(await read()).rows[0].note;assert.equal(note.body,'Segunda');assert.equal(note.history[0].body,'Primera');
  await assert.rejects(put('x'.repeat(20001),2),/inválida/);await assert.rejects(db.query("select public.adc_admin_notes_get('../otro')"),/inválido/);
  await assert.rejects(db.query('select * from public.adc_admin_notes'),/permission denied/);await assert.rejects(db.query('select * from public.adc_admin_notes_history'),/permission denied/);
  await db.exec(`select set_config('request.jwt.claim.sub','${b}',false);`);assert.equal((await read()).rows[0].note.revision,0);
  await db.exec('reset role;set role anon;');await assert.rejects(read(),/permission denied/);await assert.rejects(put('anónimo',0),/permission denied/);
 }finally{await db.close();}
});
