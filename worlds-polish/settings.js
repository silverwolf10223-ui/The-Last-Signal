'use strict';
(()=>{
 const values={preset:['low','balanced','high','ultra'],fps:[30,60],shadows:['auto','off','on'],range:['auto','short','medium','long']};
 let tab='Graphics';const titleCase=x=>String(x).charAt(0).toUpperCase()+String(x).slice(1);
 function pick(p,label,list,value,change){const l=document.createElement('label');l.className='nf-setting';l.append(document.createTextNode(label));const sel=document.createElement('select');sel.setAttribute('aria-label',label);for(const a of list){const o=document.createElement('option');o.value=String(a);o.textContent=titleCase(a);sel.append(o);}sel.value=String(value);sel.onchange=()=>{change(sel.value);persist();};l.append(sel);p.append(l);}
 function toggle(p,label,get,set){const b=btn(label+': '+(get()?'On':'Off'),()=>{set(!get());persist();b.textContent=label+': '+(get()?'On':'Off')});p.append(b);}
 function show(which=tab){tab=which;const p=panel('Settings'),tabs=document.createElement('div');tabs.className='nf-settings-tabs';for(const n of ['Graphics','Controls','Gameplay','Audio']){const b=btn(n,()=>show(n));if(n===tab)b.classList.add('primary');tabs.append(b);}p.append(tabs);const g=NFOptions.graphics(),exp=Expansion.init(s.world),sim=Simulation.init(s.world);
 if(tab==='Graphics'){const info=para(p,'Close-up detail increases as you zoom in. Distant characters and vegetation require less processing.');info.className='nf-settings-info';
 pick(p,'Graphics quality',values.preset,g.preset,v=>{g.preset=v;g.shadows='auto';g.range='auto';s.world.settings.quality=v==='low'?'low':'balanced';persist();show('Graphics')});
 pick(p,'Frame rate target',values.fps,g.fps,v=>g.fps=Number(v));
 pick(p,'Shadows',values.shadows,g.shadows,v=>g.shadows=v);
 pick(p,'View distance',values.range,g.range,v=>g.range=v);
 const st=window.NFVisualStatus||{};const summary=para(p,'Current renderer: '+(st.state||'Waiting')+' · '+(st.resolution||'Resolution available in world'));summary.className='nf-graphics-summary';
 p.append(btn('Graphics recovery mode',()=>{if(persist()){try{localStorage.setItem('nightfall.worlds.graphics.safe.v14','1');localStorage.removeItem('nightfall.worlds.graphics.active.v14')}catch{}location.reload()}}),btn('Restart full 3D graphics',()=>{try{NightFallNative.clearRecovery();NightFallNative.markGraphicsActive(false)}catch{}try{localStorage.removeItem('nightfall.worlds.graphics.safe.v14');localStorage.removeItem('nightfall.worlds.graphics.active.v14')}catch{}if(persist())location.reload()}));
 }else if(tab==='Controls'){pick(p,'Camera mode',['third-person','isometric','first-person'],sim.camera,v=>sim.camera=v);const l=document.createElement('label');l.className='nf-setting';l.textContent='Camera sensitivity';const slider=document.createElement('input');slider.type='range';slider.min='.4';slider.max='1.8';slider.step='.1';slider.value=g.sensitivity||1;slider.setAttribute('aria-label','Camera sensitivity');slider.onchange=()=>{g.sensitivity=Number(slider.value);persist()};l.append(slider);p.append(l);para(p,'Drag the game view to rotate the camera. Pinch with two fingers, or use + / − to zoom.');p.append(btn('Reset camera',()=>{yaw=0;zoom=1;toast('Camera reset')}));}
 else if(tab==='Gameplay'){pick(p,'Difficulty',['relaxed','normal','hard','hardcore'],s.world.settings.difficulty,v=>s.world.settings.difficulty=v);toggle(p,'Autosave',()=>s.world.settings.autosave!==false,v=>s.world.settings.autosave=v);toggle(p,'Battery saving',()=>!!exp.settings.battery,v=>{exp.settings.battery=v;if(v){g.preset='low';g.fps=30;g.shadows='off'}});toggle(p,'Permadeath',()=>!!exp.settings.permadeath,v=>exp.settings.permadeath=v);}
 else if(tab==='Audio'){toggle(p,'Sound effects',()=>!!sim.audio,v=>sim.audio=v);}
 p.append(btn('Character creator',()=>window.NFCreator()),btn('Return to game',closePanel),btn('Pause menu',()=>hub()));
 }
 settings=()=>show('Graphics');$('settings').onclick=settings;
 const fingers=new Map();let pinch=null;
 cv.onpointerdown=e=>{if(paused)return;e.preventDefault();fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});try{cv.setPointerCapture(e.pointerId)}catch{}if(fingers.size===2){const [a,b]=[...fingers.values()];pinch={distance:Math.max(15,Math.hypot(a.x-b.x,a.y-b.y)),zoom}}};
 cv.onpointermove=e=>{const old=fingers.get(e.pointerId);if(!old||paused)return;fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(fingers.size===2&&pinch){const [a,b]=[...fingers.values()];zoom=Math.max(.30,Math.min(2.6,pinch.zoom*pinch.distance/Math.max(15,Math.hypot(a.x-b.x,a.y-b.y))));}else if(fingers.size===1&&!pinch){yaw+=(e.clientX-old.x)*.006*(NFOptions.graphics().sensitivity||1)}};
 const release=e=>{fingers.delete(e.pointerId);pinch=null};cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=release;
 cv.onwheel=e=>{e.preventDefault();zoom=Math.max(.30,Math.min(2.6,zoom+Math.sign(e.deltaY)*.12))};
 window.addEventListener('blur',()=>{fingers.clear();pinch=null});
})();
