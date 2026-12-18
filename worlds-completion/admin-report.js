'use strict';
(()=>{
 // Single local, shareable report. No save contents, inventory, passwords or online account data.
 function safe(fn,otherwise=null){try{return fn()??otherwise}catch(e){return {error:String(e)}}}
 function report(){
  const visual=window.NFVisualStatus||{},memory=safe(()=>nativeMemory()),diag=window.WorldDiagnostics;
  const e=s.world.expansion||{},m=s.world.sim||{};
  const sizes=genreKeys.map((_,i)=>({slot:i+1,primaryCharacters:safe(()=>localStorage.getItem(storage+(i+1))?.length,0),backupCharacters:safe(()=>localStorage.getItem(storage+(i+1)+'.backup')?.length,0)}));
  return JSON.stringify({
   report:'NightFall: Worlds — combined admin diagnostics',format:1,generated:new Date().toISOString(),
   activeSlot:slot,genre:s.world.genre,region:s.world.zone,save:{blocked:saveBlocked,lastAttempt:window.NFLastSaveAttempt||null,slotSizes:sizes},
   android:{nativeCrash:safe(()=>window.NightFallNative?.lastCrash?.()),recoveryRequested:safe(()=>window.NightFallNative?.recoveryRequired?.()),memory},
   graphics:{status:visual,lastContextLoss:window.NFLastRendererLoss||null,pausedForAssets:window.NFAssetGate===true,settings:s.world.settings.graphics||null,modelTextureBudget:window.NFSessionTextureBudget||s.world.modelTextureBudget||'512',frameRate:frameSample.fps,measured:safe(()=>diag?.liveSnapshot(visual,memory))},
   errors:safe(()=>diag?.read(localStorage),[]),gameLog:e.logs||[],worldEvents:m.events||[]
  },null,2);
 }
 async function copy(ta,status){
  ta.focus();ta.select();try{ta.setSelectionRange(0,ta.value.length)}catch{}
  let copied=false;
  try{if(ta.value.length<=200000&&window.NightFallNative?.copyDiagnosticReport)copied=window.NightFallNative.copyDiagnosticReport(ta.value)===true;}catch{}
  if(!copied)try{copied=document.execCommand('copy')===true}catch{}
  if(!copied)try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(ta.value);copied=true;}}catch{}
  status.textContent=copied?'All diagnostics copied. Paste the complete report into chat.':'Automatic clipboard access is unavailable. The complete report is selected; use Android Copy.';
  return copied;
 }
 function open(){
  const p=panel('Combined admin diagnostics');p.append(btn('Back to administrator',admin));
  para(p,'One report contains the saved diagnostic history, error codes, graphics status, save failures, Android memory, crash details and world events. No save contents are included.');
  const ta=document.createElement('textarea');ta.readOnly=true;ta.rows=12;ta.setAttribute('aria-label','Complete diagnostic report');ta.value=report();
  const status=para(p,'');
  p.append(ta,btn('Copy all diagnostics',()=>copy(ta,status)),btn('Refresh report',()=>{ta.value=report();status.textContent='Report refreshed.';}),btn('Select all report text',()=>{ta.focus();ta.select();}));
 }
 window.NFAdminReport=open;window.NFAdminReportText=report;window.NFCopyDiagnosticReport=copy;
})();
