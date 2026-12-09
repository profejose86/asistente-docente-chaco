// Diálogos ADC. Las decisiones son asíncronas: nunca sustituir window.confirm
// por una Promise sin adaptar también la acción que consume su respuesta.
(() => {
 const queue=[];let active=null;
 function advance(){
  if(active||!queue.length)return;
  if(document.readyState==='loading'||!document.body){document.addEventListener('DOMContentLoaded',advance,{once:true});return;}
  const request=queue.shift(),previous=document.activeElement;
  const dialog=document.createElement('dialog');dialog.className='adc-dialog';dialog.dataset.adcStudioUi='';
  dialog.setAttribute('aria-labelledby','adcDialogTitle');dialog.setAttribute('aria-describedby','adcDialogMessage');
  const brand=document.createElement('p');brand.className='adc-dialog-brand';brand.textContent='ADC · Asistente Docente Chaco';
  const title=document.createElement('h2');title.id='adcDialogTitle';title.textContent=request.options.title||(request.kind==='alert'?'Aviso de ADC':request.kind==='prompt'?'Completá este dato':'Confirmar acción');
  const message=document.createElement('p');message.id='adcDialogMessage';message.className='adc-dialog-message';message.textContent=String(request.message??'');
  const form=document.createElement('form');form.method='dialog';
  const input=document.createElement('input');input.type='text';input.value=String(request.value??'');input.setAttribute('aria-label',String(request.message||'Tu respuesta'));
  if(request.kind==='prompt')form.append(input);
  const actions=document.createElement('div');actions.className='adc-dialog-actions';
  const cancel=document.createElement('button');cancel.type='button';cancel.className='alt';cancel.textContent=request.options.cancelLabel||'Cancelar';
  const accept=document.createElement('button');accept.type='submit';accept.textContent=request.options.acceptLabel||(request.kind==='alert'?'Entendido':request.kind==='prompt'?'Aceptar':'Continuar');
  if(request.options.danger)accept.className='danger';
  if(request.kind!=='alert')actions.append(cancel);actions.append(accept);form.append(actions);dialog.append(brand,title,message,form);
  let finished=false;
  function finish(value){if(finished)return;finished=true;dialog.close();dialog.remove();active=null;request.resolve(value);if(previous?.isConnected)previous.focus({preventScroll:true});queueMicrotask(advance);}
  active={cancel:()=>finish(request.kind==='prompt'?null:false)};
  cancel.onclick=active.cancel;
  dialog.addEventListener('cancel',event=>{event.preventDefault();active?.cancel();});
  dialog.addEventListener('keydown',event=>{
   if(event.key!=='Tab')return;
   const controls=[...form.querySelectorAll('input,button')],at=controls.indexOf(document.activeElement);
   event.preventDefault();controls[(at+(event.shiftKey?-1:1)+controls.length)%controls.length].focus();
  });
  dialog.addEventListener('close',()=>{if(!finished)active?.cancel();});
  form.onsubmit=event=>{event.preventDefault();finish(request.kind==='prompt'?input.value:true);};
  document.body.append(dialog);dialog.showModal();
  if(request.kind==='prompt'){input.focus();input.select();}else(request.kind==='alert'?accept:cancel).focus();
 }
 function show(kind,message,value,options={}){return new Promise(resolve=>{queue.push({kind,message,value,options,resolve});advance();});}
 function cancelAll(){const waiting=queue.splice(0);for(const request of waiting)request.resolve(request.kind==='prompt'?null:false);active?.cancel();}
 window.adcDialogs={alert:(message,options)=>show('alert',message,null,options),confirm:(message,options)=>show('confirm',message,null,options),prompt:(message,value,options)=>show('prompt',message,value,options),cancelAll};
 // Escape pertenece al diálogo, incluso cuando Studio tiene atajos en captura.
 window.addEventListener('keydown',event=>{if(active&&event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();active.cancel();}},true);
 window.addEventListener('adc:account-locked',cancelAll);
 window.addEventListener('adc:user-storage',event=>{if(event.detail?.type==='locked')cancelAll();});
})();
