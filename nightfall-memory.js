/* NightFall: local, append-only event memory for each individual save slot. */
(()=>{'use strict';
  if(window.NightFallMemory)return;
  const DATABASE='nightfall-story-memory',STORE='events',VERSION=1;
  let opening=null;
  const importedRuns=new Set();
  const wordSet=text=>new Set((String(text||'').toLowerCase().match(/[a-z]{3,}/g)||[]).filter(w=>!STOP.has(w)));
  const STOP=new Set('the and are you your with from that this into they them then have just what when where were there their about would could should after before while again will does said says been also very only here next story scene chapter year years age teen childhood narrator someone something everything'.split(' '));
  const clip=(value,max)=>String(value||'').trim().slice(0,max);
  function currentRun(){try{return typeof activeSlotId!=='undefined'&&activeSlotId?String(activeSlotId):''}catch(_){return ''}}
  function open(){
    if(opening)return opening;
    opening=new Promise(resolve=>{
      if(!window.indexedDB){resolve(null);return}
      let req;try{req=indexedDB.open(DATABASE,VERSION)}catch(_){resolve(null);return}
      req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(STORE)){
        const items=db.createObjectStore(STORE,{keyPath:'id'});items.createIndex('run','run',{unique:false});
      }};
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>resolve(null);
      req.onblocked=()=>resolve(null);
    });return opening;
  }
  function rowFor(world,state,run){
    const scene=state?.aiScenes?.[state.scene]||world?.scenes?.[state.scene];if(!scene||!run)return null;
    const last=Array.isArray(state.path)?state.path[state.path.length-1]:null;
    const revision=state.lastDecision?.at||state.aiHistory?.at?.(-1)?.at||state.count||0;
    const dialogue=(Array.isArray(scene.dialogue)?scene.dialogue:[]).filter(d=>d&&d.text).slice(-8).map(d=>({speaker:clip(d.speaker,65),text:clip(d.text,600)}));
    return {id:[run,clip(state.scene,120),String(revision)].join(':'),run,storyId:clip(world?.id,120),story:clip(world?.title,130),
      at:Date.now(),age:Number.isFinite(Number(state.nfLife?.age))?Number(state.nfLife.age):null,
      sceneId:clip(state.scene,120),title:clip(scene.title,140),location:clip(scene.location||'',130),
      action:clip(scene.playerAction||last?.choice||state.lastDecision?.choice,500),
      narration:clip(scene.text,2800),speaker:clip(scene.speaker,70),line:clip(scene.line,500),dialogue,
      flags:clip(JSON.stringify(state.flags||{}),400),relationships:clip(JSON.stringify(state.relationships||[]),900)};
  }
  async function capture(world,state,slotId){
    const run=String(slotId||currentRun());const row=rowFor(world,state,run);if(!row)return false;
    const db=await open();if(!db)return false;
    if(!importedRuns.has(run)){importedRuns.add(run);void importExisting(world,state,run)}
    return new Promise(resolve=>{try{
      const tx=db.transaction(STORE,'readwrite');const req=tx.objectStore(STORE).add(row);
      req.onerror=event=>{if(req.error?.name==='ConstraintError')event.preventDefault()};
      tx.oncomplete=()=>resolve(true);tx.onerror=()=>resolve(false);tx.onabort=()=>resolve(false);
    }catch(_){resolve(false)}});
  }
  async function importExisting(world,state,run){
    const records=[];
    for(const [i,m] of (Array.isArray(state.nfMemories)?state.nfMemories:[]).entries()){
      if(!m||typeof m!=='object')continue;
      records.push({id:run+':previous:'+i,run,at:Number(m.at)||i,storyId:clip(world.id,120),story:clip(world.title,130),age:null,
        sceneId:clip(m.scene,120),title:'Previous story moment',location:'',action:clip(m.action,500),
        narration:clip(m.result,1200),speaker:'Narrator',line:clip(m.dialogue,600),dialogue:[],flags:'',relationships:''});
    }
    for(const [i,action] of (Array.isArray(state.nfLife?.memories)?state.nfLife.memories:[]).entries()){
      records.push({id:run+':life-previous:'+i,run,at:i,storyId:clip(world.id,120),story:clip(world.title,130),age:null,
        sceneId:'',title:'Earlier life moment',location:'',action:clip(action,500),narration:'',speaker:'Narrator',line:'',dialogue:[],flags:'',relationships:''});
    }
    if(!records.length)return;
    const db=await open();if(!db)return;
    await new Promise(resolve=>{try{const tx=db.transaction(STORE,'readwrite');const store=tx.objectStore(STORE);
      for(const record of records){const req=store.add(record);req.onerror=e=>{if(req.error?.name==='ConstraintError')e.preventDefault()}}
      tx.oncomplete=()=>resolve();tx.onerror=()=>resolve();tx.onabort=()=>resolve();
    }catch(_){resolve()}});
  }
  async function recordChat({character='',playerMessage='',reply='',sceneId=''}={}){
    const run=currentRun(),db=await open();if(!run||!db)return false;
    const row={id:[run,'chat',Date.now(),Math.random().toString(36).slice(2,8)].join(':'),run,
      at:Date.now(),storyId:'',story:'Current story conversation',age:null,sceneId:clip(sceneId,120),
      title:'Conversation with '+clip(character,65),location:'',
      action:'You: '+clip(playerMessage,900),narration:clip(reply,1800),
      speaker:clip(character,65),line:clip(reply,600),dialogue:[{speaker:clip(character,65),text:clip(reply,900)}],
      flags:'',relationships:''};
    return new Promise(resolve=>{try{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).add(row);
      tx.oncomplete=()=>resolve(true);tx.onerror=()=>resolve(false);tx.onabort=()=>resolve(false);
    }catch(_){resolve(false)}});
  }
  async function allForRun(run){
    const db=await open();if(!db||!run)return [];
    return new Promise(resolve=>{try{
      const tx=db.transaction(STORE,'readonly');const idx=tx.objectStore(STORE).index('run');
      const req=idx.getAll(IDBKeyRange.only(run));req.onsuccess=()=>resolve((req.result||[]).sort((a,b)=>a.at-b.at));req.onerror=()=>resolve([]);
    }catch(_){resolve([])}});
  }
  function shortEvent(row){
    const age=row.age===null?'':'Age '+row.age+' · ';
    const people=row.dialogue?.map(d=>d.speaker+': '+d.text).join(' | ')||row.line||'';
    return age+clip(row.title,90)+' — '+(row.action?'Action: '+clip(row.action,120)+'. ':'')+
      clip(row.narration,260)+(people?' · '+clip(people,170):'');
  }
  async function recall({action='',sceneText='',character='',limit=8}={}){
    const run=currentRun(),all=await allForRun(run);
    if(!all.length)return '';
    // A character must not inherit narrator knowledge or private conversations
    // they were not present for. Uncertain observations are conservatively left out.
    const visible=character?all.filter(row=>[row.speaker,...(row.dialogue||[]).map(d=>d.speaker)]
      .some(name=>String(name||'').toLowerCase()===String(character).toLowerCase())):all;
    if(!visible.length)return '';
    const query=wordSet([action,sceneText,character].join(' ')),latest=visible.slice(-3);
    const highlighted=/promis|gift|necklace|keepsake|secret|first|remember|friend|injur|scar|birth|love|hate|betray|name|learn|pet|letter|photograph|ring|toy|child/i;
    const ranked=visible.slice(0,-3).map((row,i)=>{
      const words=wordSet([row.action,row.title,row.narration,row.line,...(row.dialogue||[]).map(d=>d.text)].join(' '));
      let score=0;for(const w of query)if(words.has(w))score+=2;
      if(highlighted.test(row.action+' '+row.narration))score+=1;
      return {row,score,i};
    }).sort((a,b)=>b.score-a.score||b.i-a.i);
    const chosen=new Map();
    for(const e of latest)chosen.set(e.id,e);
    const count=Math.max(4,Math.min(12,Number(limit)||8));
    for(const e of ranked){if(chosen.size>=count)break;if(e.score>0)chosen.set(e.row.id,e.row)}
    // An older meaningful event remains available even when the newest words
    // do not directly mention it; this enables genuine long-range callbacks.
    if(chosen.size<count){const older=ranked.find(e=>e.score>0&&e.i<visible.length/2)||ranked.find(e=>highlighted.test(e.row.action+' '+e.row.narration));if(older)chosen.set(older.row.id,older.row)}
    for(const e of ranked){if(chosen.size>=count)break;chosen.set(e.row.id,e.row)}
    return [...chosen.values()].sort((a,b)=>a.at-b.at).map(shortEvent).join('\n').slice(-3600);
  }
  async function count(){return (await allForRun(currentRun())).length}
  async function clearAll(){
    const db=await open();if(!db)return false;
    return new Promise(resolve=>{try{
      const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).clear();
      tx.oncomplete=()=>{importedRuns.clear();resolve(true)};
      tx.onerror=()=>resolve(false);tx.onabort=()=>resolve(false);
    }catch(_){resolve(false)}});
  }
  window.NightFallMemory={capture,recordChat,recall,count,clearAll,version:'1.1',storage:'IndexedDB',private:true};
})();
