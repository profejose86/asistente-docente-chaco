// Responde al diálogo real de ADC para suites que antes aceptaban el diálogo
// nativo automáticamente. La interacción manual se cubre en dialogos-adc.test.
module.exports.autoDialogs=async(page,{promptValue='Texto de prueba'}={})=>{
 await page.addInitScript(({promptValue})=>{
  window.__adcDialogDecisions=[];window.__adcDialogMessages=[];
  const handled=new WeakSet();
  new MutationObserver(()=>{
   for(const dialog of document.querySelectorAll('dialog.adc-dialog[open]')){
    if(handled.has(dialog))continue;handled.add(dialog);
    window.__adcDialogMessages.push(dialog.querySelector('.adc-dialog-message').textContent);
    const accepted=window.__adcDialogDecisions.length?window.__adcDialogDecisions.shift():true;
    const input=dialog.querySelector('input');if(input)input.value=promptValue;
    const button=accepted?dialog.querySelector('[type=submit]'):dialog.querySelector('button.alt');button.click();
   }
  }).observe(document,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
 },{promptValue});
};
