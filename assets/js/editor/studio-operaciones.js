(() => {
 const color=value=>/^#[0-9a-f]{6}$/i.test(value||'');
 function theme(op){
  const root=document.documentElement,before=root.getAttribute('style'),old=root.getAttribute('data-adc-brand-theme'),stamp=root.dataset.adcThemeStamp;
  if(stamp&&op.stamp&&stamp>op.stamp)return ()=>{};
  root.dataset.adcBrandTheme='';if(op.stamp)root.dataset.adcThemeStamp=op.stamp;
  for(const [key,property] of [['primary','--adc-brand-primary'],['accent','--adc-brand-accent']])if(color(op[key]))root.style.setProperty(property,op[key]);
  if(color(op.primary))root.style.setProperty('--primary',op.primary);
  if(color(op.accent))root.style.setProperty('--accent',op.accent);
  window.dispatchEvent(new Event('adc:studio-theme'));
  return ()=>{if(before===null)root.removeAttribute('style');else root.setAttribute('style',before);if(old===null)root.removeAttribute('data-adc-brand-theme');else root.setAttribute('data-adc-brand-theme',old);if(stamp===undefined)delete root.dataset.adcThemeStamp;else root.dataset.adcThemeStamp=stamp;window.dispatchEvent(new Event('adc:studio-theme'));};
 }
 function restoreTheme(configuration){
  const all=Object.values(configuration.pages||{}).flatMap(page=>page.operations).filter(op=>op.kind==='theme').sort((a,b)=>(a.stamp||'').localeCompare(b.stamp||''));
  if(all.length)theme(all.at(-1));
 }
 function apply(op,{node,register}){
  if(op.kind==='homeSlides'){
   if(node.id!=='adcInicio'||!window.adcInicioDay?.setSlideSelection)return;
   const selection=window.adcProjectLayoutData.slideSelection(op.selection);
   if(!['holiday','pay'].includes(op.card))return;
   const previous=window.adcInicioDay.getSlideSelection(op.card);
   const previousEdits=window.adcInicioDay.getSlideEdits(op.card);
   const previousReviews=window.adcInicioDay.getSlideReviews(op.card);
   const edits=window.adcProjectLayoutData.slideEdits(op.edits);
   const reviews=window.adcProjectLayoutData.slideReviews(op.reviews);
   window.adcInicioDay.setSlideSelection(op.card,selection,edits,reviews);
   return ()=>window.adcInicioDay.setSlideSelection(op.card,previous,previousEdits,previousReviews);
  }
  if(op.kind==='splitBox'){
   if(!node.matches('.adc-design-created.adc-design-section')||node.querySelector('input,select,textarea,button,a,form')||!['horizontal','vertical'].includes(op.axis)||!Number.isFinite(op.ratio)||op.ratio<=0||op.ratio>=1||!/^new-[a-z0-9-]+$/i.test(op.id||'')||window.adcStudioPolicy.anchored(node)||window.adcStudioPolicy.locked(node))return;
   const before=node.getAttribute('style'),oldX=node.dataset.adcDesignX,oldY=node.dataset.adcDesignY;
   const width=node.offsetWidth||parseFloat(node.style.width),height=node.offsetHeight||parseFloat(node.style.height);
   if(!width||!height||(op.axis==='horizontal'?height:width)*Math.min(op.ratio,1-op.ratio)<16)return;
   const wrapper=document.createElement('div'),second=document.createElement('div');
   wrapper.className='adc-design-created adc-design-section adc-studio-split';
   wrapper.setAttribute('style',before||'');Object.assign(wrapper.style,{position:getComputedStyle(node).position,display:'flex',flexDirection:op.axis==='horizontal'?'column':'row',width:width+'px',height:height+'px',padding:'0',gap:'0',boxSizing:'border-box',minWidth:'0',minHeight:'0'});
   second.className='adc-design-created adc-design-section';second.setAttribute('aria-label','Segunda parte de la caja');
   node.before(wrapper);wrapper.append(node,second);register(wrapper,op.id);register(second,op.id+'-part');
   for(const [part,ratio] of [[node,op.ratio],[second,1-op.ratio]])Object.assign(part.style,{position:'relative',inset:'auto',translate:'none',transform:'none',width:'auto',height:'auto',maxWidth:'none',margin:'0',minWidth:'0',minHeight:'0',boxSizing:'border-box',flex:ratio+' 1 0',overflow:'auto'});
   delete node.dataset.adcDesignX;delete node.dataset.adcDesignY;
   const restore=()=>{wrapper.before(node);wrapper.remove();if(before===null)node.removeAttribute('style');else node.setAttribute('style',before);if(oldX===undefined)delete node.dataset.adcDesignX;else node.dataset.adcDesignX=oldX;if(oldY===undefined)delete node.dataset.adcDesignY;else node.dataset.adcDesignY=oldY;};
   if(op.layout==='independent'){
    wrapper.className='adc-studio-split';
    Object.assign(wrapper.style,{display:'block',background:'transparent',border:'0',boxShadow:'none',overflow:'visible',outline:'none'});
    if(wrapper.style.position==='static')wrapper.style.position='relative';
    const trailing=op.contentSide==='trailing';
    for(const [part,start,size] of [[node,trailing?op.ratio:0,trailing?1-op.ratio:op.ratio],[second,trailing?0:op.ratio,trailing?op.ratio:1-op.ratio]]){
     Object.assign(part.style,{position:'absolute',inset:'auto',left:(op.axis==='vertical'?start*100:0)+'%',top:(op.axis==='horizontal'?start*100:0)+'%',width:(op.axis==='vertical'?size*100:100)+'%',height:(op.axis==='horizontal'?size*100:100)+'%',flex:'none'});
     part.style.setProperty('position','absolute','important');
    }

   }
   return restore;
  }
  if(['relativeBox','replacePdfBackground','backgroundOffset'].includes(op.kind))return window.adcDocumentBackground.apply(op,node);
  if(op.kind==='labelText'){
   if(!node.matches('label'))return;
   const nodes=[...node.childNodes].filter(child=>child.nodeType===3),old=nodes.map(child=>child.textContent),added=nodes.length?null:document.createTextNode('');if(added){node.prepend(added);nodes.push(added);}
   nodes.forEach((child,index)=>child.textContent=index===0?op.text:'');
   return ()=>{if(added)added.remove();else nodes.forEach((child,index)=>child.textContent=old[index]);};
  }
  if(op.kind==='placeholder'){
   if(!node.matches('input:not([type=hidden]),textarea'))return;
   const before=node.getAttribute('placeholder');node.setAttribute('placeholder',op.text);
   return ()=>{if(before===null)node.removeAttribute('placeholder');else node.setAttribute('placeholder',before);};
  }
  if(op.kind==='studioLock'){
   const before=node.hasAttribute('data-adc-studio-locked');node.toggleAttribute('data-adc-studio-locked',op.locked);
   return ()=>node.toggleAttribute('data-adc-studio-locked',before);
  }
  if(op.kind==='studioFormat'){
   const before=node.getAttribute('style');for(const key of window.adcProjectLayoutData.studioAllowed.studioFormat)if(op[key]!==undefined)node.style[key]=op[key];
   return ()=>{if(before===null)node.removeAttribute('style');else node.setAttribute('style',before);};
  }
  if(op.kind==='studioLayer'){
   const parent=node.parentNode,next=node.nextSibling,before=node.getAttribute('style');
   if(!parent||node.matches('html,body,main'))return;
   if(getComputedStyle(node).position==='static')node.style.position='relative';node.style.zIndex=String(op.level);
   if(op.direction==='front')parent.append(node);else parent.prepend(node);
   return ()=>{parent.insertBefore(node,next?.parentNode===parent?next:null);if(before===null)node.removeAttribute('style');else node.setAttribute('style',before);};
  }
  if(op.kind==='theme')return theme(op);
  if(op.kind==='studioGuide'){
   const guide=document.createElement('div');guide.className='adc-design-created adc-studio-guide';guide.dataset.guideAxis=op.axis;
   guide.setAttribute('aria-label','Guía '+(op.axis==='x'?'vertical':'horizontal'));guide.tabIndex=0;
   Object.assign(guide.style,{position:'fixed',left:op.left+'px',top:op.top+'px',width:(op.axis==='x'?1:op.length)+'px',height:(op.axis==='x'?op.length:1)+'px'});
   register(guide,op.id);document.body.append(guide);return ()=>guide.remove();
  }
  if(op.kind==='preset'){
   const section=document.createElement('section');section.className='adc-design-created adc-studio-preset adc-preset-'+op.variant;
   const title=document.createElement('h3');title.textContent=op.title||'Nuevo bloque';section.append(title);
   if(op.body){const text=document.createElement('p');text.textContent=op.body;section.append(text);}
   if(op.width)section.style.width=op.width+'px';
   register(section,op.id);node.append(section);return ()=>section.remove();
  }
  if(op.kind==='duplicate'){
   if(!window.adcStudioPolicy.canDuplicate(node))return;
   const clone=node.cloneNode(true);clone.querySelectorAll('script,iframe,object,embed,style').forEach(child=>child.remove());
   const nodes=[clone,...clone.querySelectorAll('*')],ids=new Map();
   for(const [index,child] of nodes.entries()){
    for(const attr of [...child.attributes])if(attr.name.startsWith('on')||attr.name.startsWith('data-'))child.removeAttribute(attr.name);
    if(child.matches('button')){child.type='button';child.classList.add('adc-design-unbound');child.disabled=false;}
    if(child.matches('a')){child.removeAttribute('href');child.setAttribute('aria-disabled','true');}
    if(child.id){const next=op.id+'-'+index;ids.set(child.id,next);child.id=next;}
   }
   for(const child of nodes)for(const attr of ['for','aria-labelledby','aria-describedby','aria-controls','href']){
    const value=child.getAttribute(attr);if(!value)continue;
    child.setAttribute(attr,attr==='href'&&value.startsWith('#')?'#'+(ids.get(value.slice(1))||value.slice(1)):value.split(' ').map(part=>ids.get(part)||part).join(' '));
   }
   clone.classList.add('adc-design-created');clone.removeAttribute('data-adc-design-selected');
   const x=(Number(node.dataset.adcDesignX)||0)+16,y=(Number(node.dataset.adcDesignY)||0)+16;
   clone.style.translate=x+'px '+y+'px';clone.dataset.adcDesignX=x;clone.dataset.adcDesignY=y;
   register(clone,op.id);node.after(clone);return ()=>clone.remove();
  }
 }
 window.adcStudioOperations=Object.freeze({apply,restoreTheme});
})();
