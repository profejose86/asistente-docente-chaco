(() => {
 function attach(api,ui){
  const root=document.createElement('div');root.id='adcStudioRulers';root.dataset.adcStudioUi='';document.getElementById('adcDevRulers').replaceChildren(root);
  let drag=null;const compact=innerWidth<700;
  const pxPerCm=()=>window.adcStudioPolicy?.pxPerCm||(96/2.54);
  const toCm=px=>(px/pxPerCm()).toFixed(2);
  const states={x:{left:compact?36:460,top:compact?innerHeight-56:90,length:Math.max(80,Math.min(500,innerWidth-(compact?80:500)))},y:{left:innerWidth-38,top:compact?innerHeight*.76:130,length:Math.min(400,innerHeight*(compact?.18:.6))}},rulers={};
  const guidePreview=document.createElement('div');guidePreview.className='adc-studio-guide-preview';guidePreview.hidden=true;
  const guideMeasure=document.createElement('output');guideMeasure.className='adc-studio-ruler-measure is-moving';guideMeasure.dataset.rulerGuideMeasure='';guideMeasure.hidden=true;guideMeasure.setAttribute('aria-live','polite');
  root.append(guidePreview,guideMeasure);
  function hideGuidePreview(){guidePreview.hidden=true;guideMeasure.hidden=true;}
  function updateGuidePreview(event){
   if(!drag||drag.kind!=='guide'){hideGuidePreview();return;}
   const axis=drag.axis,state=states[axis],isX=axis==='x';
   guidePreview.hidden=false;guidePreview.dataset.axis=isX?'y':'x';
   if(isX){
    Object.assign(guidePreview.style,{left:state.left+'px',top:event.clientY+'px',width:state.length+'px',height:'1px'});
   }else{
    Object.assign(guidePreview.style,{left:event.clientX+'px',top:state.top+'px',width:'1px',height:state.length+'px'});
   }
   const delta=isX?Math.abs(event.clientY-(state.top+(axis==='x'?12:0))):Math.abs(event.clientX-(state.left+12));
   const pos=isX?event.clientY+scrollY:event.clientX+scrollX;
   guideMeasure.hidden=false;
   guideMeasure.textContent=`${toCm(delta)} cm (${isX?'Y':'X'} ${toCm(pos)} cm)`;
   guideMeasure.style.left=Math.max(8,Math.min(innerWidth-150,(isX?state.left+state.length+8:event.clientX+12)))+'px';
   guideMeasure.style.top=Math.max(8,Math.min(innerHeight-34,(isX?event.clientY-12:state.top+state.length+8)))+'px';
  }
  function render(){
   const visible=ui.active()&&document.getElementById('adcDevRules').checked;root.hidden=!visible;if(!visible){hideGuidePreview();return;}
   const panelRect=api.panel.getBoundingClientRect();
   const defaultYLeft=!api.panel.hidden&&panelRect.right>=innerWidth-52&&panelRect.left>innerWidth/2?Math.max(28,Math.round(panelRect.left-38)):innerWidth-42;
   if(!states.y.moved)states.y.left=defaultYLeft;
   const cmPx=pxPerCm(),useCm=ui.units()==='cm';
   for(const axis of ['x','y']){
    const state=states[axis],ruler=rulers[axis];
    state.length=Math.max(80,Math.min(state.length,(axis==='x'?innerWidth:innerHeight)-80));
    state.left=Math.max(28,Math.min(state.left,innerWidth-(axis==='x'?state.length:28)-28));state.top=Math.max(28,Math.min(state.top,innerHeight-(axis==='y'?state.length:28)-28));
    Object.assign(ruler.style,{left:state.left+'px',top:state.top+'px',width:(axis==='x'?state.length:28)+'px',height:(axis==='x'?24:state.length)+'px'});
    const ticks=ruler.querySelector('.adc-studio-ticks');ticks.replaceChildren();
    const step=useCm?cmPx:40;
    ruler.style.setProperty('--studio-step',cmPx+'px');
    ruler.style.setProperty('--studio-half-step',(cmPx/2)+'px');
    // Marcas estáticas cada 1 cm a lo largo de la regla.
    for(let i=0;i*cmPx<=state.length;i++){
     const mark=document.createElement('span');
     mark.className='adc-studio-cm-mark';
     mark.dataset.rulerCm=String(i);
     mark.textContent=useCm?`${i} cm`:`${i} cm (${Math.round(i*cmPx)}px)`;
     mark.style[axis==='x'?'left':'top']=(i*cmPx)+'px';
     ticks.append(mark);
    }
    if(!useCm){
     for(let i=1;i*step<state.length;i++){
      const pxMark=document.createElement('span');
      pxMark.className='adc-studio-px-mark';
      pxMark.textContent=String(i*40);
      pxMark.style[axis==='x'?'left':'top']=(i*step)+'px';
      ticks.append(pxMark);
     }
    }
    const measure=ruler.querySelector('[data-ruler-measure]');
    const moving=Boolean(drag&&drag.axis===axis&&['move','resize'].includes(drag.kind));
    measure.classList.toggle('is-moving',moving);
    measure.textContent=moving&&drag.kind==='move'
     ?`${toCm(state.length)} cm · ${axis==='x'?'X':'Y'} ${toCm((axis==='x'?state.left+scrollX:state.top+scrollY))} cm`
     :`${toCm(state.length)} cm`;
    if(axis==='x'){
     measure.style.left=(state.left+state.length+28>innerWidth-84?Math.max(4,state.length-68):state.length+28)+'px';
     measure.style.top=(state.left+state.length+28>innerWidth-84?'-24px':'2px');
    }else{
     measure.style.left=(state.left>innerWidth-100?'-74px':'32px');
     measure.style.top=(state.top+state.length+28>innerHeight-28?Math.max(4,state.length-22):state.length+28)+'px';
    }
   }
  }
  for(const axis of ['x','y']){
   const ruler=document.createElement('div');ruler.className='adc-studio-ruler '+axis;ruler.dataset.rulerAxis=axis;
   ruler.title='Arrastrá desde la escala para crear una guía. Usá el agarre para mover la regla y el extremo para redimensionarla.';
   const move=document.createElement('button');move.type='button';move.dataset.rulerMove='';move.textContent='⠿';move.title='Arrastrá para mover esta regla.';
   const ticks=document.createElement('div');ticks.className='adc-studio-ticks';
   const resize=document.createElement('button');resize.type='button';resize.dataset.rulerResize='';resize.textContent=axis==='x'?'↔':'↕';resize.title='Arrastrá para cambiar la longitud de la regla.';
   const measure=document.createElement('output');measure.className='adc-studio-ruler-measure';measure.dataset.rulerMeasure=axis;measure.setAttribute('aria-label',`Medición de regla ${axis.toUpperCase()} en centímetros`);
   ruler.append(ticks,move,resize,measure);root.append(ruler);rulers[axis]=ruler;
   ruler.onpointerdown=event=>{if(event.button!==0)return;event.preventDefault();event.stopImmediatePropagation();const kind=event.target.closest('[data-ruler-move]')?'move':event.target.closest('[data-ruler-resize]')?'resize':'guide';drag={axis,kind,x:event.clientX,y:event.clientY,before:{...states[axis]},pointer:event.pointerId};ruler.setPointerCapture(event.pointerId);if(kind==='guide')updateGuidePreview(event);else render();};
   ruler.onpointermove=event=>{if(!drag||event.pointerId!==drag.pointer)return;event.preventDefault();event.stopImmediatePropagation();const {before,kind}=drag,dx=event.clientX-drag.x,dy=event.clientY-drag.y;if(kind==='move'){states[axis].moved=true;states[axis].left=Math.max(0,before.left+dx);states[axis].top=Math.max(0,before.top+dy);render();}else if(kind==='resize'){states[axis].length=Math.max(80,Math.min(2000,before.length+(axis==='x'?dx:dy)));render();}else if(kind==='guide'){updateGuidePreview(event);}};
   ruler.onpointerup=event=>{if(!drag||event.pointerId!==drag.pointer)return;event.preventDefault();event.stopImmediatePropagation();const wasGuide=drag.kind==='guide';drag=null;hideGuidePreview();if(wasGuide){
    const host=ui.host(),state=states[axis];api.commit({kind:'studioGuide',target:api.keyFor(host),id:window.adcStudioPolicy.uid(),axis:axis==='x'?'y':'x',left:axis==='x'?state.left:event.clientX,top:axis==='x'?event.clientY:state.top,length:state.length});api.say('Guía creada. Se guarda con el diseño y no se imprime.');
   }render();};
   ruler.onpointercancel=cancel;
  }
  function cancel(){if(!drag)return;states[drag.axis]={...drag.before};drag=null;hideGuidePreview();render();}
  window.addEventListener('keydown',event=>{if(event.key==='Escape')cancel();});window.addEventListener('blur',cancel);
  document.getElementById('adcDevRules').addEventListener('change',render);window.addEventListener('adc:studio-units',render);window.addEventListener('resize',render);new MutationObserver(render).observe(api.panel,{attributes:true,attributeFilter:['hidden']});render();
 }
 window.adcStudioGuides=Object.freeze({attach});
})();
