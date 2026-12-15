// Borradores locales por cuenta y guardado administrativo remoto con CAS.
(()=>{
 const key=id=>'adc_admin_license_note_v1:'+id;
 function storage(owner){const store=window.adcUserStorage;if(!store||store.scope()!==owner)throw Error('Verificá la cuenta antes de guardar.');return store;}
 function read(owner,id){const raw=storage(owner).getItem(key(id));if(!raw)return null;const note=JSON.parse(raw);if(note.version!==1||typeof note.body!=='string'||!Number.isSafeInteger(note.revision))throw Error('El respaldo local no es compatible.');return note;}
 function draft(owner,id,note){const store=storage(owner),raw=JSON.stringify({version:1,...note});store.setItem(key(id),raw);if(store.getItem(key(id))!==raw)throw Error('No se confirmó el respaldo local.');return note;}
 window.adcAdminNotes=Object.freeze({read,draft,
  async load(owner,id,isCurrent=()=>true){
   const remote=await window.adcAuth.adminNotes.get(owner,id);
   if(!isCurrent())throw Error('La vista cambió.');
   storage(owner);
   const local=read(owner,id);
   if(local&&local.revision>remote.revision)return {note:local,remote,conflict:Boolean(local.pending)};
   if(local?.pending&&local.body!==remote.body)return {note:local,remote,conflict:local.revision!==remote.revision};
   const note={body:remote.body,revision:remote.revision,updatedAt:remote.updatedAt,pending:false};draft(owner,id,note);return {note,remote,conflict:false};
  },
  async save(owner,id,note){
   storage(owner);const written=await window.adcAuth.adminNotes.put(owner,id,note.body,note.revision);
   storage(owner);const verified=await window.adcAuth.adminNotes.get(owner,id);storage(owner);
   if(verified.revision!==written.revision||verified.body!==note.body)throw Error('El servidor cambió durante la verificación. Revisá la versión remota.');
   const current=read(owner,id);if(current?.body!==note.body||current?.revision!==note.revision)throw Error('Hay cambios locales nuevos. Conservá el texto y volvé a revisar.');
   const result={body:verified.body,revision:verified.revision,updatedAt:verified.updatedAt,pending:false};draft(owner,id,result);return result;
  }
 });
})();
