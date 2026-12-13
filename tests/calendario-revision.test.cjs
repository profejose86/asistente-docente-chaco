const {test}=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const {review,discover,canonical}=require('../tools/revisar-calendario.cjs');
const base='https://dirdocumentacion.educacion.chaco.gob.ar/',pdf=base+'a.pdf',bytes=Buffer.from('%PDF-1.7\nfixture'),hash=crypto.createHash('sha256').update(bytes).digest('hex');
const data={sourcePage:base,reviewedAt:'2026-12-01',sources:[{url:pdf,sha256:hash}]},index={knownPdfUrls:[pdf]};
test('Revisión diaria: sin cambios, nuevas resoluciones, PDF cambiado y errores parciales',async()=>{
 const now=new Date('2026-12-01T10:00:00Z'),get=async url=>url===base?Buffer.from('<a href="a.pdf#page=1">PDF</a>'):bytes;
 const result=await review({data,index,get,now});assert.equal(result.status,'ok');assert.equal(result.checkedSources,1);assert.equal(result.checkedAt,now.toISOString());
 const changed=await review({data,index,get:async url=>url===base?Buffer.from('<a href="a.pdf">A</a><a href="nueva.pdf">B</a>'):Buffer.from('%PDF-1.7\nchanged'),now});
 assert.equal(changed.status,'review-required');assert.equal(changed.changed.length,1);assert.deepEqual(changed.added,[base+'nueva.pdf']);
 const offline=await review({data,index,get:async url=>{if(url===base)throw Error('Sin conexión');return bytes;},now});assert.equal(offline.status,'unavailable');assert.equal(offline.checkedSources,1);assert.equal(offline.errors.length,1);
 const invalid=await review({data,index,get:async url=>url===base?Buffer.from('<a href="a.pdf">A</a>'):Buffer.from('<html>Error</html>'),now});assert.equal(invalid.status,'unavailable');assert.equal(invalid.checkedSources,0);
 assert.equal(data.sources[0].sha256,hash,'La revisión no reemplaza las fuentes aprobadas');
});
test('Monitor: dominio fijo, normalización y cron de las 07:00 de Argentina',()=>{
 assert.throws(()=>canonical('https://otro.example/a.pdf'));assert.throws(()=>canonical('http://dirdocumentacion.educacion.chaco.gob.ar/a.pdf'));
 assert.deepEqual(discover('<a href="a.pdf#page=1">A</a><a href="https://otro.example/a.pdf">B</a><a href="a.pdf">A</a>',base),[pdf]);
 const workflow=fs.readFileSync(path.join(__dirname,'../.github/workflows/pages.yml'),'utf8');assert.match(workflow,/cron: '0 10,15,21 \* \* \*'/);assert.match(workflow,/node tools\/revisar-calendario\.cjs --publish-report/);
});
