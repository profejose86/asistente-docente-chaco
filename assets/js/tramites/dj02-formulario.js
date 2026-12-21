
/* 19p: full DOM reconstruction; text auto-fits to the real dimensions of each cell. */
(function(){
 const fitMessage='Puede escribir ud. misma/o el dato utilizando abreviaciones debido a que el tamaño del espacio no es suficiente';
 let fitFrame;
 const observed=new WeakSet();
 function scheduleFit(el){cancelAnimationFrame(fitFrame);fitFrame=requestAnimationFrame(()=>fitAll(el));}
 const safe=v=>esc(String(v??''));
 const fld=(label,key,tall=false,sub='')=>'<div class="dj02-person-line'+(tall?' dj02-tall':'')+'"><label>'+label+'</label><div class="dj02-person-value">'+dj02Rect(0,0,100,100,dj02Val(key),'dj02-person dj02-fit')+'</div>'+(sub?'<small>'+sub+'</small>':'')+'</div>';
 function makeCell(r,k){let v=r[k]||'';if(k==='desde'||k==='hasta')v=dj02Date(v);return '<td><div class="dj02-cell dj02-fit '+(k==='motivo'?'dj02-motivo ':'')+'" title="'+safe(v)+'">'+safe(v)+'</div></td>'}
 function render(){
  const el=document.getElementById('dj02Preview');if(!el)return;
  const recipient=$('dj02Presentada'), institutions=dj02Institutions();
  const current=recipient.value;
  recipient.replaceChildren(...dj02Options(institutions,'Seleccioná una institución',current));
  recipient.value=current||(institutions.length===1?institutions[0]:'');
  dj02MissingNotice();
  const keys=['articulo','inciso','motivo','desde','hasta','disposicion','unidad'];
  let rows='';for(let i=0;i<14;i++){const r=dj02Records[i]||{};rows+='<tr>'+keys.map(k=>makeCell(r,k)).join('')+'</tr>'}
  el.innerHTML='<div class="dj02-paper">'+
  '<div class="dj02-native-header"><div>PROVINCIA DEL CHACO<br>MINISTERIO DE EDUCACIÓN, CULTURA, CIENCIA Y TECNOLOGÍA</div><div class="dj02-title">FORMULARIO DJ-02<br>DECLARACIÓN JURADA DE LICENCIAS</div></div>'+
  '<div class="dj02-oath">DECLARO BAJO JURAMENTO QUE LOS DATOS CONSIGNADOS SEGUIDAMENTE SON CIERTOS:</div>'+
  '<div class="dj02-formarea"><div class="dj02-personal"><h4>Declaración Jurada de:</h4>'+
  fld('Apellido/s:','Apellido',true,'(Si es mujer, apellido de soltera)')+fld('Nombre/s:','Nombre')+fld('D.N.I. N.º:','Dni')+fld('Sexo:','Sexo')+fld('Domicilio:','Domicilio')+fld('Localidad:','Localidad')+fld('Título que posee:','Titulo',true)+fld('Otorgado por:','Otorgado')+
  '<div style="display:flex;gap:7px">'+fld('N.º de Registro:','Registro')+fld('Clase:','Clase')+'</div>'+fld('Antigüedad:','Antiguedad')+fld('Presentada ante:','Presentada')+'<div class="dj02-venue">Establecimiento<br>en el que se entrega</div></div>'+
  '<table class="dj02-license-table"><colgroup><col style="width:8%"><col style="width:12%"><col style="width:30%"><col style="width:10%"><col style="width:10%"><col style="width:13%"><col style="width:17%"></colgroup><thead><tr><th colspan="2">Licencias relacionadas con el pedido,<br>otorgadas con anterioridad</th><th rowspan="2">Motivos de la licencia</th><th rowspan="2">Desde<br>Fecha</th><th rowspan="2">Hasta<br>Fecha</th><th rowspan="2">Resolución /<br>Disposición N.º</th><th rowspan="2">Unidad Educativa</th></tr><tr><th>Artículo</th><th>Descripción</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
  '<div class="dj02-footer"><div class="dj02-sign">____________________________<br>FIRMA DEL DOCENTE</div><div class="dj02-warning">La no declaración de licencias determinará la aplicación de sanciones establecidas en la Ley específica en vigencia.</div></div></div>';
  adcCheckDJ02Print();
  const warn=document.getElementById('dj02Overflow');if(warn)warn.textContent=dj02Records.length>14?'ATENCIÓN: hay '+dj02Records.length+' antecedentes, pero el DJ-02 tiene 14 renglones. Los excedentes no se imprimirán; no presentes este formulario hasta resolver la continuación.':'';
  scheduleFit(el);
  if(!observed.has(el)){observed.add(el);new ResizeObserver(()=>scheduleFit(el)).observe(el);}
 }
 function fitAll(el){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');if(!ctx)return;
  el.querySelectorAll('.dj02-fit,.dj02-license-table .dj02-cell,.dj02-license-table [data-field]').forEach(node=>{
   const text=String('value' in node?node.value:node.textContent).trim(),parent=node.parentElement;
   const info=parent.querySelector(':scope>.dj02-fit-info');
   if(!text){info?.remove();delete node.dataset.dj02FitOverflow;return;}
   const css=getComputedStyle(node),px=value=>parseFloat(value)||0;
   // clientWidth/clientHeight están en píxeles CSS sin el zoom del visor.
   const availableWidth=Math.max(1,node.clientWidth-px(css.paddingLeft)-px(css.paddingRight));
   const td=node.closest('td'),boxHeight=td&&!node.matches('input,textarea')?td.clientHeight-px(getComputedStyle(td).paddingTop)-px(getComputedStyle(td).paddingBottom):node.clientHeight;
   const availableHeight=Math.max(1,boxHeight-px(css.paddingTop)-px(css.paddingBottom));
   const wraps=!node.matches('input');
   function measure(pt){
    const fs=pt*96/72;ctx.font=css.fontWeight+' '+fs+'px Arial';
    let count=0,tooWide=false;
    for(const paragraph of text.split(/\r?\n/)){
     let line='';count++;
     for(const word of paragraph.split(/\s+/).filter(Boolean)){
      if(ctx.measureText(word).width>availableWidth)tooWide=true;
      const trial=line?line+' '+word:word;
      if(ctx.measureText(trial).width<=availableWidth){line=trial;continue;}
      if(!wraps){tooWide=true;continue;}
      if(line)count++;line=word;
     }
    }
    return {fits:!tooWide&&count*fs*1.12<=availableHeight,spacious:count===1&&ctx.measureText(text).width<=availableWidth*.85};
   }
   let chosen=12,fits=false;
   const max=measure(13);
   if(max.fits&&max.spacious){chosen=13;fits=true;}
   else for(let pt=12;pt>=9;pt-=.5){if(measure(pt).fits){chosen=pt;fits=true;break;}}
   if(!fits)chosen=9;
   node.style.fontSize=chosen+'pt';node.style.setProperty('--dj02-data-font',chosen+'pt');
   node.style.lineHeight='1.12';if(wraps){node.style.whiteSpace='normal';node.style.overflowWrap='anywhere';}
   if(!node.matches('input,textarea'))node.title=text;
   if(fits){info?.remove();delete node.dataset.dj02FitOverflow;}
   else{
    node.dataset.dj02FitOverflow='true';
    if(!info){
     const button=document.createElement('button');button.type='button';button.className='dj02-fit-info';button.textContent='i';
     button.dataset.adcStudioUi='';button.title=fitMessage;button.setAttribute('aria-label',fitMessage);button.setAttribute('aria-haspopup','dialog');
     button.onclick=()=>window.adcDialogs.alert(fitMessage);parent.append(button);
    }
   }
  });
 }
 document.addEventListener('input',event=>{const el=event.target.closest('#dj02Preview');if(el)scheduleFit(el);});
 window.dj02Preview=render;
 window.addEventListener('beforeprint',()=>{const el=document.getElementById('dj02Preview');if(el)fitAll(el)});
})();
