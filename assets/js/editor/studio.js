// Interfaz compartida de ADC Studio. No duplica el motor ni escribe archivos por sí sola.
(() => {
 const P=()=>window.adcStudioPolicy;
 const tips={navigate:'Cierra Studio para volver a usar la página normalmente.',undo:'Revierte la última operación visual.',redo:'Recupera la última operación deshecha.',delete:'Oculta el elemento seleccionado; Deshacer permite recuperarlo.',parent:'Selecciona el contenedor exterior del elemento.',up:'Sube el elemento en el orden de sus hermanos.',down:'Baja el elemento en el orden de sus hermanos.',group:'Agrupa la selección en una sección creada por el editor.',split:'Divide una sección a partir del punto indicado.',section:'Dibuja una nueva sección con título.',box:'Dibuja una caja de texto editable.',button:'Crea un botón visual; los botones sin acción configurada no ejecutan trámites.',dropdown:'Coloca un desplegable junto al control seleccionado.',fold:'Convierte una sección compatible en un bloque plegable.',bubble:'Agrega una burbuja explicativa junto al elemento.',background:'Abre la paleta para cambiar el fondo.',size:'Selecciona y ajusta tamaño o posición; también puedes usar la manipulación directa.', 'doc-size':'Mueve o escala el documento junto con todos sus campos.',note:'Dibuja una nota con texto libre.',rectangle:'Dibuja un recuadro de referencia.',ellipse:'Dibuja un óvalo de referencia.',line:'Dibuja una línea y ajusta el grosor y color.',erase:'Oculta elementos seleccionados mediante la goma; no elimina datos del perfil.',text:'Aplica el texto editado a la selección.',link:'Agrega un enlace seguro al texto seleccionado.',save:'Guarda un borrador visual en este navegador.',export:'Descarga el borrador completo como JSON opcional.',import:'Recupera un borrador compatible desde un archivo JSON.', 'center-area':'Centra la selección dentro de su columna.', 'center-screen':'Centra la selección respecto de la pantalla.', 'center-peer':'Elige otro bloque como referencia para centrar.', 'center-apply':'Confirma el centrado que muestran las guías.'};
 const fieldTips={'add-image':'Importa PNG, JPG o WebP de hasta 500 KB.','replace-image':'Elige una imagen existente y reemplázala conservando su espacio.','add-pdf':'Agrega un PDF de hasta 5 MB y 20 páginas como documento editable.','fit-pdf':'Ajusta el PDF añadido al ancho de su contenedor.','delete':'Oculta el elemento sin borrar el PDF oficial ni los datos docentes.','cancel':'Cancela la herramienta actual sin guardar un gesto incompleto.'};
 function attach(api){
  const {panel,say}=api;if(panel.dataset.adcStudio)return;panel.dataset.adcStudio='';document.body.classList.add('adc-studio-mounted');
  const original=[...panel.children],top=document.createElement('div');top.className='adc-studio-top';
  const title=document.createElement('strong');title.textContent='ADC Studio';top.append(title);
  const grip=document.createElement('button');grip.type='button';grip.className='adc-studio-panel-grip';grip.textContent='⠿ Mover tablero';grip.setAttribute('aria-label','Mover tablero de herramientas');grip.title='Mantené presionado para mover el tablero. Flechas: mover; Inicio: volver a la esquina.';top.prepend(grip);
  const positionKey='adc-studio-floating-'+api.scope,store=()=>window.adcUserStorage||localStorage;
  let floating=null,panelGesture=null;
  const savePosition=()=>{try{if(floating)store().setItem(positionKey,JSON.stringify(floating));else store().removeItem(positionKey);}catch{say('La posición se mantiene en esta visita; no se pudo conservar.');}};
  function fitFloating(){
   if(!floating||panel.hidden)return;
   const width=document.documentElement.clientWidth,height=document.documentElement.clientHeight;
   panel.setAttribute('data-adc-floating','');panel.style.right='auto';panel.style.bottom='auto';panel.style.maxHeight=Math.max(80,height-16)+'px';
   floating.x=Math.max(8,Math.min(floating.x,width-panel.offsetWidth-8));floating.y=Math.max(8,Math.min(floating.y,height-panel.offsetHeight-8));
   panel.style.left=floating.x+'px';panel.style.top=floating.y+'px';
  }
  try{const saved=JSON.parse(store().getItem(positionKey)||'null');if(saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.y)){floating=saved;panel.setAttribute('data-adc-floating','');}}catch{}
  grip.addEventListener('pointerdown',event=>{
   if(event.button!==0||!event.isPrimary)return;event.preventDefault();event.stopPropagation();
   const r=panel.getBoundingClientRect();panelGesture={id:event.pointerId,x:event.clientX,y:event.clientY,left:r.left,top:r.top,before:floating?{...floating}:null};
   grip.setPointerCapture(event.pointerId);grip.classList.add('is-dragging');
  });
  grip.addEventListener('pointermove',event=>{if(panelGesture?.id!==event.pointerId)return;floating={x:panelGesture.left+event.clientX-panelGesture.x,y:panelGesture.top+event.clientY-panelGesture.y};fitFloating();});
  const finish=event=>{if(panelGesture?.id!==event.pointerId)return;const previous=panelGesture;panelGesture=null;grip.classList.remove('is-dragging');if(event.type==='pointercancel'){floating=previous.before;if(!floating)panel.removeAttribute('data-adc-floating');fitFloating();}else savePosition();};
  for(const name of ['pointerup','pointercancel','lostpointercapture'])grip.addEventListener(name,finish);
  grip.addEventListener('keydown',event=>{
   if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(event.key))return;event.preventDefault();event.stopImmediatePropagation();const r=panel.getBoundingClientRect(),step=event.shiftKey?1:10;
   floating=event.key==='Home'?{x:8,y:52}:{x:(floating?.x??r.left)+(event.key==='ArrowRight'?step:event.key==='ArrowLeft'?-step:0),y:(floating?.y??r.top)+(event.key==='ArrowDown'?step:event.key==='ArrowUp'?-step:0)};fitFloating();savePosition();
  });
  window.addEventListener('resize',fitFloating);if(typeof ResizeObserver==='function')new ResizeObserver(fitFloating).observe(panel);
  new MutationObserver(fitFloating).observe(panel,{attributes:true,attributeFilter:['hidden','data-orientation']});
  window.adcEditorTijera?.attach(api);
  const tijeraButton=panel.querySelector('[data-act=split]');if(tijeraButton){tijeraButton.textContent='✂ Tijera TIJ-01';tijeraButton.title='Sostené el clic izquierdo, arrastrá y soltá sobre una caja creada en Ajustes. No corta PDF ni campos oficiales.';}
  const global=document.createElement('div');global.className='adc-studio-global';top.append(global);
  const tabs=document.createElement('div');tabs.className='adc-studio-tabs';tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Herramientas de ADC Studio');
  const content=document.createElement('div');content.className='adc-studio-content';
  const groups={organizacion:'Organización',elementos:'Elementos / Documentos',dibujo:'Dibujo / Anotaciones',proyecto:'Proyecto / Borradores',plantillas:'Plantillas'};
  const panes={},tabButtons={};
  function openTab(key){
   for(const name of Object.keys(groups)){panes[name].hidden=name!==key;tabButtons[name].setAttribute('aria-selected',String(name===key));tabButtons[name].tabIndex=name===key?0:-1;}
   panel.dataset.studioTab=key;
  }
  function button(label,title,run,parent=global){const b=document.createElement('button');b.type='button';b.textContent=label;b.title=title;b.onclick=event=>{event.stopPropagation();run(event);};parent.append(b);return b;}
  for(const [key,label] of Object.entries(groups)){
   const b=button(label,'Muestra las herramientas de '+label,()=>openTab(key),tabs);b.id='adcStudioTab-'+key;b.setAttribute('role','tab');b.setAttribute('aria-controls','adcStudioPane-'+key);tabButtons[key]=b;
   const pane=document.createElement('section');pane.id='adcStudioPane-'+key;pane.setAttribute('role','tabpanel');pane.setAttribute('aria-labelledby',b.id);panes[key]=pane;content.append(pane);
  }
  tabs.onkeydown=event=>{const keys=Object.keys(groups),current=keys.indexOf(panel.dataset.studioTab);if(!['ArrowRight','ArrowLeft','Home','End'].includes(event.key))return;event.preventDefault();event.stopPropagation();const index=event.key==='Home'?0:event.key==='End'?keys.length-1:(current+(event.key==='ArrowRight'?1:-1)+keys.length)%keys.length;openTab(keys[index]);tabButtons[keys[index]].focus();};
  panel.replaceChildren(top,tabs,content);
  const commit=original.find(node=>node.matches('[data-commit-local]'));
  const commitFeedback=original.find(node=>node.matches('[data-commit-feedback]'));
  const pushGithub=original.find(node=>node.matches('[data-push-github]'));
  const pushGithubFeedback=original.find(node=>node.matches('[data-push-github-feedback]'));
  if(commit)top.insertBefore(commit,global);
  else{const unavailable=button('Commit to local','El guardado directo sólo funciona en la página local de tu PC.',()=>{},top);unavailable.disabled=true;unavailable.dataset.studioLocalDisabled='';top.insertBefore(unavailable,global);}
  if(pushGithub)top.insertBefore(pushGithub,global);
  if(pushGithubFeedback)top.insertBefore(pushGithubFeedback,global);
  const globalActs=new Set(['navigate','undo','redo']);
  for(const node of original){
   if(node===commit||node===pushGithub||node===pushGithubFeedback)continue;
   if(node===commitFeedback){top.insertBefore(node,global);continue;}
   if(node.matches('[data-status]')){top.append(node);continue;}
   if(node.matches('br,strong'))continue;
   for(const item of [node,...node.querySelectorAll('[data-act]')])if(globalActs.has(item.dataset.act))global.append(item);
   // Retirar sólo atajos duplicados; conservar una única acción canónica.
   node.querySelectorAll('[data-element-action="resize"],[data-element-action="add-box"],[data-element-action="add-section"],[data-element-action="add-button"],[data-element-action="add-dropdown"]').forEach(item=>item.remove());
   if(globalActs.has(node.dataset.act)||!node.textContent.trim()&&!node.matches('input,div,details'))continue;
   let key='proyecto';
   if(node.matches('#adcDesignFormatting,#adcDesignPalette,fieldset')||node.querySelector('[data-act="box"],[data-act="button"],[data-act="dropdown"]'))key='elementos';
   else if(node.querySelector('[data-act="parent"],[data-act="size"],[data-act="section"]'))key='organizacion';
   else if(node.matches('label')||node.querySelector('[data-act="note"]'))key='dibujo';
   if(node.children.length||node.textContent.trim())panes[key].append(node);
  }
  function selectControl(label,values,change,parent=global){const wrap=document.createElement('label');wrap.textContent=label+' ';const select=document.createElement('select');select.setAttribute('aria-label',label);select.title=label;for(const [value,text] of values){const option=new Option(text,value);select.append(option);}select.onchange=()=>change(select.value);wrap.append(select);parent.append(wrap);return select;}
  const layout=selectControl('Panel',[['vertical','Vertical'],['horizontal','Horizontal']],value=>{panel.dataset.orientation=value;try{sessionStorage.setItem('adc-studio-orientation',value);}catch{}window.dispatchEvent(new Event('resize'));});
  try{layout.value=sessionStorage.getItem('adc-studio-orientation')||'vertical';}catch{}panel.dataset.orientation=layout.value;
  const device=selectControl('Vista',[['actual','Actual'],['desktop','Escritorio'],['tablet','Tablet'],['phone','Celular']],value=>{if(value!=='actual')preview(value);});
  const units=selectControl('Unidades',[['cm','cm'],['px','px']],()=>{updateBadge();window.dispatchEvent(new Event('adc:studio-units'));});
  const direct=document.createElement('label');direct.innerHTML='<input type="checkbox" checked> Edición directa';direct.querySelector('input').title='Activa la selección, arrastre y ocho tiradores al pasar el mouse, sin elegir una herramienta.';global.append(direct);
  const snap=document.createElement('label');snap.innerHTML='<input id="adcStudioSnap" type="checkbox" checked> Imantar';global.append(snap);snap.title='Alinea suavemente a bloques y guías. Shift o Alt desactiva el imán durante el gesto.';
  snap.querySelector('input').title=snap.title;
  layout.title='Alterna entre panel vertical compacto y horizontal extendido.';device.title='Simula el diseño actual en un viewport de escritorio, tablet o celular sin ejecutar trámites.';units.title='Alterna píxeles CSS y centímetros CSS: 96 px equivalen a 2,54 cm.';
  function tooltip(root){for(const control of root.querySelectorAll('button,input,select')){
   if(control.title)continue;
   const byId={adcDevRules:'Muestra u oculta las reglas movibles y sus guías.',adcKeepNotes:'Mantiene las anotaciones visibles al cerrar el panel.',adcAnnotationWidth:'Ajusta el grosor del trazo seleccionado en píxeles.',adcStroke:'Define el grosor de las próximas anotaciones en píxeles.',adcAnnotationColor:'Elige el color de la anotación.',adcDesignFont:'Cambia la fuente del texto seleccionado.',adcDesignSize:'Cambia el tamaño del texto seleccionado.',adcDesignColor:'Cambia el color de la letra.',adcDesignMark:'Resalta el texto con el color elegido.',adcDesignImport:'Carga un borrador visual JSON compatible.'};
   control.title=byId[control.id]||tips[control.dataset.act]||fieldTips[control.dataset.elementAction]||(control.dataset.format?'Aplica el formato '+control.dataset.format+' al texto seleccionado.':control.hasAttribute('data-commit-local')?'Escribe el diseño en archivos locales, con respaldo; no hace git commit ni push.':control.hasAttribute('data-project-export')?'Descarga ajustes con referencias estables para incorporarlos al proyecto.':'Acción: '+(control.textContent.trim()||control.getAttribute('aria-label')||control.type)+'.');
  }}
  tooltip(panel);openTab('organizacion');
  // El motor de formato decide qué puede editarse; la solapa se abre al solicitar texto.
  // Controles añadidos después por la carga asíncrona del proyecto van a su solapa.
  const observe=new MutationObserver(()=>{for(const node of [...panel.children])if(![top,tabs,content].includes(node))panes.proyecto.append(node);tooltip(panel);});observe.observe(panel,{childList:true});
  const themeBox=document.createElement('fieldset');themeBox.innerHTML='<legend>Identidad institucional</legend><p>Colores maestros; no cambian la plantilla PDF oficial.</p>';
  for(const [key,label,initial] of [['primary','Azul institucional','#2453a3'],['accent','Acento institucional','#d9822b']]){
   const wrap=document.createElement('label');wrap.textContent=label+' ';const input=document.createElement('input');input.type='color';input.value=initial;input.title='Modifica '+label.toLowerCase()+' en toda la interfaz al guardar el tema.';input.dataset.studioTheme=key;wrap.append(input);themeBox.append(wrap);
  }
  function syncTheme(){for(const [key,fallback] of [['primary','#2453a3'],['accent','#d9822b']])themeBox.querySelector('[data-studio-theme='+key+']').value=document.documentElement.style.getPropertyValue('--adc-brand-'+key)||fallback;}
  window.addEventListener('adc:studio-theme',syncTheme);syncTheme();
  const host=()=>document.getElementById(api.scope==='ingreso'?'adcLoginCanvas':'profile');
  button('Aplicar colores','Aplica los colores institucionales como una operación reversible y guardable.',()=>{api.commit({kind:'theme',target:api.keyFor(host()),primary:themeBox.querySelector('[data-studio-theme=primary]').value,accent:themeBox.querySelector('[data-studio-theme=accent]').value,stamp:String(Date.now())});},themeBox);panes.proyecto.prepend(themeBox);
  const presets=[['alert','Aviso al docente','Verificá la información antes de presentar el trámite.'],['heading','Encabezado de sección','Organizá aquí los datos del trámite.'],['normativa','Referencia normativa','Completá la norma y su fuente oficial; no se incorpora normativa inventada.']];
  const presetsHelp=document.createElement('p');presetsHelp.textContent='Insertá un bloque, luego editá su texto o posición. No modifica requisitos del trámite.';panes.plantillas.append(presetsHelp);
  for(const [variant,title,body] of presets)button(title,'Inserta '+title.toLowerCase()+' en la sección visible seleccionada.',()=>{
   const selected=api.selected(),candidate=selected?.closest('section,article,main,div');
   const target=candidate&&!P().isUi(candidate)&&candidate.getClientRects().length?candidate:api.scope==='ingreso'?host():[...document.querySelectorAll('#profile,#tramites,#license,#dj,#dj02,#adcOfficialForm,#adcOL,#adcSC01,#adcBD02')].find(node=>node.getClientRects().length);
   if(!target){say('Abrí una sección antes de insertar la plantilla.');return;}
   const id=P().uid();if(api.commit({kind:'preset',target:api.keyFor(target),id,variant,title,body})){api.select(api.resolve(id));say('Plantilla insertada. Podés editar sus textos y moverla.');}
  },panes.plantillas);
  const history=document.createElement('details');history.className='adc-studio-history';history.innerHTML='<summary title="Ver las últimas acciones y volver al estado elegido.">Historial / Time travel</summary><div></div>';top.append(history);
  let historySignature='';
  const labels={placeholder:'Texto de sugerencia',studioLock:'Candado individual',studioLayer:'Orden de capas',studioFormat:'Formato visual',style:'Movimiento / tamaño / estilo',text:'Edición de texto',front:'Cambio de capa',preset:'Plantilla pedagógica',studioGuide:'Guía de referencia',theme:'Colores institucionales',duplicate:'Duplicación',hideOriginal:'Elemento ocultado',annotation:'Anotación',documentTransform:'Documento movido / escalado'};
  function updateHistory(){
   if(!api.history)return;const {operations,redo}=api.history(),all=[...operations,...redo.slice().reverse()],signature=operations.length+':'+all.length+':'+all.slice(-1).map(op=>op.kind+op.target);if(signature===historySignature)return;historySignature=signature;
   const list=history.querySelector('div');list.replaceChildren();const floor=api.baseline.length;
   button('Estado inicial de esta distribución','Vuelve al estado anterior a los ajustes adicionales, conservando la distribución base.',()=>travel(floor),list);
   all.slice(Math.max(floor,all.length-20)).forEach((op,index)=>{
    const count=Math.max(floor,all.length-20)+index+1;
    const b=button(count+'. '+(labels[op.kind]||op.kind)+(count===operations.length?' · actual':''),'Vuelve al estado después de esta acción; podés avanzar de nuevo con Rehacer.',()=>travel(count),list);b.dataset.historyCount=count;
   });
  }
  function travel(count){const {operations,redo}=api.history();if(count<api.baseline.length||count>operations.length+redo.length)return;const direction=count<operations.length?'undo':'redo';for(let i=0;i<Math.abs(count-operations.length);i++)panel.querySelector('[data-act='+direction+']').click();updateHistory();}
  panel.addEventListener('click',()=>queueMicrotask(()=>{updateHistory();updateBadge();}));
  window.addEventListener('adc:studio-change',()=>{updateHistory();updateBadge();});
  const badge=document.createElement('aside');badge.id='adcStudioInspector';badge.dataset.adcStudioUi='';badge.hidden=true;
  const measures=document.createElement('output');badge.append(measures);
  const measureHelp=document.createElement('span');measureHelp.dataset.studioMeasureHelp='';measureHelp.setAttribute('role','status');badge.append(measureHelp);
  const positionFields={},pendingMeasures=new Set();let measureUnit=units.value;
  for(const key of ['x','y','width','height']){const label=document.createElement('label');label.textContent=({x:'X',y:'Y',width:'Ancho',height:'Alto'})[key];const input=document.createElement('input');input.type='text';input.inputMode='decimal';input.dataset.studioMeasure=key;input.addEventListener('focus',()=>input.select());input.title='Ajusta '+label.textContent.toLowerCase()+' en las unidades elegidas.';input.setAttribute('aria-label','Inspector '+key);label.append(input);badge.append(label);positionFields[key]=input;input.oninput=()=>{pendingMeasures.add(key);input.setCustomValidity('');acceptMeasures.disabled=false;};}
  const acceptMeasures=button('Aceptar','Aplica juntos los cambios de X, Y, Ancho y Alto. Deshacer revierte la operaci\u00f3n.',applyMeasures,badge);acceptMeasures.dataset.studioAcceptMeasures='';acceptMeasures.disabled=true;
  let copiedFormat=null,badgeTarget=null,dismissedTarget=null;
  button('×','Oculta el inspector para seleccionar elementos que estén debajo; reaparece al cambiar la selección.',()=>{dismissedTarget=api.selected();badge.hidden=true;},badge).dataset.studioDismiss='';
  const formatKeys=window.adcProjectLayoutData.studioAllowed.studioFormat;
  const palette=document.createElement('details');palette.dataset.studioPalette='';const paletteTitle=document.createElement('summary');paletteTitle.textContent='Colores';paletteTitle.title='Paleta institucional para fondo, borde y texto';palette.append(paletteTitle);badge.append(palette);
  const paintTarget=selectControl('Pintar',[['backgroundColor','Fondo'],['borderColor','Borde'],['color','Texto']],()=>{},palette);
  function paintColor(value){const n=api.selected();if(!n)return;const op={kind:'studioFormat',target:api.keyFor(n),[paintTarget.value]:value};if(paintTarget.value==='borderColor'){op.borderStyle='solid';op.borderWidth=getComputedStyle(n).borderWidth==='0px'?'1px':getComputedStyle(n).borderWidth;}api.commit(op);updateBadge();}
  for(const [label,value] of [['Azul ADC','#2453a3'],['Cian','#23b5d3'],['Naranja','#d9822b'],['Gris','#e5e7eb'],['Negro','#000000']]){const swatch=button(label,'Aplicar '+label.toLowerCase()+' al destino elegido',()=>paintColor(value),palette);swatch.style.borderBottom='5px solid '+value;swatch.dataset.studioSwatch=value;}
  const badgeColor=document.createElement('input');badgeColor.type='color';badgeColor.title='Elegir otro color para fondo, borde o texto';badgeColor.setAttribute('aria-label','Color del elemento');badgeColor.onchange=()=>paintColor(badgeColor.value);palette.append(badgeColor);
  function layer(direction){const n=api.selected();if(!n)return;const siblings=[...n.parentElement.children].filter(item=>!P().isUi(item));const levels=siblings.map(item=>parseInt(getComputedStyle(item).zIndex)||0);const level=direction==='front'?Math.min(5000,Math.max(500,...levels)+1):Math.max(0,Math.min(...levels)-1);api.commit({kind:'studioLayer',target:api.keyFor(n),direction,level});updateBadge();}
  const frontButton=button('Al frente','Traer al frente dentro del contenedor; conserva IDs y enlaces de datos.',()=>layer('front'),badge);frontButton.dataset.studioLayer='front';
  const backButton=button('Al fondo','Llevar al fondo dentro del contenedor; conserva IDs y enlaces de datos.',()=>layer('back'),badge);backButton.dataset.studioLayer='back';
  const lockButton=button('Bloquear','Impide mover, deformar o editar esta caja hasta desbloquearla.',()=>{const n=api.selected();if(n)api.commit({kind:'studioLock',target:api.keyFor(n),locked:!n.hasAttribute('data-adc-studio-locked')});updateBadge();},badge);lockButton.dataset.studioLock='';
  button('Copiar estilo','Copia colores, fuente y bordes. No copia datos, medidas, IDs ni acciones.',()=>{const n=api.selected();if(!n)return;const computed=getComputedStyle(n);copiedFormat=Object.fromEntries(formatKeys.map(key=>[key,computed[key]]));say('Estilo copiado. Seleccioná otra caja y pulsá Pegar estilo.');updateBadge();},badge).dataset.studioCopyStyle='';
  const pasteStyle=button('Pegar estilo','Aplica el estilo copiado a la selecci\u00f3n; Deshacer revierte el cambio.',()=>{const n=api.selected();if(n&&copiedFormat)api.commit({kind:'studioFormat',target:api.keyFor(n),...copiedFormat});updateBadge();},badge);pasteStyle.dataset.studioPasteStyle='';
  button('Texto','Edita este texto directamente en la página. Enter o clic afuera aplica; Esc cancela.',()=>{if(!window.adcStudioText.begin(api.selected()))say('Seleccioná un texto sin campos ni controles internos.');},badge);
  const duplicateButton=button('Duplicar','Crea una copia visual con sus clases y estilos, sin copiar acciones de trámites. Atajo: Ctrl+D.',duplicateSelection,badge);duplicateButton.dataset.studioDuplicate='';
  function duplicateSelection(){
   window.adcStudioText.finish();const node=api.selected();
   if(!P().canDuplicate(node)){say('No se duplican formularios, campos de datos ni contenedores protegidos.');return;}
   const id=P().uid();if(api.commit({kind:'duplicate',target:api.keyFor(node),id})){api.select(api.resolve(id));say('Copia creada y seleccionada. Conserva clases y estilos; los botones copiados no ejecutan trámites.');}
  }
  document.body.append(badge);
  window.addEventListener('contextmenu',()=>{
   const menu=document.getElementById('adcDesignContext');if(!menu||menu.hidden||panel.hidden)return;
   button('Traer al frente','Cambia la capa dentro del contenedor actual.',()=>{layer('front');menu.hidden=true;},menu);
   button('Llevar al fondo','Cambia la capa dentro del contenedor actual.',()=>{layer('back');menu.hidden=true;},menu);
  });
  const factor=node=>{const r=node.getBoundingClientRect();return {x:r.width/(node.offsetWidth||r.width)||1,y:r.height/(node.offsetHeight||r.height)||1};};
  function updateBadge(){
   const n=api.selected();if(dismissedTarget&&dismissedTarget!==n)dismissedTarget=null;if(panel.hidden||dismissedTarget===n||!['','size'].includes(api.tool())||window.adcStudioText?.isEditing()||!n?.isConnected||!n.getClientRects().length){badge.hidden=true;return;}
   if(badgeTarget!==n||measureUnit!==units.value){pendingMeasures.clear();measureUnit=units.value;for(const input of Object.values(positionFields))input.setCustomValidity('');palette.open=false;badgeTarget=n;}
   const r=n.getBoundingClientRect(),unit=units.value,conversion=unit==='cm'?P().pxPerCm:1;badge.hidden=false;
   const locked=P().locked(n);duplicateButton.disabled=locked||!P().canDuplicate(n);pasteStyle.disabled=locked||!copiedFormat;frontButton.disabled=backButton.disabled=locked||P().anchored(n);lockButton.textContent=n.hasAttribute('data-adc-studio-locked')?'🔓 Desbloquear':'🔒 Bloquear';lockButton.setAttribute('aria-pressed',String(n.hasAttribute('data-adc-studio-locked')));badge.dataset.locked=String(locked);
   measures.textContent=(P().anchored(n)?'🔒 Estructura protegida · ':'')+(r.width/conversion).toFixed(2)+' × '+(r.height/conversion).toFixed(2)+' '+unit;
   const values={x:r.left+scrollX,y:r.top+scrollY,width:r.width,height:r.height};for(const [key,input] of Object.entries(positionFields)){if(!pendingMeasures.has(key)&&document.activeElement!==input)input.value=(values[key]/conversion).toFixed(2);input.disabled=P().anchored(n)||P().locked(n);}
   acceptMeasures.disabled=!pendingMeasures.size||P().anchored(n)||locked;
   measureHelp.textContent=P().anchored(n)?'Esta estructura est\u00e1 protegida; sus medidas no se pueden editar.':locked?'Caja bloqueada. Puls\u00e1 Desbloquear para editar sus medidas.':'Edit\u00e1 los valores y puls\u00e1 Aceptar. Pod\u00e9s usar coma o punto decimal.';
   const anchor=(n.closest('.adc-interactive-card,.adc-design-created')||n).getBoundingClientRect(),area=panel.getBoundingClientRect(),w=badge.offsetWidth,h=badge.offsetHeight;
   const candidates=[[anchor.left,anchor.top-h-8],[anchor.left,anchor.bottom+8],[anchor.right+8,anchor.top],[anchor.left-w-8,anchor.top]].map(([x,y])=>{const left=Math.max(8,Math.min(innerWidth-w-8,x)),top=Math.max(8,Math.min(innerHeight-h-8,y));return {left,top,right:left+w,bottom:top+h};});
   const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
   const scan=[];for(let y=8;y+h<=innerHeight-8;y+=32)for(let x=8;x+w<=innerWidth-8;x+=32)scan.push({left:x,top:y,right:x+w,bottom:y+h});
   const position=candidates.find(box=>!overlaps(box,anchor)&&!overlaps(box,area))||scan.find(box=>!overlaps(box,anchor)&&!overlaps(box,area))||scan.find(box=>!overlaps(box,area))||candidates[0];
   badge.style.left=position.left+'px';badge.style.top=position.top+'px';
  }
  function applyMeasures(){
   const n=api.selected();if(!n?.isConnected||n!==badgeTarget||P().anchored(n)||P().locked(n)||!pendingMeasures.size)return;
   const r=n.getBoundingClientRect(),scale=factor(n),conversion=units.value==='cm'?P().pxPerCm:1,op={kind:'style',target:api.keyFor(n),space:'local'};
   for(const key of pendingMeasures){
    const input=positionFields[key],raw=input.value.trim(),value=/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(raw)?Number(raw.replace(',','.')):NaN;
    input.setCustomValidity('');
    if(!Number.isFinite(value)||(['width','height'].includes(key)&&value*conversion/scale[key==='width'?'x':'y']<(n.matches('.adc-studio-guide')?1:24))){input.setCustomValidity('Ingresá un número válido. Ancho y Alto deben respetar el tamaño mínimo de la caja.');input.reportValidity();return;}
    const pixels=value*conversion;
    if(key==='x'||key==='y'){op.x??=0;op.y??=0;op[key]=key==='x'?(pixels-r.left-scrollX)/scale.x:(pixels-r.top-scrollY)/scale.y;}else op[key]=pixels/scale[key==='width'?'x':'y'];
   }
   if(api.commit(op)){pendingMeasures.clear();updateBadge();say('Posición y tamaño aplicados. Podés revertirlos con Deshacer.');}
  }
  function preview(kind){
   const width={desktop:1280,tablet:820,phone:390}[kind];
   const source=document.body.cloneNode(true);
   const canvases=[...document.body.querySelectorAll('canvas')];
   for(const [index,canvas] of [...source.querySelectorAll('canvas')].entries()){
    try{const image=document.createElement('img');image.src=canvases[index].toDataURL('image/png');image.alt='Vista del documento';for(const name of ['class','style','width','height'])if(canvas.hasAttribute(name))image.setAttribute(name,canvas.getAttribute(name));canvas.replaceWith(image);}catch{canvas.setAttribute('aria-label','Este lienzo no pudo copiarse a la vista previa.');}
   }
   const originals=[...document.body.querySelectorAll('input,textarea,select')],clones=[...source.querySelectorAll('input,textarea,select')];
   // IDs estables permiten copiar valores de vista sin escribir borradores.
   for(const [index,clone] of clones.entries()){const original=originals[index];if(!original)continue;if(original.type==='password'||/password/i.test(original.name+' '+original.id+' '+original.autocomplete)){clone.removeAttribute('value');clone.value='';clone.type='password';continue;}if(clone.tagName==='TEXTAREA')clone.textContent=original.value;else if(clone.tagName==='SELECT')[...clone.options].forEach((option,i)=>option.selected=original.options[i]?.selected);else{clone.setAttribute('value',original.value);clone.toggleAttribute('checked',original.checked);}}
   source.querySelectorAll('script,#adcDesignPanel,#adcDesignGear,#adcDesignMarks,#adcDevRulers,#adcDocumentSelection,#adcDesignContext,[data-adc-studio-ui]').forEach(node=>node.remove());
   for(const node of source.querySelectorAll('*'))for(const attr of [...node.attributes])if(attr.name.startsWith('on'))node.removeAttribute(attr.name);
   source.classList.remove('adcDesignActive','adcDesignSizing','adcDesignMoving','adcEraser');
   const modal=document.createElement('dialog');modal.dataset.adcStudioUi='';modal.className='adc-studio-device';const label=document.createElement('p');label.textContent=kind+' · '+width+' px · Vista del diseño actual. Los trámites no se ejecutan aquí.';modal.append(label);
   const closePreview=()=>{modal.close();modal.remove();device.value='actual';};button('Cerrar vista','Vuelve al editor sin modificar el diseño.',closePreview,modal);modal.addEventListener('cancel',event=>{event.preventDefault();closePreview();});
   const scroller=document.createElement('div'),iframe=document.createElement('iframe');scroller.className='adc-studio-device-scroll';iframe.title='Simulación '+kind;iframe.setAttribute('sandbox','');iframe.style.width=width+'px';iframe.style.height='70vh';
   const head=[...document.head.querySelectorAll('link[rel=stylesheet],style')].map(node=>node.outerHTML).join('');
   iframe.srcdoc='<!doctype html><html lang="es" data-theme="'+document.documentElement.dataset.theme+'" style="'+document.documentElement.style.cssText.replaceAll('"','&quot;')+'"'+(document.documentElement.hasAttribute('data-adc-brand-theme')?' data-adc-brand-theme':'')+'><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base href="'+location.href.replaceAll('"','&quot;')+'">'+head+'</head>'+source.outerHTML+'</html>';
   scroller.append(iframe);modal.append(scroller);document.body.append(modal);modal.showModal();
  }
  const ui={openTab,button,units:()=>units.value,active:()=>!panel.hidden,direct:()=>direct.querySelector('input').checked,snap:()=>snap.querySelector('input').checked,updateBadge,factor,host,duplicate:duplicateSelection};
  palette.addEventListener('toggle',updateBadge);
  window.adcStudioText.attach(api,ui);window.adcStudioDirect?.attach(api,ui);window.adcStudioGuides?.attach(api,ui);
  window.addEventListener('adc:studio-selection',updateBadge);window.addEventListener('scroll',updateBadge,true);window.addEventListener('resize',updateBadge);
  window.addEventListener('adc:studio-text-start',updateBadge);window.addEventListener('adc:studio-text-end',updateBadge);
  new MutationObserver(()=>{updateBadge();updateHistory();}).observe(panel,{attributes:true,attributeFilter:['hidden']});
  updateHistory();tooltip(panel);
 }
  window.adcStudio=Object.freeze({attach,freeMode:()=>document.getElementById('adcStudioSnap')?.checked===false});
})();
