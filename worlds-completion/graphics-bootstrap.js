'use strict';
(() => {
 // One playable renderer. The old canvas is kept solely as the touch/camera input surface.
 const marker='nightfall.worlds.graphics.active.v14', oldMode='nightfall.worlds.graphics.safe.v14';
 const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
 const write=(k,v)=>{try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch{}};
 function native(fn){try{return fn(window.NightFallNative)}catch{return undefined}}
 const previousCrash=!!read(marker)||read(oldMode)==='1'||native(n=>n?.recoveryRequired?.())===true;
 write(oldMode,null);
 cv.style.opacity='0';
 window.NFAssetGate=true;
 window.NFPressureMode=previousCrash;window.NFSessionTextureBudget=previousCrash?'256':null;
 let actual=null, generation=0, state='menu', pressure=previousCrash, lastFrame=0,lastCheck=0,startAt=0,lastStatus='',launchKey='';
 const mask=document.createElement('section');mask.id='nf-startup';mask.className='nf-startup';mask.hidden=true;mask.style.overflowY='auto';
 mask.innerHTML='<div class="nf-start-card"><div class="nf-brand">NIGHTFALL <span>WORLDS</span></div><h2 id="nf-phase">Preparing your world</h2><p id="nf-load-info" role="status">Reading local game data…</p><progress id="nf-load-progress" max="100" value="0"></progress><p class="nf-note">The game is paused. Your current save is kept separate from graphics assets.</p><button id="nf-graphics-retry" hidden>Retry 3D graphics</button><button id="nf-graphics-copy" hidden>Copy all diagnostics</button><details id="nf-graphics-details" hidden><summary>Graphics diagnostics</summary><textarea id="nf-graphics-report" readonly hidden rows="5" aria-label="Complete diagnostic report"></textarea><p id="nf-graphics-error" style="overflow-wrap:anywhere;max-height:25vh;overflow:auto"></p></details></div>';
 document.body.append(mask);
 const phase=$('nf-phase'),info=$('nf-load-info'),bar=$('nf-load-progress'),retry=$('nf-graphics-retry'),details=$('nf-graphics-details'),error=$('nf-graphics-error');
 function stage(p,t,v){phase.textContent=p;info.textContent=t;bar.value=v;}
 function gate(){window.NFAssetGate=true;paused=true;touch=[0,0];keys={};motion=0;window.NFReleaseInputs?.();}
 function clean(){write(marker,null);native(n=>n?.markGraphicsActive?.(false));}
 function arm(){write(marker,'loading-or-playing');native(n=>n?.markGraphicsActive?.(true));}
 function memory(){try{return nativeMemory()}catch{return null}}
 function low(m=memory()){return !!(m&&!m.error&&(m.deviceLowMemory||(Number.isFinite(m.deviceAvailableBytes)&&m.deviceAvailableBytes<Math.max(192*1048576,(m.deviceLowThresholdBytes||0)+48*1048576))));}
 function critical(m=memory()){return !!(m&&!m.error&&Number.isFinite(m.deviceAvailableBytes)&&m.deviceAvailableBytes<96*1048576);}
 function constrain(reason){
  pressure=true;window.NFPressureMode=true;
  const g=window.NFOptions?.graphics();if(g){g.preset='low';g.fps=30;g.shadows='off';g.range='short';}
  // Only rendering settings are changed; character, inventory, and world progress are retained.
  try{window.WorldDiagnostics?.record(localStorage,'3D graphics optimization',reason);}catch{}
 }
 function key(){return s.world.genre+':'+(window.WorldAppearance?.playerAvatar(s)||s.world.visualAvatar||'ethan');}
 function dispose(){
  const old=actual;actual=null;++generation;
  if(old){try{old.dispose()}catch(e){try{old.canvas?.remove()}catch{}}}
  // The renderer's teardown clears its gate; keep game rules paused until replacement is ready.
  gate();
 }
 function fail(reason){
  if(state==='error')return;
  const before=window.NFVisualStatus||{}, cause={reason:String(reason),state:before.state||null,loaded:before.loaded??0,error:before.error||null,textures:before.textures||null,queue:before.assetQueue||null};
  state='error';dispose();clean();write(oldMode,'1');
  window.NFVisualStatus={state:'3D renderer unavailable',error:String(reason),previous:window.NFLastRendererLoss||null,cause};
  try{window.WorldDiagnostics?.record(localStorage,'3D graphics interrupted',JSON.stringify(cause))}catch{}
  cv.style.opacity='0';mask.hidden=false;retry.hidden=false;$('nf-graphics-copy').hidden=false;details.hidden=false;
  stage('Graphics interrupted','The 3D world is paused. Retry uses the same graphics engine with a smaller memory budget. No save or reload is required.',0);
  error.textContent=String(reason)+(native(n=>n?.lastCrash?.())?' · Previous Android renderer exit: '+native(n=>n?.lastCrash?.()):'');
 }
 function begin(now,optimized=false){
  state='loading';gate();mask.hidden=false;retry.hidden=true;$('nf-graphics-copy').hidden=true;details.hidden=true;lastStatus='';lastFrame=0;lastCheck=now;startAt=now;launchKey=key();
  cv.style.opacity='0';
  if(optimized||pressure||low())constrain(optimized?'Player requested a graphics retry':previousCrash?'Previous session interrupted':'Android memory pressure');
  // Packaged high-detail models are retained; only their decoded texture upload size is limited.
  // Use a conservative budget for legacy saves that never selected one.
  window.NFSessionTextureBudget=pressure?'256':null;
  if(s.world.modelTextureBudget===undefined)s.world.modelTextureBudget='512';
  if(critical()){fail('Android is critically low on available memory. Close other apps or wait briefly, then retry.');return;}
  stage('Loading your world','Preparing local 3D models and textures…',10);
  arm();
  const attempt=++generation;
  try{
   const next=window.NFRealistic.start({canvas:cv,state:()=>s,layout:Immersion.layout,room:Immersion.room,people:Polish.people,view:()=>({motion,facing,yaw,zoom,camera:Simulation.init(s.world).camera,paused,swing}),objective:st=>st.world.chapter===st.world.zone?(Adventure.mission(st)?.[1]==='recover'&&!Adventure.state(st).missions[st.world.chapter]?.ready?Adventure.location(st):{x:-2,z:-2}):null,onLoss:()=>{if(attempt===generation)fail('Graphics context lost');}});
   if(attempt!==generation){next.dispose();gate();return;}
   actual=next;actual.canvas.style.opacity='0';gate();
  }catch(e){fail(String(e));}
 }
 window.NFRetryRealistic=()=>{
  if(state==='loading')return false;
  // Never require a disk write or reset the campaign just to recreate a WebGL context.
  dispose();clean();write(oldMode,null);native(n=>n?.clearRecovery?.());
  begin(performance.now(),true);return true;
 };
 window.NFForceRecovery=fail;
 window.NFNativeLowMemory=()=>{if(state==='playing'||state==='loading'){if(critical())fail('Android is critically low on available memory');else constrain('Android memory trim');}else pressure=true;};
 draw=()=>{
  const now=performance.now();if(document.hidden)return;
  if(state==='menu'){if(!paused)begin(now);return;}
  if(state==='error'){gate();return;}
  if(!actual)return;
  if(state==='playing'&&paused)return;
  if(now-lastFrame<1000/(window.NFOptions?.graphics().fps||30)-1)return;lastFrame=now;
  if(now-lastCheck>2500){lastCheck=now;const m=memory();if(critical(m)){fail('Android is critically low on available memory');return;}if(low(m)&&!pressure)constrain('Android memory pressure');}
  if(launchKey!==key()){dispose();begin(now);return;}
  try{
   const ready=actual.frame(),st=window.NFVisualStatus;
   if(state==='error')return;
   if(st?.error&&!ready){fail(st.error);return;}
   if(state==='loading'){
    const progress=window.WorldPerformance.startup(st);
    if(progress.detail!==lastStatus){lastStatus=progress.detail;stage('Loading your world',progress.detail,progress.percent);}
    if(ready&&st?.loaded>=1&&st?.preloadComplete===true){
     state='playing';stage('Ready','World loaded',100);actual.canvas.style.opacity='1';mask.hidden=true;cv.style.opacity='0';window.NFAssetGate=false;paused=!$('panel').hidden;touch=[0,0];keys={};motion=0;write(oldMode,null);native(n=>n?.clearRecovery?.());arm();
    }else{
     gate();
     if(now-startAt>120000)fail('Graphics initialization timed out');
    }
   }else if(!ready){fail(st?.error||'Graphics renderer stopped');}
  }catch(e){fail(String(e));}
 };
 retry.onclick=()=>window.NFRetryRealistic();
 $('nf-graphics-copy').onclick=()=>{const ta=$('nf-graphics-report');details.open=true;ta.hidden=false;ta.value=window.NFAdminReportText?.()||JSON.stringify(window.NFVisualStatus,null,2);window.NFCopyDiagnosticReport?.(ta,error);};
 document.addEventListener('visibilitychange',()=>{if(document.hidden){clean();try{persist()}catch{}}else if(state==='playing'||state==='loading'){arm();if(critical())fail('Android is critically low on available memory');else if(low()&&!pressure)constrain('Android memory pressure on resume');}});
 window.addEventListener('pagehide',clean);
 window.NFVisualStatus={state:'Waiting at startup menu',loaded:0,optimizedStart:previousCrash};
})();
