// Consulta de las mismas definiciones usadas por los recorridos docentes.
(()=>{
 const clean=s=>({id:s.id,code:s.code,label:s.label,kind:s.kind,source:s.source,note:s.note||'',normativePending:Boolean(s.normativePending)});
 window.adcAdminRouteInventory=Object.freeze({get(reason){
  const read=reason==='Enfermedad de largo tratamiento'?kind=>window.adcLongTreatment?.getDefinition?.(kind):kind=>window.adcTra01Panel?.getDefinition?.(reason,kind);
  const first=read('first');if(!Array.isArray(first)||!first.length)return null;
  return {variants:{first:first.map(clean),extension:(read('extension')||first).map(clean)}};
 }});
})();
