// Empaquetador ZIP mínimo (método "store", sin compresión): los PDF ya están comprimidos.
// Sin dependencias ni acceso al DOM. Uso: adcZipStore.build([{name,data:Uint8Array}]) -> Uint8Array.
(()=>{
 'use strict';
 const table=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
 function crc32(data){let c=0xFFFFFFFF;for(let i=0;i<data.length;i++)c=table[(c^data[i])&0xFF]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}
 function stamp(d){return {time:(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1),date:((Math.max(1980,d.getFullYear())-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate()};}
 function build(files,now=new Date()){
  if(!Array.isArray(files)||!files.length)throw Error('No hay archivos para empaquetar.');
  const encoder=new TextEncoder(),{time,date}=stamp(now),parts=[],central=[];let offset=0;
  for(const file of files){
   const name=encoder.encode(String(file.name).replace(/[\\/:*?"<>|]+/g,'_')),data=file.data instanceof Uint8Array?file.data:new Uint8Array(file.data),crc=crc32(data);
   if(data.length>0xFFFFFFFF||offset>0xFFFFFFFF)throw Error('El ZIP supera el tamaño admitido.');
   const local=new Uint8Array(30+name.length),lv=new DataView(local.buffer);
   lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint16(6,0x0800,true);lv.setUint16(8,0,true);lv.setUint16(10,time,true);lv.setUint16(12,date,true);
   lv.setUint32(14,crc,true);lv.setUint32(18,data.length,true);lv.setUint32(22,data.length,true);lv.setUint16(26,name.length,true);lv.setUint16(28,0,true);local.set(name,30);
   const entry=new Uint8Array(46+name.length),cv=new DataView(entry.buffer);
   cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x0800,true);cv.setUint16(10,0,true);cv.setUint16(12,time,true);cv.setUint16(14,date,true);
   cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,name.length,true);cv.setUint16(30,0,true);cv.setUint16(32,0,true);cv.setUint16(34,0,true);cv.setUint16(36,0,true);cv.setUint32(38,0,true);cv.setUint32(42,offset,true);entry.set(name,46);
   parts.push(local,data);central.push(entry);offset+=local.length+data.length;
  }
  const size=central.reduce((sum,item)=>sum+item.length,0),end=new Uint8Array(22),ev=new DataView(end.buffer);
  ev.setUint32(0,0x06054b50,true);ev.setUint16(4,0,true);ev.setUint16(6,0,true);ev.setUint16(8,files.length,true);ev.setUint16(10,files.length,true);ev.setUint32(12,size,true);ev.setUint32(16,offset,true);ev.setUint16(20,0,true);
  const all=[...parts,...central,end],out=new Uint8Array(all.reduce((sum,item)=>sum+item.length,0));let position=0;
  for(const item of all){out.set(item,position);position+=item.length;}
  return out;
 }
 window.adcZipStore=Object.freeze({build,crc32});
})();
