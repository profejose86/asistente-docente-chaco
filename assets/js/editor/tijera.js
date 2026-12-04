// TIJ-01 pertenece exclusivamente a ADC Studio. Geometría reutilizada del prototipo.
(()=>{
 const MIN_BOX_PX=16,MAX_AXIS_ANGLE_DEG=15,MIN_SEGMENT_PX=8;
 const round4=value=>Math.round(value*10000)/10000;
  function uniqueChildId(baseId, usedIds) {
    let n = 2;
    while (usedIds.has(`${baseId}-p${n}`)) n++;
    const nextId = `${baseId}-p${n}`;
    usedIds.add(nextId);
    return nextId;
  }
  function computeCutPlan({ pageNumber = 1, pageWidth, pageHeight, pointA, pointB, boxes, minBoxPx = MIN_BOX_PX, maxAngleDeg = MAX_AXIS_ANGLE_DEG }) {
    if (!Number.isFinite(pageWidth) || !Number.isFinite(pageHeight) || pageWidth <= 0 || pageHeight <= 0 || !pointA || !pointB) {
      return { valid: false, axis: 'invalid', reason: 'invalid-geometry', affectedIds: [], invalidIds: [], message: 'Geometría de página o puntos inválida.' };
    }
    const ax = (pointA.x / 100) * pageWidth;
    const ay = (pointA.y / 100) * pageHeight;
    const bx = (pointB.x / 100) * pageWidth;
    const by = (pointB.y / 100) * pageHeight;
    const dx = bx - ax;
    const dy = by - ay;
    const lengthPx = Math.hypot(dx, dy);

    if (lengthPx < MIN_SEGMENT_PX) {
      return {
        valid: false,
        axis: 'short',
        reason: 'short',
        affectedIds: [],
        invalidIds: [],
        line: { x1: ax, y1: ay, x2: bx, y2: by },
        message: 'Marcá un punto B más separado de A para trazar el corte.'
      };
    }

    const angleH = (Math.atan2(Math.abs(dy), Math.abs(dx)) * 180) / Math.PI;
    const angleV = (Math.atan2(Math.abs(dx), Math.abs(dy)) * 180) / Math.PI;
    let axis = 'diagonal';
    if (angleH <= maxAngleDeg) axis = 'horizontal';
    else if (angleV <= maxAngleDeg) axis = 'vertical';

    if (axis === 'diagonal') {
      return {
        valid: false,
        axis: 'diagonal',
        reason: 'diagonal',
        affectedIds: [],
        invalidIds: [],
        line: { x1: ax, y1: ay, x2: bx, y2: by },
        message: 'Corte diagonal no admitido: el editor solo admite cajas rectangulares (trazá horizontal o vertical).'
      };
    }

    const cutPx = axis === 'horizontal' ? (ay + by) / 2 : (ax + bx) / 2;
    const cutPct = axis === 'horizontal' ? round4((cutPx / pageHeight) * 100) : round4((cutPx / pageWidth) * 100);
    const segMinX = Math.min(ax, bx);
    const segMaxX = Math.max(ax, bx);
    const segMinY = Math.min(ay, by);
    const segMaxY = Math.max(ay, by);
    const line =
      axis === 'horizontal'
        ? { x1: ax, y1: cutPx, x2: bx, y2: cutPx }
        : { x1: cutPx, y1: ay, x2: cutPx, y2: by };

    const affectedIds = [];
    const invalidIds = [];
    for (const box of boxes || []) {
      if (box.page !== pageNumber) continue;
      const bx1 = (box.x / 100) * pageWidth;
      const by1 = (box.y / 100) * pageHeight;
      const bx2 = ((box.x + box.w) / 100) * pageWidth;
      const by2 = ((box.y + box.h) / 100) * pageHeight;

      if (axis === 'horizontal') {
        if (cutPx > by1 + 0.5 && cutPx < by2 - 0.5 && segMaxX > bx1 + 0.5 && segMinX < bx2 - 0.5) {
          affectedIds.push(box.id);
          if (cutPx - by1 < minBoxPx || by2 - cutPx < minBoxPx) invalidIds.push(box.id);
        }
      } else if (cutPx > bx1 + 0.5 && cutPx < bx2 - 0.5 && segMaxY > by1 + 0.5 && segMinY < by2 - 0.5) {
        affectedIds.push(box.id);
        if (cutPx - bx1 < minBoxPx || bx2 - cutPx < minBoxPx) invalidIds.push(box.id);
      }
    }

    if (invalidIds.length) {
      return {
        valid: false,
        axis,
        reason: 'too-small',
        affectedIds,
        invalidIds,
        line,
        message: 'El corte generaría una caja menor al mínimo permitido (16 px). Ajustá el trazado.'
      };
    }

    if (!affectedIds.length) {
      return {
        valid: false,
        axis,
        reason: 'empty',
        affectedIds: [],
        invalidIds: [],
        line,
        message: 'El segmento A–B no atraviesa ninguna caja editable.'
      };
    }

    const usedIds = new Set((boxes || []).map(item => item.id));
    const affectedSet = new Set(affectedIds);
    const nextBoxes = [];
    for (const box of boxes || []) {
      if (!affectedSet.has(box.id)) {
        nextBoxes.push({ ...box });
        continue;
      }
      if (axis === 'horizontal') {
        const h1 = round4(cutPct - box.y);
        const splitY = round4(box.y + h1);
        const h2 = round4(box.y + box.h - splitY);
        nextBoxes.push({ ...box, h: h1 });
        nextBoxes.push({
          id: uniqueChildId(box.id, usedIds),
          page: box.page,
          x: box.x,
          y: splitY,
          w: box.w,
          h: h2,
          label: `${box.label} (parte 2)`,
          value: '',
          parentId: box.id
        });
      } else {
        const w1 = round4(cutPct - box.x);
        const splitX = round4(box.x + w1);
        const w2 = round4(box.x + box.w - splitX);
        nextBoxes.push({ ...box, w: w1 });
        nextBoxes.push({
          id: uniqueChildId(box.id, usedIds),
          page: box.page,
          x: splitX,
          y: box.y,
          w: w2,
          h: box.h,
          label: `${box.label} (parte 2)`,
          value: '',
          parentId: box.id
        });
      }
    }

    return {
      valid: true,
      axis,
      cutPct,
      affectedIds,
      invalidIds: [],
      line,
      nextBoxes,
      message: `Corte ${axis} listo sobre ${affectedIds.length} caja(s).`
    };
  }


 let api=null,active=false,gesture=null,guide=null,line=null;
 const isAvailable=()=>Boolean(api&&!api.panel.hidden&&!document.getElementById('adcDesignGear')?.hasAttribute('data-adc-locked'));
 const inViewer=target=>target instanceof Element&&Boolean(target.closest('#adcVpiMaestro'));
 const candidate=target=>{
  if(!(target instanceof Element)||window.adcStudioPolicy.isUi(target)||inViewer(target))return null;
  const node=target.closest('.adc-design-created.adc-design-section');
  if(!node||node.matches('input,textarea,select,button,a,form')||node.querySelector('input,textarea,select,button,a,form,img,canvas,svg,iframe,video,audio')||window.adcStudioPolicy.anchored(node)||window.adcStudioPolicy.locked(node))return null;
  return node;
 };
 function cancelPending(){
  const previous=gesture;gesture=null;guide?.remove();guide=null;line=null;
  try{if(previous?.node.hasPointerCapture(previous.id))previous.node.releasePointerCapture(previous.id);}catch{}
  return Boolean(previous);
 }
 function setActive(flag){cancelPending();active=Boolean(flag&&isAvailable());document.body.classList.toggle('adcTijeraActive',active);return active;}
 function contentSide(node,axis,ratio){
  const r=node.getBoundingClientRect(),cut=(axis==='horizontal'?r.top:r.left)+ratio*(axis==='horizontal'?r.height:r.width),sides=new Set();
  const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);let text;
  while((text=walker.nextNode())){
   if(!text.textContent.trim())continue;
   const range=document.createRange();range.selectNodeContents(text);
   const rects=[...range.getClientRects()].filter(b=>b.width>0&&b.height>0);
   if(!rects.length)return null;
   for(const b of rects){
    const min=axis==='horizontal'?b.top:b.left,max=axis==='horizontal'?b.bottom:b.right;
    if(b.left<r.left-1||b.top<r.top-1||b.right>r.right+1||b.bottom>r.bottom+1)return null;
    if(max<=cut-1)sides.add('leading');else if(min>=cut+1)sides.add('trailing');else return null;
   }
  }
  return sides.size>1?null:sides.values().next().value||'leading';
 }
 function planFor(g,event){
  const r=g.rect;return computeCutPlan({pageWidth:g.width,pageHeight:g.height,pageNumber:1,pointA:{x:(g.x-r.left)/r.width*100,y:(g.y-r.top)/r.height*100},pointB:{x:(event.clientX-r.left)/r.width*100,y:(event.clientY-r.top)/r.height*100},boxes:[{id:'selected',page:1,x:0,y:0,w:100,h:100,label:'Caja'}]});
 }
 function draw(event){
  if(!guide){guide=document.createElementNS('http://www.w3.org/2000/svg','svg');guide.dataset.adcStudioUi='';guide.classList.add('adc-tijera-guide');line=document.createElementNS(guide.namespaceURI,'line');line.setAttribute('stroke','#f58220');line.setAttribute('stroke-width','2.5');guide.append(line);document.body.append(guide);}
  for(const [k,v] of Object.entries({x1:gesture.x,y1:gesture.y,x2:event.clientX,y2:event.clientY}))line.setAttribute(k,v);
 }
 function attach(editorApi){api=editorApi;}
 window.addEventListener('pointerdown',event=>{
  if(!active)return;if(!isAvailable()){setActive(false);return;}
  if(event.button!==0||!event.isPrimary||window.adcStudioPolicy.isUi(event.target)||inViewer(event.target))return;
  event.preventDefault();event.stopImmediatePropagation();cancelPending();
  const node=candidate(event.target)||candidate(api.selected?.());
  if(!node){api.say('Elegí una caja creada en Ajustes, sin controles ni campos oficiales. TIJ-01 no recorta el PDF.');return;}
  const rect=node.getBoundingClientRect();
  if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom){api.say('Iniciá el arrastre dentro de la caja.');return;}
  if(!rect.width||!rect.height||!node.offsetWidth||!node.offsetHeight){api.say('La caja no tiene geometría editable disponible.');return;}
  gesture={node,rect,width:node.offsetWidth,height:node.offsetHeight,x:event.clientX,y:event.clientY,id:event.pointerId,html:node.innerHTML};
  try{node.setPointerCapture(event.pointerId);}catch{cancelPending();api.say('No se pudo capturar el puntero. Volvé a iniciar el arrastre.');return;}
  draw(event);api.say('Mantené el clic izquierdo y arrastrá. Soltá para dividir; Esc cancela.');
 },true);
 window.addEventListener('pointermove',event=>{
  if(!gesture||event.pointerId!==gesture.id)return;
  event.preventDefault();event.stopImmediatePropagation();
  if(!isAvailable()||!(event.buttons&1)){cancelPending();return;}draw(event);
 },true);
 window.addEventListener('pointerup',event=>{
  if(!gesture||event.pointerId!==gesture.id)return;
  event.preventDefault();event.stopImmediatePropagation();const g=gesture,r=g.node.getBoundingClientRect();
  if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom){cancelPending();api.say('Soltaste fuera de la caja. Corte cancelado.');return;}
  if(event.button!==0||!isAvailable()||!g.node.isConnected||!candidate(g.node)||g.html!==g.node.innerHTML||['left','top','width','height'].some(k=>Math.abs(r[k]-g.rect[k])>.5)){cancelPending();api.say('La caja cambió durante el gesto. Corte cancelado; revisala e intentá de nuevo.');return;}
  if(Math.hypot(event.clientX-g.x,event.clientY-g.y)<5){cancelPending();api.say('Arrastrá una línea más larga. No se modificó la caja.');return;}
  const plan=planFor(g,event),side=plan.valid?contentSide(g.node,plan.axis,plan.cutPct/100):null;cancelPending();
  if(!plan.valid){api.say(plan.message);return;}
  if(!side){api.say('El corte atraviesa texto o separa contenido en ambas partes. Revisión manual necesaria; no se modificó la caja.');return;}
  if(api.commit({kind:'splitBox',target:api.keyFor(g.node),id:window.adcStudioPolicy.uid(),axis:plan.axis,ratio:plan.cutPct/100,layout:'independent',contentSide:side})){api.say('Caja dividida. Seleccioná la parte sobrante y usá Eliminar. La tijera sigue activa.');}
 },true);
 for(const name of ['pointercancel','lostpointercapture'])window.addEventListener(name,event=>{if(gesture?.id===event.pointerId){cancelPending();api.say('Se interrumpió el puntero. Corte cancelado.');}},true);
 window.addEventListener('click',event=>{if(active&&isAvailable()&&!window.adcStudioPolicy.isUi(event.target)&&!inViewer(event.target)){event.preventDefault();event.stopImmediatePropagation();}},true);
 window.addEventListener('keydown',event=>{if(active&&event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();if(cancelPending())api.say('Corte cancelado. Podés iniciar otro arrastre.');else api.setTool('');}},true);
 window.addEventListener('blur',cancelPending);
 window.addEventListener('adc:account-locked',()=>setActive(false));
 window.adcEditorTijera=Object.freeze({attach,computeCutPlan,MIN_BOX_PX,MAX_AXIS_ANGLE_DEG,isAvailable,isActive:()=>active,setActive,cancelPending});

})();
