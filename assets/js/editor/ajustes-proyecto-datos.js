// Contrato compartido por el navegador y la herramienta de incorporación local.
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.adcProjectLayoutData=api;
})(typeof window==='object'?window:globalThis,()=>{
  const schema='adc-project-layout-v1';
  const studioAllowed={splitBox:['id','axis','ratio','layout','contentSide'],replacePdfBackground:['src'],backgroundOffset:['x','y'],relativeBox:['left','top','width','height'],labelText:['text'],placeholder:['text'],studioLock:['locked'],studioLayer:['direction','level'],studioFormat:['backgroundColor','color','fontFamily','fontSize','fontWeight','fontStyle','textAlign','borderColor','borderStyle','borderWidth','borderRadius'],theme:['primary','accent','stamp'],studioGuide:['id','axis','left','top','length'],preset:['id','variant','title','body','width'],duplicate:['id']};
  studioAllowed.homeSlides=['card','selection','edits','reviews'];
  function slideReviews(value='{}'){
    let data;try{data=JSON.parse(value);}catch{throw Error('Revisión de slides inválida.');}
    if(!data||typeof data!=='object'||Array.isArray(data)||Object.keys(data).length>500)throw Error('Revisión de slides inválida.');
    for(const [id,review] of Object.entries(data)){
      if(!/^slide-[a-f0-9]{16}$/.test(id)||!review||!['accepted','dismissed'].includes(review.decision)||!['sourceHash','claimsHash','alertsHash'].every(key=>/^[a-f0-9]{64}$/.test(review[key]||''))||!Number.isFinite(Date.parse(review.at))||Object.keys(review).some(key=>!['sourceHash','claimsHash','alertsHash','at','decision'].includes(key)))throw Error('Revisión de slide inválida.');
    }return data;
  }
  function slideEdits(value='{}'){
    let data;try{data=JSON.parse(value);}catch{throw Error('Información de slides inválida.');}
    if(!data||typeof data!=='object'||Array.isArray(data)||Object.keys(data).length>500)throw Error('Información de slides inválida.');
    const limits={headline:200,typeLine:400,detail:1000,source:2000,sourceLabel:80,start:10,end:10,calendarDate:10,scope:160};
    for(const [id,edit] of Object.entries(data)){
      if(!/^slide-[a-f0-9]{16}$/.test(id)||!edit||typeof edit!=='object'||Array.isArray(edit))throw Error('Slide editado inválido.');
      for(const [key,text] of Object.entries(edit)){
        if(!Object.hasOwn(limits,key)||typeof text!=='string'||text.length>limits[key])throw Error('Campo de slide inválido o demasiado extenso.');
        if(key==='source'&&text){let url;try{url=new URL(text);}catch{throw Error('La fuente debe ser una URL HTTPS válida.');}if(url.protocol!=='https:'||url.username||url.password)throw Error('La fuente debe ser una URL HTTPS válida.');}
        if(['start','end','calendarDate'].includes(key)&&text&&(!/^\d{4}-\d{2}-\d{2}$/.test(text)||!Number.isFinite(Date.parse(text+'T12:00:00Z'))||new Date(text+'T12:00:00Z').toISOString().slice(0,10)!==text))throw Error('Fecha de slide inválida.');
      }
      if(edit.start&&edit.end&&edit.end<edit.start)throw Error('La vigencia del slide termina antes de comenzar.');
    }
    return data;
  }
  function slideSelection(value){
    if(value==='null')return null;
    let ids;try{ids=JSON.parse(value);}catch{throw Error('Selección de slides inválida.');}
    if(!Array.isArray(ids)||ids.length>500||ids.some(id=>typeof id!=='string'||!/^slide-[a-f0-9]{16}$/.test(id))||new Set(ids).size!==ids.length)throw Error('Selección de slides inválida.');
    return ids;
  }
  const allowed={
    ...studioAllowed,
    annotation:['id','shape','title','left','top','width','height','color','strokeWidth','reverse','x1','y1','x2','y2','stroke','flip'],
    image:['id','src','alt','left','top','width','height','unit'],replaceImage:['src'],pdf:['id','src','title'],
    lineEndpoints:['x1','y1','x2','y2'],hideOriginal:[],front:['level'],documentTransform:['x','y','scale'],style:['x','y','width','height','center','background','color','strokeWidth'],text:['html'],
    reorder:['direction'],group:['destination'],split:['id','title','fold','open'],splitBox:['id','axis','ratio','layout','contentSide'],
    section:['id','title','fold','open','width','height','left','top','unit'],box:['id','title','width','height','left','top','overlay','unit'],
    button:['id','title','action','left','top','tone','width','height','overlay','unit'],bubble:['id','title','tone','popup','left','top'],dropdown:['id','title','direction'],
    fold:['open'],detailsOpen:['open'],restoreStyle:[],restoreFold:[],always:[],unfold:[],removeAdded:[],hideOLEdges:[],removeBackground:[]
  };
  const scopes={pagina:'adc-design-v50',ingreso:'adc-login-design-v1'};
  function empty(){return {schema,pages:{pagina:{editorSchema:scopes.pagina,operations:[],targets:{}},ingreso:{editorSchema:scopes.ingreso,operations:[],targets:{}}}};}
  function reference(value){return typeof value==='string'&&value.length<=2000&&(value.startsWith('project:')&&value.length>8||/^new-[a-z0-9-]+(?:\/\d+)*$/i.test(value));}
  function validate(document){
    if(!document||document.schema!==schema||!document.pages||typeof document.pages!=='object'||Array.isArray(document.pages))throw Error('No es una exportación de ajustes del proyecto ADC.');
    if(Object.keys(document).some(key=>!['schema','pages'].includes(key)))throw Error('Metadatos no admitidos.');
    for(const [scope,page] of Object.entries(document.pages)){
      if(!Object.hasOwn(scopes,scope)||page.editorSchema!==scopes[scope])throw Error('Pantalla o versión de editor incompatible.');
      if(!Array.isArray(page.operations)||page.operations.length>2000||!page.targets||typeof page.targets!=='object'||Array.isArray(page.targets))throw Error('Lista de ajustes inválida.');
      if(Object.keys(page).some(key=>!['editorSchema','operations','targets'].includes(key)))throw Error('Datos de pantalla no admitidos.');
      for(const [ref,target] of Object.entries(page.targets)){
        if(!reference(ref)||!ref.startsWith('project:')||!target||typeof target!=='object'||Array.isArray(target)||!/^[a-z][a-z0-9-]*$/.test(target.tag||''))throw Error('Referencia de elemento inválida.');
        if(Object.entries(target).some(([key,value])=>!['tag','id','name','type'].includes(key)||typeof value!=='string'||value.length>500))throw Error('Identidad del elemento inválida.');
      }
      for(const op of page.operations){
        if(!op||!Object.hasOwn(allowed,op.kind)||!reference(op.target))throw Error('Acción o destino no admitido. Exportá con el botón del proyecto.');
        if(op.kind==='homeSlides'){
          if(scope!=='pagina'||op.target!=='project:#adcInicio'||!['holiday','pay'].includes(op.card)||typeof op.selection!=='string')throw Error('Tarjeta de Inicio inválida.');
          slideSelection(op.selection);
          if(op.edits!==undefined){if(typeof op.edits!=='string')throw Error('Información de slides inválida.');slideEdits(op.edits);}
          if(op.reviews!==undefined){if(typeof op.reviews!=='string')throw Error('Revisión de slides inválida.');slideReviews(op.reviews);}
        }
        for(const [key,value] of Object.entries(op)){
          if(!['kind','target',...allowed[op.kind]].includes(key)||!['string','number','boolean'].includes(typeof value))throw Error('Propiedad no admitida en un ajuste.');
          if(typeof value==='number'&&(!Number.isFinite(value)||Math.abs(value)>5000))throw Error('Medida fuera de rango.');
          if(typeof value==='string'&&value.length>(key==='src'?7000000:30000))throw Error('Texto demasiado extenso.');
        }
        for(const ref of [op.target,...(op.destination?[op.destination]:[])]){
          if(!reference(ref)||ref.startsWith('project:')&&!Object.hasOwn(page.targets,ref))throw Error('Falta la identidad de un elemento referenciado.');
        }
        if(['image','replaceImage'].includes(op.kind)&&!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(op.src||''))throw Error('Imagen no admitida.');
        if(['image','replaceImage'].includes(op.kind)&&op.src.length>700000)throw Error('Imagen demasiado grande.');
        if(['pdf','replacePdfBackground'].includes(op.kind)&&!/^data:application\/pdf;base64,[A-Za-z0-9+/]+={0,2}$/.test(op.src||''))throw Error('PDF no admitido.');
        if(op.unit!==undefined&&op.unit!=='percent')throw Error('Unidad no admitida.');
        if(op.kind==='relativeBox'&&(![op.left,op.top,op.width,op.height].every(Number.isFinite)||op.width<=0||op.height<=0))throw Error('Geometría relativa no admitida.');
        if(op.kind==='backgroundOffset'&&(![op.x,op.y].every(Number.isFinite)||Math.abs(op.x)>10||Math.abs(op.y)>10))throw Error('Calibración fuera de rango.');
        if(op.kind==='documentTransform'&&(![op.x,op.y,op.scale].every(Number.isFinite)||op.scale<0.1||op.scale>5))throw Error('Escala de documento no admitida.');
        if(op.id&&!/^new-[a-z0-9-]+$/i.test(op.id))throw Error('Identificador de elemento creado inválido.');
        if(op.kind==='theme'&&(!/^\d{12,16}$/.test(op.stamp||'')||![op.primary,op.accent].some(Boolean)||[op.primary,op.accent].some(value=>value!==undefined&&!/^#[0-9a-f]{6}$/i.test(value))))throw Error('Tema no admitido.');
        if(op.kind==='studioGuide'&&(!op.id||!['x','y'].includes(op.axis)||![op.left,op.top,op.length].every(Number.isFinite)||op.length<24))throw Error('Guía no admitida.');
        if(op.kind==='preset'&&(!op.id||!['alert','heading','normativa'].includes(op.variant)))throw Error('Plantilla no admitida.');
        if(op.kind==='duplicate'&&!op.id)throw Error('Falta identificador de la copia.');
        if(op.kind==='splitBox'&&((op.layout!==undefined&&op.layout!=='independent')||(op.contentSide!==undefined&&!['leading','trailing'].includes(op.contentSide))||!op.id||!['horizontal','vertical'].includes(op.axis)||!Number.isFinite(op.ratio)||op.ratio<=0||op.ratio>=1))throw Error('Corte de caja no admitido.');
        if(['placeholder','labelText'].includes(op.kind)&&(typeof op.text!=='string'||op.text.length>2000))throw Error('Sugerencia no admitida.');
        if(op.kind==='studioLock'&&typeof op.locked!=='boolean')throw Error('Candado no admitido.');
        if(op.kind==='studioLayer'&&(!['front','back'].includes(op.direction)||!Number.isInteger(op.level)||op.level<0))throw Error('Capa no admitida.');
        if(op.kind==='studioFormat')for(const key of studioAllowed.studioFormat){const value=op[key];if(value===undefined)continue;
          const valid=key.endsWith('Color')||key==='color'?/^(#[0-9a-f]{6}|rgba?\([\d.,%\s]+\)|transparent)$/i.test(value):['fontSize','borderWidth','borderRadius'].includes(key)?/^\d+(\.\d+)?px$/.test(value)&&parseFloat(value)<=500:key==='fontFamily'?/^[\w\s,"'-]{1,200}$/.test(value):key==='fontWeight'?/^(normal|bold|[1-9]00)$/.test(value):key==='fontStyle'?/^(normal|italic|oblique)$/.test(value):key==='textAlign'?/^(start|end|left|right|center|justify)$/.test(value):/^(none|solid|dashed|dotted|double|groove|ridge|inset|outset)$/.test(value);
          if(typeof value!=='string'||!valid)throw Error('Formato no admitido.');
        }
      }
    }
    return document;
  }
  return Object.freeze({schema,scopes,empty,validate,slideSelection,slideEdits,slideReviews,studioAllowed:Object.freeze(studioAllowed),operationFields:Object.freeze(allowed)});
});
