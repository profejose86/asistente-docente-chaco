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


 let api=null,active=false,pointA=null,guide=null;
 const isAvailable=()=>Boolean(api&&!api.panel.hidden&&!document.getElementById('adcDesignGear')?.hasAttribute('data-adc-locked'));
 const inViewer=target=>target instanceof Element&&Boolean(target.closest('#adcVpiMaestro'));
 const candidate=target=>{
  if(!(target instanceof Element)||window.adcStudioPolicy.isUi(target)||target.closest('#adcVpiMaestro'))return null;
  const node=target.closest('.adc-design-created.adc-design-section');
  if(!node||node.matches('input,textarea,select,button,a,form')||node.querySelector('input,textarea,select,button,a,form')||window.adcStudioPolicy.anchored(node)||window.adcStudioPolicy.locked(node))return null;
  return node;
 };
 function cancelPending(){const had=!!pointA;pointA=null;guide?.remove();guide=null;return had;}
 function setActive(flag){active=Boolean(flag&&isAvailable());if(!active)cancelPending();document.body.classList.toggle('adcTijeraActive',active);return active;}
 function planFor(node,event){
  const r=node.getBoundingClientRect();return computeCutPlan({pageWidth:r.width,pageHeight:r.height,pageNumber:1,pointA:{x:(pointA.x-r.left)/r.width*100,y:(pointA.y-r.top)/r.height*100},pointB:{x:(event.clientX-r.left)/r.width*100,y:(event.clientY-r.top)/r.height*100},boxes:[{id:'selected',page:1,x:0,y:0,w:100,h:100,label:'Caja'}]});
 }
 function draw(event){
  guide?.remove();guide=document.createElementNS('http://www.w3.org/2000/svg','svg');guide.dataset.adcStudioUi='';guide.classList.add('adc-tijera-guide');
  const line=document.createElementNS(guide.namespaceURI,'line');for(const [k,v] of Object.entries({x1:pointA.x,y1:pointA.y,x2:event.clientX,y2:event.clientY,stroke:planFor(pointA.node,event).valid?'#28c44c':'#dc5939','stroke-width':2}))line.setAttribute(k,v);guide.append(line);document.body.append(guide);
 }
 function attach(editorApi){api=editorApi;}
 window.addEventListener('pointerdown',event=>{
  if(!active)return;if(!isAvailable()){setActive(false);return;}
  if(event.button!==0||window.adcStudioPolicy.isUi(event.target))return;
  if(inViewer(event.target)){cancelPending();return;}
  event.preventDefault();event.stopImmediatePropagation();
  const node=candidate(event.target);
  if(!node){cancelPending();api.say('TIJ-01 corta cajas creadas en Ajustes, sin controles ni campos oficiales. Elegí una caja editable.');return;}
  if(!pointA){pointA={node,x:event.clientX,y:event.clientY};api.say('Punto A fijado. Mové el cursor y hacé clic en B en la misma caja. Esc cancela.');return;}
  if(pointA.node!==node){cancelPending();api.say('Los puntos A y B deben pertenecer a la misma caja.');return;}
  const plan=planFor(node,event);cancelPending();if(!plan.valid){api.say(plan.message);return;}
  if(api.commit({kind:'splitBox',target:api.keyFor(node),id:window.adcStudioPolicy.uid(),axis:plan.axis,ratio:plan.cutPct/100})){api.say('Corte aplicado. El contenido se conserva en la primera parte; la segunda queda vacía. Podés deshacerlo con el historial de Studio.');}
 },true);
 window.addEventListener('pointermove',event=>{if(!active||!pointA||!isAvailable())return;if(inViewer(event.target)){cancelPending();return;}draw(event);},true);
 window.addEventListener('click',event=>{if(active&&isAvailable()&&!window.adcStudioPolicy.isUi(event.target)&&!inViewer(event.target)){event.preventDefault();event.stopImmediatePropagation();}},true);
 window.addEventListener('keydown',event=>{if(active&&event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();if(cancelPending())api.say('Corte pendiente cancelado. Esc otra vez para salir.');else api.setTool('');}},true);
 window.addEventListener('adc:account-locked',()=>setActive(false));
 window.adcEditorTijera=Object.freeze({attach,computeCutPlan,MIN_BOX_PX,MAX_AXIS_ANGLE_DEG,isAvailable,isActive:()=>active,setActive,cancelPending});
})();