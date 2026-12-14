'use strict';
(() => {
 const originalDraw=draw, priorSettings=settings;
 const marker='nightfall.worlds.graphics.active.v14', modeKey='nightfall.worlds.graphics.safe.v14';
 const read=k=>{try{return localStorage.getItem(k)}catch{return null}}, write=(k,v)=>{try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch{}};
 let recovery=!!read(marker),safe=recovery||read(modeKey)==='1',actual=null,loading=false,started=false,lastFrame=0,lastCheck=0,startAt=0,lastStatus='',launchGenre='',launchAvatar='';
 const mask=document.createElement('section');mask.id='nf-startup';mask.className='nf-startup';mask.hidden=true;
 mask.innerHTML='<div class="nf-start-card"><div class="nf-brand">NIGHTFALL <span>WORLDS</span></div><h2 id="nf-phase">Preparing your adventure</h2><p id="nf-load-info">Reading local game data…</p><progress id="nf-load-progress" max="100" value="0"></progress><p class="nf-note">Your save is kept separate from graphics assets.</p><button id="nf-safe">Use lightweight recovery graphics</button></div>';
 document.body.append(mask);
 const phase=$('nf-phase'),info=$('nf-load-info'),bar=$('nf-load-progress');
 function stage(p,t,v){phase.textContent=p;info.textContent=t;bar.value=v;}
 function show(){mask.hidden=false;}
 function hide(){mask.hidden=true;}
 function clean(){write(marker,null);}
 function arm(){if(!safe)write(marker,'loading-or-playing');}
 function low(){const m=nativeMemory();return m&&!m.error&&(m.deviceLowMemory||(Number.isFinite(m.deviceAvailableBytes)&&m.deviceAvailableBytes<Math.max(192*1048576,(m.deviceLowThresholdBytes||0)+48*1048576)));}
 function recover(reason){
  safe=true;write(modeKey,'1');clean();loading=false;started=true;
  if(actual){try{actual.dispose()}catch{}actual=null;}
  cv.style.opacity='1';window.NFVisualStatus={state:'Recovery graphics active',error:reason};hide();paused=false;touch=[0,0];keys={};motion=0;toast('Lightweight recovery graphics: '+reason);
 }
 $('nf-safe').onclick=()=>recover('Selected by player');
 function begin(now){
  started=true;launchGenre=s.world.genre;launchAvatar=s.world.visualAvatar||'ethan';
  if(safe||low()){recover(recovery?'Previous graphics session did not close cleanly':safe?'Recovery mode selected':'Android reports low available memory');return;}
  loading=true;paused=true;touch=[0,0];keys={};motion=0;startAt=now;arm();show();stage('Loading your adventure','Preparing the world and graphics renderer…',10);
  try{actual=window.NFRealistic.start({canvas:cv,state:()=>s,layout:Immersion.layout,room:Immersion.room,people:Polish.people,view:()=>({motion,facing,yaw,zoom,camera:Simulation.init(s.world).camera,paused,swing}),objective:state=>state.world.chapter===state.world.zone?(Adventure.mission(state)?.[1]==='recover'&&!Adventure.state(state).missions[state.world.chapter]?.ready?Adventure.location(state):{x:-2,z:-2}):null,onLoss:()=>recover('Graphics context lost')});actual.canvas.style.opacity='0';}
  catch(e){recover(String(e));}
 }
 draw=()=>{
  const now=performance.now();
  if(document.hidden)return;
  if(!started){if(paused)return;begin(now);return;}
  if(safe){if(!paused&&now-lastFrame>=50){lastFrame=now;originalDraw();}return;}
  if(!actual)return;
  if(!loading&&paused)return;
  if(now-lastFrame<1000/30)return;lastFrame=now;
  if(now-lastCheck>2500){lastCheck=now;if(low()){recover('Android is running low on available RAM');return;}}
  if(launchGenre!==s.world.genre||launchAvatar!==(s.world.visualAvatar||'ethan')){
   // Reload to release the old graphics session rather than accumulating model caches.
   if(persist()){clean();location.reload();return;}
  }
  try{
   const ready=actual.frame(),st=window.NFVisualStatus;
   if(loading){
    if(st?.error&&st?.loaded===0){recover(st.error);return;}
    const count=st?.loaded||0;const text=count?'Character assets ready: '+count+' · finishing scene':'Loading character textures and animations one at a time';
    if(text!==lastStatus){lastStatus=text;stage('Loading your adventure',text,count?Math.min(90,55+count*12):35);}
    if(ready&&count>=2){loading=false;stage('Ready','World loaded',100);actual.canvas.style.opacity='1';cv.style.opacity='0';hide();paused=false;touch=[0,0];keys={};motion=0;arm();}
    else if(now-startAt>60000){recover('Graphics initialization timed out');}
   }else if(!ready){recover(st?.error||'Graphics renderer stopped');}
  }catch(e){recover(String(e));}
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden){clean();try{persist()}catch{}}else if(started&&!safe){arm();if(low())recover('Low memory on resume');}});
 window.addEventListener('pagehide',clean);
 // The normal main menu is intentionally accessible before any GPU context or models are created.
 window.NFVisualStatus={state:safe?'Recovery mode available':'Waiting at startup menu',loaded:0};
 const initial=$('panel');const note=para(initial,recovery?'Previous graphics session ended unexpectedly. Recovery mode is selected.':'Graphics load only when you enter the world.');note.className='muted';
 initial.append(btn('Start in lightweight recovery mode',()=>{safe=true;write(modeKey,'1');closePanel();}),btn('Try optimized 3D graphics',()=>{safe=false;recovery=false;write(modeKey,null);clean();closePanel();}));
 settings=()=>{priorSettings();const p=$('panel');sectionTitle(p,'Graphics recovery');para(p,safe?'Lightweight recovery graphics selected.':'Optimized 3D graphics selected.');p.append(btn('Use lightweight graphics next launch',()=>{if(persist()){write(modeKey,'1');clean();location.reload();}}),btn('Try optimized 3D next launch',()=>{if(persist()){write(modeKey,null);clean();location.reload();}}));sectionTitle(p,'3D character appearance');for(const name of ['ethan','emma','hannah','andre','carlos','mei','priya','leo','mia','noah'])p.append(btn((s.world.visualAvatar===name?'✓ ':'')+name,()=>{s.world.visualAvatar=name;persist();settings();}));};$('settings').onclick=settings;
})();