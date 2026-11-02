/* NightFall · Life Mode 1.4 · AI-powered one-year continuity. */
(function () {
  'use strict';
  if (window.NightFallLifeMode) return;

  const LIFE_ID = 'nightfall-my-life';
  // One adult/ecchi story (Velvet Roommates), one non-explicit romance, one RPG.
  const SIDE_IDS = ['nightfall-koneko-vain', 'nightfall-dungeon', 'velvet-roommates'];
  const IMAGE_MODE_KEY = 'tls_scene_source_v27';
  const MAX_GENERATED_SCENES = 600;
  const $ = id => document.getElementById(id);

  const lifeWorld = {
    id: LIFE_ID, title: 'My Life · Seventeen', genre: 'Life simulation · Your story',
    tone: 'romance', hero: 'You', start: 'start',
    desc: 'Start at age seventeen. Your friendships, decisions and relationships shape the years ahead.',
    tags: ['Main story', 'Your decisions'], stats: ['AGE', 'MEMORIES'],
    scenes: {
      start: {
        label: 'TEEN YEARS · AGE 17', title: 'Chapter One: The Year Before Everything Changes',
        speaker: 'Narrator', line: 'The last school bell rings, and someone calls your name.',
        text: 'Rain slides down the windows of Greyhaven Secondary as the final bell rings. You are seventeen, caught between familiar school routines and a future everyone keeps asking you to decide. At your locker, a classmate pauses as if they have something important to say, while a message from home lights up your phone. The ordinary afternoon suddenly feels like the beginning of something new.',
        choices: [], visualPrompt: 'Cinematic hand-painted anime scene in Greyhaven Secondary school, seventeen-year-old student seen from behind at school lockers, wet rainy windows, classmate waiting nearby, reflective late-afternoon lighting, subtle drama, no visible text.'
      }
    }
  };

  // Kept for an existing age-zero save that is still on the original first
  // scene. New games never use this opening and begin at age seventeen.
  const legacyBirthOpening = {
    label:'AGE 0 · THE DAY YOU ARE BORN',title:'Chapter One: First Breath',
    speaker:'Mira · Your mother',line:'“Hello, little one. We have been waiting for you.”',
    text:'Rain taps softly against a hospital window in the town of Greyhaven. A new life begins beneath the warm glow of a bedside lamp. Your mother, Mira, cradles you for the first time. Rowan, your father, stands close enough to catch every tiny movement, smiling through exhausted tears. You cannot understand their words yet, but you know warmth, sound, and the rhythm of a heartbeat. Your story starts here. What do you do?',
    choices:[],visualPrompt:'Tender anime illustration, newborn held by mother in a softly lit hospital room, rain on window, father nearby, hopeful intimate atmosphere.'
  };

  function preserveLegacyOpening() {
    if(selected?.id!==LIFE_ID||state.scene!=='start'||Number(lifeData().age)!==0)return;
    state.aiScenes ||= {};
    if(!state.aiScenes.start)state.aiScenes.start={...legacyBirthOpening};
  }

  const konekoWorld = {
    id: 'nightfall-koneko-vain', title: 'Koneko & Vain · Collision Course',
    genre: 'Supernatural · Enemies to lovers', tone: 'romance', audience: 'adult',
    hero: 'Koneko', start: 'start',
    desc: 'She hunts the one man she cannot stand. He is powerful, infuriating, and hiding a truth that could change everything.',
    tags: ['Slow burn romance', 'Superpowers', '18+ themes · non-explicit'],
    stats: ['RESOLVE', 'TRUST'],
    scenes: {
      start: {
        label: 'CHAPTER 1 · NIGHT ROOFTOPS', title: 'Collision Course',
        speaker: 'Vain', line: '“If you wanted another conversation, Koneko, you could have just asked.”',
        text: 'The rain-slick rooftops of a city alive with violet neon become your hunting ground. Koneko leaps across the narrow gap between buildings, electric power crackling around her fingers. Ahead, Vain turns and flashes the kind of smile that could start a war. He has stolen something that belongs to her, and he is almost certainly enjoying the chase. When Koneko lands directly in his path, the air trembles with two opposing powers. Neither intends to back down. Neither knows how complicated this rivalry is about to become.',
        choices: [
          ['CONFRONT', 'Demand he return what he took', 'confront'],
          ['ATTACK', 'Force him to take this seriously', 'attack'],
          ['QUESTION', 'Ask what he really wants', 'question']
        ]
      },
      confront: {label:'CHAPTER 1 · THE DEMAND',title:'A Dangerous Bargain',speaker:'Koneko',line:'“Give it back. Right now.”',text:'Vain stops smiling. For an instant his expression betrays something almost like regret. He holds up the silver object, but does not surrender it. “Someone else is looking for this,” he says. “And I would rather have you angry at me than dead.” The distance between you has suddenly become very small.',choices:[['LISTEN','Hear him out','question'],['REACH','Try to take it back','attack']]},
      attack: {label:'CHAPTER 1 · CLASH OF POWERS',title:'The Distance Between Enemies',speaker:'Vain',line:'“You always make an entrance.”',text:'Koneko strikes. Vain catches the surge in a shield of dark-blue light, but does not strike back. The rooftop tiles fracture under the force. When the energy fades, he is still standing close enough to speak quietly. His restraint is more aggravating than a counterattack.',choices:[['QUESTION','Demand an explanation','question'],['PRESS','Refuse to let him escape','confront']]},
      question: {label:'CHAPTER 1 · THE SECRET',title:'A Truth Neither Wanted',speaker:'Vain',line:'“The person who hired you is lying.”',text:'Vain finally gives you an answer instead of another joke. A dangerous third party wants the stolen artifact, and both of you have been manipulated into colliding here. The city glows far below. Koneko still does not trust him. That might be a problem, because footsteps are gathering on the stairs behind you.',choices:[['ALLY','Form a temporary truce','confront'],['RUN','Escape over the rooftops','attack']]}
    }
  };

  const dungeonWorld = {
    id:'nightfall-dungeon',title:'The Hollow Keep · Dungeon Chronicle',
    genre:'Dungeon RPG · Fantasy adventure',tone:'fantasy',audience:'all',
    hero:'You',start:'start',stats:['HP','LEVEL','AGILITY'],
    desc:'Explore an ancient fortress, build a hero, and let actual d20 rolls decide every risky action. Your character and loot persist in this story alone.',
    tags:['Dungeon story','Dice and skill checks','Persistent equipment'],
    scenes:{
      start:{label:'THE HOLLOW KEEP · ENTRANCE',title:'The Stone Door',speaker:'Narrator',
        line:'A scrape of steel echoes somewhere beyond the threshold.',
        text:'Cold rain drips from the iron gate of the Hollow Keep. A weathered sword rests in its sheath at your hip and a torch illuminates old footprints on the stone. Past the archway, a cave raider patrols a narrow hall. You have time to decide whether to slip past, speak, or draw your sword. Your strength, agility and other abilities will determine what happens when you attempt something risky.',
        choices:[['SNEAK','Slip into the shadows and try to pass','start'],['FIGHT','Draw your sword and swing at the raider','start'],['TALK','Call out and ask the raider what they want','start']],
        visualPrompt:'Hand-painted realistic anime fantasy illustration of a rain-soaked fortress entry, traveler with sheathed steel sword and torch, distant armored raider by a stone arch, tense torchlight, no writing'
      }
    }
  };

  function lifeData() {
    if (!state.nfLife || typeof state.nfLife !== 'object') {
      // Very old saves may have the age in the saved scene but no nfLife object.
      // Restore that age rather than unexpectedly restarting the player at 0.
      const scene=typeof tlsScene==='function'?tlsScene(state.scene):null;
      // A pre-update save at the original start must remain age 0. New runs
      // explicitly store age 17 when they are created and never enter here.
      const shown=state.scene==='start'?null:String(scene?.label||'').match(/\bAGE\s*(\d{1,3})\b/i);
      state.nfLife = {age:shown?Number(shown[1]):0,turns:0,memories:[],timeline:[]};
    }
    if(!Array.isArray(state.nfLife.memories)) state.nfLife.memories=[];
    if(!Array.isArray(state.nfLife.timeline)) state.nfLife.timeline=[];
    const age=Number(state.nfLife.age);
    if(!Number.isFinite(age)||age<0)state.nfLife.age=0;
    return state.nfLife;
  }

  function ageLabel(age) {
    if (age === 0) return 'Newborn · Age 0';
    if (age < 3) return 'Toddler · Age ' + age;
    if (age < 13) return 'Childhood · Age ' + age;
    if (age < 18) return 'Teen Years · Age ' + age;
    if (age < 65) return 'Adulthood · Age ' + age;
    return 'Later Life · Age ' + age;
  }

  function nextAge(current) {
    // Old milestones skipped birthdays (3 -> 5, 18 -> 21, 30 -> 40, etc.).
    // A tap is precisely one birthday, including on old saved playthroughs.
    const value = Number(current);
    return (Number.isFinite(value) ? Math.max(0,Math.floor(value)) : 0) + 1;
  }

  // Older static milestones are retained for compatibility with existing saves.
  // They are NOT selected when aging: they jumped between unrelated settings
  // and treated unspecified ages as age 100.
  const LIFE_MILESTONES = {
    1:['First Steps Toward Tomorrow','Mira · Your mother','“There you go, little one. I have you.”','Sunlight lies across the living-room rug in Greyhaven. Mira crouches a few steps away, arms open as you wobble upright beside the sofa. Rowan watches from the doorway, afraid even to breathe as your small feet carry you toward her. When you stumble, warm hands catch you, and your family celebrates a victory no one else in the world will remember quite like this.'],
    2:['The World Within Reach','Rowan · Your father','“Show me what you found.”','The garden gate clicks in the afternoon breeze. You have discovered a bright blue feather beneath the apple tree and insist on carrying it all the way indoors. Rowan kneels to inspect your treasure, then helps you choose a place to keep it. You are beginning to discover that every corner of home can hold a new mystery.'],
    3:['A Voice of Your Own','Mira · Your mother','“Tell me what happened. I’m listening.”','Rain has stopped over Greyhaven’s little playground. Another child has taken the red toy you were reaching for, and this time you know how to tell someone why it matters. Mira listens without deciding for you. The other child looks back, uncertain, and you have your first chance to solve a problem with words.'],
    5:['The First School Morning','Rowan · Your father','“You can be nervous and brave at the same time.”','A new backpack hangs from your shoulders as you stand beneath the colorful sign outside Greyhaven Primary. Rowan straightens the straps while the classroom fills with unfamiliar laughter. Beyond the doorway, a teacher welcomes you by name and an empty chair waits beside another child. For the first time, a whole day of your life will belong partly to people you have not met yet.'],
    7:['The Promise at the Creek','Narrator','The other children wait for your answer.','After school, you follow a narrow path to the creek behind Greyhaven. Two classmates disagree about whether to cross the old stepping stones, and the late light is already turning gold. Their argument stops when you arrive. Your choice here could begin a friendship, or teach you that saying no takes courage of its own.'],
    9:['A Secret Worth Keeping','Mira · Your mother','“Everyone makes mistakes. What matters is what you do next.”','A folded note sits in your pocket as you return from school. Someone trusted you with a secret, and another friend has been asking questions. Over dinner, Mira notices the faraway look in your eyes but gives you room to speak. The people around you are becoming more complicated, and so are the promises you make.'],
    12:['The Summer Before Everything Changes','Rowan · Your father','“You’re growing up. You should get a say in this.”','The last summer before your teenage years stretches across a warm evening in Greyhaven. Your room is crowded with old keepsakes and new interests. Rowan knocks before entering and asks about a decision the family has been discussing. For once, he is asking what you want, and the answer may change what comes next.'],
    14:['A Place Among Strangers','Narrator','A classmate calls your name across the hall.','The secondary-school corridor hums with conversations and slamming lockers. You are no longer the youngest student, but you still remember how it felt to be new. An unexpected invitation and a disagreement between friends arrive on the same afternoon. The person you choose to stand beside may remember it for years.'],
    16:['The Crossroads','Mira · Your mother','“I trust you to think this through.”','Rain glitters on the streets outside the school as plans for the next few years begin to feel real. A teacher has offered you an opportunity that would demand time and sacrifice. At home, Mira lays the letter beside your dinner plate. She does not tell you which future to choose; she wants to hear your own reasons.'],
    18:['Your Own Beginning','Rowan · Your father','“Whatever you choose, this is your life.”','Greyhaven looks different on the morning you turn eighteen. The familiar streets are still there, but the possibilities beyond them suddenly seem within reach. Rowan helps carry a box down the hallway while Mira keeps finding small reasons to delay goodbye. Whether you leave, stay, study, or begin work, you get to decide the first step.'],
    21:['The Shape of Independence','Narrator','A new message lights up your phone.','Three years of adult decisions have changed your daily routine. At a quiet café after a long morning, you consider a message offering a difficult but exciting opportunity. Some friendships have grown closer, others have drifted, and Greyhaven still feels like home in surprising moments. Today asks you to decide what deserves your attention.'],
    25:['Something to Build','Narrator','Someone you care about asks what comes next.','An autumn evening settles around your home. You have collected work, friendships, and a few regrets that did not exist when you were younger. A person whose opinion matters to you has asked about your plans for the future. This is not a question with a single correct answer, and you have time to respond honestly.'],
    30:['The Life You Have Chosen','Narrator','The doorbell rings just as you sit down.','The ordinary rhythms of adulthood fill the house, from unfinished errands to the things you choose to make time for. Today brings an unexpected visitor and news that could rearrange those routines. You look around at the life you have built so far. There is still room for change.'],
    40:['An Unexpected Turning Point','Narrator','An old friend recognizes you immediately.','Greyhaven’s town square has changed more than you expected. At a reunion, someone from childhood calls your name, carrying a photograph you have not seen in decades. The picture brings back an old promise, and the conversation reveals a choice you could still make. Growing older has not closed every door.'],
    50:['What Remains Important','Narrator','A familiar voice asks if you have a moment.','The afternoon light reaches a box of letters and photographs that has waited years to be opened. You find reminders of decisions both wonderful and painful. A call interrupts your thoughts, drawing you back to the people who are part of your present. There are new memories still waiting to be made.'],
    65:['A Different Kind of Morning','Narrator','Someone asks you to tell them a story.','You sit beside the window with a warm drink as Greyhaven wakes outside. Your days have a different pace now, but they are not empty. A younger visitor arrives carrying questions about the person you once were. You decide which memory to share, and what lesson it may hold.'],
    80:['The Long View','Narrator','A visitor settles into the chair beside you.','A soft breeze moves the curtains on a peaceful morning. The room holds traces of many chapters: photographs, keepsakes, and the evidence of lives that touched yours. Someone has come to spend the day with you, eager to hear about a moment that still makes you smile. You can choose how to spend this time together.'],
    100:['A Century of Possibilities','Narrator','“What would you like us to remember?”','A century after your first breath, the people gathered around you bring stories of their own. Some memories are clear and others arrive like sunlight through a curtain. Greyhaven has changed, and so have you, but the choices you made still echo through the lives around you. Today is another moment to shape with your words.']
  };
  // Keep the setting from the exact last scene. Annual transitions use only
  // that current scene, not the phone's private archive or an invented chapter.
  function sceneAnchor(previous) {
    if (typeof previous?.nfAnchor === 'string' && previous.nfAnchor.trim())
      return previous.nfAnchor.slice(0,170);
    const text = String(previous?.text || '').replace(/\s+/g,' ').trim();
    const sentences = text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [];
    const useful = sentences.map(s=>s.trim()).filter(s=>s.length>24 &&
      !/^(?:one year passes|a year passes|you are now age|last year:|previously:)/i.test(s));
    // The opening scene establishes place and characters. Generated scenes
    // normally establish the immediate action in their first two sentences.
    return (useful[0] || sentences[0] || previous?.title || 'The last day of your previous year')
      .trim().slice(0,170).replace(/[,;:\s]+$/,'').replace(/[^.!?]$/,'$&.');
  }

  function settingDuringYear(previous) {
    const established = String(previous?.nfSetting ||
      [previous?.location,previous?.title,previous?.text,previous?.line].join(' ')).toLowerCase();
    if (/hospital|newborn|birth|nursery/.test(established))
      return 'During the year, familiar voices and gentle routines have become part of your everyday world.';
    if (/school|classroom|teacher|locker|classmate|academy|campus/.test(established))
      return 'The school year brings familiar faces, and the people involved have had time to react to what happened.';
    if (/rooftop|chase|fight|battle|danger|threat|attack|escape|siren/.test(established))
      return 'The danger of that day has not been erased, although the seasons have continued to change.';
    if (/home|kitchen|house|bedroom|family|mother|father|garden/.test(established))
      return 'Life around home has changed in small ways, without wiping away the events of that day.';
    if (/friend|promise|secret|crush|relationship|confess/.test(established))
      return 'Friendships and feelings have had time to change, but what happened between you still matters.';
    return 'Seasons have changed around the people and places you knew, and the consequences are still part of your life.';
  }

  // Resilient fallback for temporarily unavailable online/local generation.
  // It reads the actual world and recurring cast; no named companion is fixed.
  function nextLifeChapter(age, previous) {
    const oldText=String(previous?.nfNow||previous?.text||'');
    const context=[selected?.genre,selected?.title,oldText,previous?.nfSetting,
      ...(lifeData().memories||[]).slice(-5)].join(' ').toLowerCase();
    const apocalypse=/apocalypse|infected|zombie|outbreak|raider|evacuat|collapse|survivor|wasteland/.test(context);
    const mystery=/mystery|detective|clue|secret|conspir|investigat/.test(context);
    const fantasy=/magic|kingdom|mage|spell|dragon|demon|guild/.test(context);
    const school=/school|classmate|teacher|academy|college|campus|locker/.test(context);
    const phase=Math.max(0,Number(state.count)||0)%3;
    const changes=apocalypse?
      ['During the passing seasons, survivors reorganized and old safe routes became dangerous.','Food and medicine changed hands as rival groups competed for the remaining secure places.','Another wave of migrations redrew the boundaries between safe ground and infected territory.']:
      mystery?['New evidence surfaced during the year, and the unanswered question became harder to ignore.','A person connected to the mystery disappeared from public view while other leads emerged.','The investigation led to a new place and a witness who remembers a crucial detail.']:
      fantasy?['The balance between the local factions shifted over the year.','Old alliances weakened as a new threat appeared beyond the familiar borders.','News from a distant settlement changed the stakes of the conflict.']:
      school?['A new term brought different classrooms, responsibilities, and consequences for old friendships.','Over the year, plans after school became more real and relationships had room to change.','The old school routine gave way to a new season and a difficult choice about the future.']:
      ['Months of small decisions changed the routines and relationships around you.','Over the seasons, an old choice changed what people expected of you.','A new opportunity emerged after a year of familiar places gradually changing.'];
    const locations=apocalypse?['a guarded trading outpost','an abandoned railway station turned shelter','a rooftop lookout above a changed district']:
      mystery?['the archive across town','a quiet station platform','a shuttered storefront holding a new lead']:
      fantasy?['a lantern-lit border village','a market beneath the citadel','a hilltop watch post']:
      school?['a new school-year courtyard','a busy café near campus','the neighborhood bus stop after a long summer']:
      ['a newly opened community square','a quiet path overlooking town','a busy street beyond the old neighborhood'];
    const location=locations[phase];
    const cast=Array.isArray(state.relationships)?state.relationships.filter(p=>p?.name&&
      (typeof window.NightFallContinuity?.validPerson!=='function'||
       window.NightFallContinuity.validPerson(p.name))).slice(0,8):[];
    const former=String(previous?.speaker||'').split(/\s+[·—]/)[0].trim();
    const ongoing=cast.find(p=>p.name.toLowerCase()===former.toLowerCase())||
      cast.sort((x,y)=>(Number(y.friendship)||0)+(Number(y.romance)||0)-
        (Number(x.friendship)||0)-(Number(x.romance)||0))[0];
    const familiar=ongoing?.name||(/^(Narrator|You|Unknown|Someone|Character)$/i.test(former)?'':former);
    const thread=familiar?
      familiar+' remains part of your story, though your relationship has had a whole year to evolve. ':
      'The people you met have had time to respond to your past choices. ';
    const recap=changes[phase]+' '+thread+'The memory of '+sceneAnchor(previous).replace(/[.!?]$/,'')+' still influences what comes next.';
    const narrative='One year later, at '+location+', the world looks different from the moment you left behind. '+
      (familiar?familiar+' is nearby as ':'You arrive just as ')+
      'a new development pulls your attention toward the next decision. '+
      'What happened during the year has consequences you can see, and the next move belongs to you.';
    return {title:'Age '+age+' · A New Chapter',speaker:familiar||'Narrator',
      line:familiar?'“A lot happened while the seasons changed.”':'The next chapter begins here.',
      recap,narrative,location,setting:changes[phase],changes:[changes[phase]],
      anchor:narrative.slice(0,160),recapAnchor:sceneAnchor(previous),
      visualPrompt:'One year later at '+location+'. A changed environment with evidence of the past year. '+
        (familiar?'Continuing character: '+familiar+'. ':'')+narrative.slice(0,260)};
  }

  // Collect the current playthrough, not a prewritten cast or a generic setting.
  function timeSkipContext(previous, info, nextYear) {
    const clip=(value,length=500)=>String(value??'').replace(/\s+/g,' ').trim().slice(0,length);
    const recentIds=(state.path||[]).slice(-9).map(p=>p.to);
    const seen=new Set(), recentScenes=[];
    for(const id of recentIds){
      const scene=state.aiScenes?.[id]||selected?.scenes?.[id];
      if(!scene||seen.has(id))continue;
      seen.add(id);
      recentScenes.push({title:clip(scene.title,110),location:clip(scene.location||scene.nfSetting,140),
        narrative:clip(scene.nfNow||scene.text,550)});
    }
    const relationships=(state.relationships||[]).filter(p=>p?.name&&
      (typeof window.NightFallContinuity?.validPerson!=='function'||
       window.NightFallContinuity.validPerson(p.name))).map(p=>({
      name:clip(p.name,65),status:clip(p.status,45),
      trust:p.trust,friendship:p.friendship,romance:p.romance
    }));
    const items=(state.items||[]).filter(i=>i?.qty>0).map(i=>({
      name:clip(i.name,70),location:clip(i.location,40)
    }));
    const character=window.NightFallCharacter?.get?.()||{};
    const hero=clip(state.playerName||state.character?.name||character.name||selected.hero||'You',80);
    return {
      story:clip(selected.title,150),genre:clip(selected.genre,100),hero,
      previousAge:info.age,nextAge:nextYear,
      audienceAge:Number(localStorage.getItem('tls_age')||0)||undefined,
      current:{title:clip(previous.title,120),label:clip(previous.label,100),
        location:clip(previous.location||previous.nfSetting,160),
        speaker:clip(previous.speaker,65),line:clip(previous.line,200),
        narrative:clip(previous.nfNow||previous.text,1150)},
      recentScenes,recentDecisions:(state.path||[]).slice(-9).map(p=>({
        choice:clip(p.choice,190)
      })),
      continuity:{playerName:hero,relationships,inventory:items,
        npcHeld:Object.entries(state.npcInventory||{}).slice(0,25).map(([person,bag])=>({person,items:(Array.isArray(bag)?bag:[]).filter(i=>i?.qty>0).slice(0,25).map(i=>({name:clip(i.name,100),quantity:i.qty}))})).filter(x=>x.items.length),
        onGround:(state.worldItems||[]).filter(i=>i?.qty>0).slice(0,25).map(i=>({name:clip(i.name,100),quantity:i.qty})),
        visualCast:Object.values(state.nfVisualIdentity?.actors||{}).slice(0,15).map(actor=>({
          name:clip(actor.name,70),appearance:clip(actor.appearance,350)})),
        visualCreatures:Object.entries(state.nfVisualIdentity?.creatures||{}).slice(0,10).map(([name,appearance])=>({
          name:clip(name,65),appearance:clip(appearance,350)})),
        memories:(state.nfContinuity?.memories||[]).slice(-12).concat(
          (info.memories||[]).slice(-5).map(event=>({event:clip(event,240)})))},
      pastYears:(info.timeline||[]).filter(x=>x?.recap).slice(-6)
    };
  }

  async function generateYearSkip(previous, info, nextYear) {
    const context=timeSkipContext(previous,info,nextYear);
    const online=(typeof tlsOnlineAI==='function'?tlsOnlineAI():true)&&navigator.onLine!==false;
    if(online){
      const url=typeof tlsApiPath==='function'?tlsApiPath('/api/story-time-skip'):'/api/story-time-skip';
      const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),28000);
      try{
        const response=await fetch(url,{
          method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify(context),signal:controller.signal
        });
        if(!response.ok)throw Error('Time-skip server returned '+response.status);
        const result=await response.json();
        if(typeof result.recap==='string'&&result.recap.length>40&&
            typeof result.narrative==='string'&&result.narrative.length>55)
          return {...result,source:'online'};
        throw Error('Time-skip response was incomplete');
      }catch(e){console.warn('NIGHTFALL LIFE: online year generation unavailable',e.message);}
      finally{clearTimeout(timer);}
    }
    // Optional local model preserves true generation if network is unavailable.
    if(window.TLSOfflineAI?.available?.()&&window.TLSOfflineAI?.modelStatus?.()?.ready){
      try{
        const system='Continue this specific story by exactly ONE YEAR. Do not restart. '+
          'Summarize what happened during the year, evolve existing relationships and the world, '+
          'then open a completely NEW scene at a different location. No fixed companions; use '+
          'only characters actually established. No sexual content involving minors. '+
          'Output RECAP:, LOCATION:, NARRATIVE:, SPEAKER:, LINE:.';
        const prompt=typeof tlsLocalChatPrompt==='function'?
          tlsLocalChatPrompt(system,JSON.stringify(context).slice(-3100)):
          system+'\n'+JSON.stringify(context).slice(-3100);
        const raw=String(await window.TLSOfflineAI.generate(prompt,320));
        const field=(key)=>raw.match(new RegExp('(?:^|\\n)'+key+':\\s*([\\s\\S]*?)(?=\\n(?:RECAP|LOCATION|NARRATIVE|SPEAKER|LINE):|$)','i'))?.[1]?.trim()||'';
        const recap=field('RECAP'),narrative=field('NARRATIVE');
        if(recap.length>35&&narrative.length>55)
          return {title:'Age '+nextYear+' · One Year Later',recap,narrative,
            location:field('LOCATION'),setting:recap,
            speaker:field('SPEAKER')||'Narrator',line:field('LINE'),
            changes:[recap],visualPrompt:narrative.slice(0,480),source:'offline'};
      }catch(e){console.warn('NIGHTFALL LIFE: local year generation unavailable',e.message);}
    }
    return {...nextLifeChapter(nextYear,previous),source:'fallback'};
  }

  function mainSceneFallback(action, info, earlier) {
    const words = action.toLowerCase();
    if (info.age === 0) {
      if (/cry|scream|wail|sound/.test(words)) return 'Your cry rings through the room, startling Rowan into a nervous laugh. Mira draws you closer, rocking you until the sharp sound settles into a quiet breath. The adults exchange a look: even this tiny sound already matters to them.';
      if (/reach|grab|touch|hand|finger/.test(words)) return 'Your tiny hand closes around one of Mira’s fingers. She pauses, surprised by the strength of your grip. Rowan leans forward to see. You cannot name the feeling, but a first connection settles into place.';
      return 'You make your first small attempt: ' + action.replace(/[.!?]+$/, '') + '. The world responds with warmth, movement, and a voice nearby. Mira notices and reacts gently, turning this tiny moment into something your family will remember.';
    }
    if (info.age < 6) return 'You try to ' + action.replace(/[.!?]+$/, '') + '. The day does not go exactly as you expect. Mira listens closely, giving you room to explore while making sure you are safe. Something new catches your attention and leaves you curious about what tomorrow might bring.';
    if (info.age < 18) return 'You decide to ' + action.replace(/[.!?]+$/, '') + '. Someone nearby notices and responds; a conversation follows, bringing a small but real consequence. The experience begins to shape what kind of person you want to become.';
    return 'You act on your decision: ' + action.replace(/[.!?]+$/, '') + '. Your choice changes the mood around you and opens a new possibility. The people who know you will remember how you handled this moment.';
  }

  function parseModelText(raw) {
    const text = typeof tlsParseGeneratedText === 'function' ? tlsParseGeneratedText(raw) : String(raw || '');
    const narrative = text.match(/(?:^|\n)NARRATIVE:\s*([\s\S]*?)(?=\n(?:LINE|SPEAKER|TITLE):|$)/i)?.[1] || text.replace(/^LINE:[^\n]*\n?/i, '');
    const line = text.match(/(?:^|\n)LINE:\s*([^\n]+)/i)?.[1] || '';
    const speaker = text.match(/(?:^|\n)SPEAKER:\s*([^\n]+)/i)?.[1] || '';
    return {narrative:narrative.replace(/\s+/g,' ').trim().slice(0,630), line:line.trim().slice(0,180), speaker:speaker.trim().slice(0,65)};
  }

  async function generatedResponse(action, previous, info, isLife) {
    if (!window.TLSOfflineAI?.available() || !window.TLSOfflineAI?.modelStatus()?.ready) return null;
    let remembered='';
    try{remembered=await window.NightFallMemory?.recall?.({action,sceneText:previous.text,limit:5})||''}
    catch(e){console.warn('NIGHTFALL LIFE: local memory unavailable',e)}
    const system = isLife
      ? 'Narrate the NEXT grounded realistic life-simulation scene, never the introduction. Obey recorded equipment ownership, locations, physical states, money, health and NPC schedules. No one can conjure tools, teleport, recover from injury instantly, or know events they never witnessed. Only introduce supernatural powers if the player deliberately selected a supernatural story premise. Respect the protagonist age and newborn limitations. Family members remember small details; characters know only what they witnessed or were told. Do not age the hero unless explicitly instructed. Never sexualize minors. 2-4 concise sentences with natural dialogue, no lists. Output NARRATIVE:, SPEAKER:, LINE:.'
      : 'Narrate the NEXT slow-burn anime scene. Respect the chosen action, world, small memories and character knowledge. Use 2-4 short sentences and natural dialogue. Romance may be emotional but never explicit. Output NARRATIVE:, SPEAKER:, LINE:.';
    const simulation=window.NightFallSimulation?.context?.(state,selected,action);
    const context = 'Story: ' + selected.title + '\nHero: ' + selected.hero + '\nScene: ' + previous.title + '\nRecent narration: ' + previous.text.slice(-390) + '\nPlayer action: ' + action + (isLife ? '\nCurrent age: ' + info.age + '\nAge stage: ' + ageLabel(info.age) + '\nRecent actions: ' + info.memories.slice(-3).join(' | ') : '\nRecent choices: ' + (state.path || []).slice(-3).map(p => p.choice).join(' | '))+'\nRelevant private on-device memories: '+remembered.slice(-650)+'\nAuthoritative world: '+JSON.stringify(simulation||{}).slice(0,1700);
    const prompt = typeof tlsLocalChatPrompt === 'function' ? tlsLocalChatPrompt(system, context) : system + '\n' + context;
    const parsed = parseModelText(await window.TLSOfflineAI.generate(prompt, 200));
    return parsed.narrative.length > 35 ? parsed : null;
  }

  let busy = false;
  async function act(action, advanceTime = false) {
    if (busy || !selected || !$('game') || $('game').classList.contains('hide')) return;
    action = String(action || '').trim().slice(0,450);
    if (!action) {setActionStatus('Describe what you do, say, or try.');return;}
    const isLife = selected.id === LIFE_ID;
    const info = isLife ? lifeData() : {};
    const previous = tlsScene(state.scene) || selected.scenes.start;
    busy = true;
    const send = $('nfActionSend'), skip = $('nfTimeSkip');
    if (send) send.disabled = true;
    if (skip) skip.disabled = true;
    setActionStatus('The story is responding…');
    try {
      const ageBefore = isLife ? info.age : null;
      const newAge = isLife && advanceTime ? nextAge(info.age) : info.age;
      let answer = null;
      let usedAi = false;
      if (isLife && advanceTime) {
        setActionStatus('Simulating the next year and the changes in your world…');
        answer = await generateYearSkip(previous,info,newAge);
        usedAi = answer.source === 'online' || answer.source === 'offline';
      } else try {answer = await generatedResponse(action, previous, info, isLife);usedAi = !!answer;}
      catch (error) {console.warn('NIGHTFALL LIFE: local narration unavailable', error.message);}
      if (!answer && !isLife && Array.isArray(previous.choices) && previous.choices.length) {
        // Side stories remain playable if the separate local conversation model is missing.
        const tokens = action.toLowerCase().match(/[a-z]{3,}/g) || [];
        const scored = previous.choices.map(c => ({c, score:tokens.filter(t => String(c[1]).toLowerCase().includes(t)).length})).sort((a,b) => b.score - a.score);
        const best = scored[0]?.c;
        if (best && tlsScene(best[2])) {
          choose(best[2], action);
          setActionStatus('Followed an authored story path. Install the text AI for fully free-form reactions.');
          return;
        }
      }
      if (!answer) answer = {narrative:mainSceneFallback(action, info, previous),speaker:isLife ? (info.age < 6 ? 'Mira · Your mother' : 'Narrator') : previous.speaker,line:isLife ? (info.age < 6 ? '“I’m right here.”' : '“So what happens next?”') : previous.line};
      if (isLife && advanceTime) info.age = newAge;
      const grounded=window.NightFallSimulation?.guardScene?.(state,selected,previous,
        {speaker:answer.speaker,narrative:answer.narrative,visualPrompt:answer.visualPrompt},
        {action,mode:'Do'});
      if(grounded){answer.narrative=grounded.narrative;answer.visualPrompt=grounded.visualPrompt||answer.visualPrompt;}
      const sceneId = 'generated-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2,7);
      const sceneNumber = (Number(state.count) || 0) + 1;
      state.aiScenes ||= {};
      state.aiScenes[sceneId] = {
        label:isLife ? ageLabel(info.age).toUpperCase() : ('NEW SCENE · ' + sceneNumber),
        title:isLife ? (advanceTime ? answer.title : 'My Life · ' + ageLabel(info.age)) : selected.title,
        speaker:answer.speaker || previous.speaker || 'Narrator',
        line:answer.line || previous.line || '“And then everything began to change.”',
        itemEvents:Array.isArray(answer.itemEvents)?answer.itemEvents.slice(0,12):[],
        worldEvents:Array.isArray(answer.worldEvents)?answer.worldEvents.slice(0,12):[],
        text:isLife && advanceTime ?
          'DURING THE YEAR\n'+String(answer.recap||'A year passes.').trim()+
          '\n\nONE YEAR LATER\n'+String(answer.narrative||'').trim() :
          answer.narrative,
        ...(isLife && advanceTime ? {
          nfAnchor:String(answer.narrative||'').slice(0,170),
          nfNow:String(answer.narrative||'').slice(0,1600),
          nfRecap:String(answer.recap||'').slice(0,1000),
          nfChanges:Array.isArray(answer.changes)?answer.changes.slice(0,4):[],
          nfSetting:String(answer.setting||'').slice(0,350),
          nfPreviousAge:ageBefore,nfYearAdvance:1,
          location:String(answer.location||'A new location').slice(0,120)
        } : {}),
        choices:isLife ? [] : (Array.isArray(previous.choices) ? previous.choices : []),
        visualPrompt:isLife && advanceTime ?
          'One full year later: AGE '+newAge+'. DIFFERENT scene and background from the prior picture. '+
          'Maintain established character designs, faces and relationships (no fixed cast). '+
          'Current location: '+String(answer.location||'new scene')+'. '+
          'World state: '+String(answer.setting||'').slice(0,280)+'. '+
          String(answer.visualPrompt||answer.narrative||'').slice(0,700) :
          answer.narrative.slice(0,500)
      };
      const keys = Object.keys(state.aiScenes);
      for (const old of keys.slice(0, Math.max(0, keys.length - MAX_GENERATED_SCENES))) delete state.aiScenes[old];
      if(isLife && advanceTime) {
        // A one-year transition legitimately changes setting; do not carry a
        // pre-skip unconscious posture or furniture into the new year.
        state.nfPlayerSpace={location:String(answer.location||'new scene').slice(0,100),surface:'unknown',posture:'unknown',consciousness:'unknown'};
        state.aiScenes[sceneId].playerSpace=state.nfPlayerSpace;
      }
      state.lastTransition = '';
      state.lastDecision = null;
      state.scene = sceneId;
      state.count = sceneNumber;
      state.path = Array.isArray(state.path) ? state.path : [];
      state.path.push({from:previous.title,to:sceneId,
        choice:isLife&&advanceTime?'Age '+ageBefore+' → '+newAge+' (one year)':action});
      state.path = state.path.slice(-15);
      if (isLife) {
        info.turns++;
        if(!advanceTime) info.memories.push(action);
        // Recent cache only. IndexedDB keeps the complete event details.
        info.memories = info.memories.slice(-30);
        if (advanceTime) {
          info.timeline.push({age:info.age,at:Date.now(),
            recap:String(answer.recap||'').slice(0,950),
            changes:Array.isArray(answer.changes)?answer.changes.slice(0,4):[],
            location:String(answer.location||'').slice(0,130),
            scene:sceneId});
          info.lastYearRecap=String(answer.recap||'').slice(0,950);
        }
        info.timeline = info.timeline.slice(-20);
      }
      if(advanceTime&&isLife)window.NightFallSimulation?.advanceYear?.(state,selected);
      else {
        const simResult=window.NightFallSimulation?.advance?.(state,selected,{
          action,narrative:answer.narrative,peopleInScene:[answer.speaker].filter(Boolean),
          events:state.aiScenes[sceneId].itemEvents,worldEvents:state.aiScenes[sceneId].worldEvents,
          mode:'Do',minutes:5});
        if(simResult){state.aiScenes[sceneId].nfSimApplied=true;state.aiScenes[sceneId].appliedItemEvents=simResult.items;}
      }
      render();
      if ($('nfActionText')) $('nfActionText').value = '';
      if(isLife && advanceTime && typeof getSlot==='function' && typeof activeSlotId!=='undefined' && activeSlotId){
        const saved=getSlot(activeSlotId)?.state;
        if(saved?.scene!==sceneId || Number(saved?.nfLife?.age)!==newAge){
          setActionStatus('Age '+newAge+' appeared, but the save could not be verified. Keep the game open and free storage before continuing.');
          return;
        }
      }
      setActionStatus(advanceTime ?
        'Age '+newAge+' · '+(usedAi?'Your year and new scene generated':'Offline year recap')+' · Saved locally' :
        usedAi ? 'Your action changed the story · Saved locally' : 'Story continued with built-in narration · Saved locally');
      console.info('NIGHTFALL LIFE: action advanced', selected.id, sceneId, 'AI:',usedAi);
    } catch (error) {
      console.error('NIGHTFALL LIFE: action failed',error);
      setActionStatus('Could not continue: ' + error.message + '. Your last scene is safe; try again.');
    } finally {
      busy = false;
      if (send) send.disabled = false;
      if (skip) skip.disabled = false;
    }
  }

  function setActionStatus(message) {const el = $('nfActionStatus');if(el)el.textContent = message;}

  function addComposer() {
    if ($('nfActionComposer')) return;
    const choices = $('choices');if (!choices) return;
    const area = document.createElement('div');area.id = 'nfActionComposer';area.className = 'nf-action-composer';
    area.innerHTML = '<label for="nfActionText">YOUR ACTION · SAY OR DO ANYTHING</label><textarea id="nfActionText" rows="2" maxlength="450" placeholder="Describe what you do or say…"></textarea><div class="nf-action-row"><button class="btn primary" id="nfActionSend" type="button">Continue story →</button><button class="btn" id="nfTimeSkip" type="button">⏳ Age +1 year</button></div><p id="nfActionStatus" role="status">Your choices shape what happens next.</p>';
    choices.after(area);
    $('nfActionSend').onclick = () => act($('nfActionText').value);
    $('nfTimeSkip').onclick = () => act('Let one year pass in the current story setting.',true);
    $('nfActionText').addEventListener('keydown',e=>{if(e.key==='Enter' && !e.shiftKey){e.preventDefault();$('nfActionSend').click();}});
  }

  function refreshNewLifeAction() {
    const holder=$('nfNewLifeAction');if(!holder)return;
    holder.hidden=!getSlotIndex().some(row=>row.worldId===LIFE_ID&&!!getSlot(row.id));
  }

  function addNewLifeAction() {
    const host=$('entryOptions');if(!host||$('nfNewLifeAction'))return;
    const holder=document.createElement('div');holder.id='nfNewLifeAction';
    const button=document.createElement('button');button.className='btn';button.type='button';
    button.textContent='＋ Start a separate life at age 17';
    button.onclick=()=>startWorld(lifeWorld,true);
    const note=document.createElement('small');note.textContent='Keeps your older Main Story saves untouched.';
    holder.append(button,note);
    host.insertBefore(holder,host.querySelector('.tls-menu-utility'));
    refreshNewLifeAction();
  }

  function updateStoryUi() {
    const inLife = selected?.id === LIFE_ID;
    document.body.classList.toggle('nf-life-game', !!(inLife && document.body.classList.contains('playing')));
    $('nfActionComposer')?.classList.toggle('hide', !(selected && document.body.classList.contains('playing')));
    if ($('nfTimeSkip')) $('nfTimeSkip').hidden = !inLife;
    const scene=selected?tlsScene(state.scene):null;
    const hasChoices=!!scene?.nfCanContinue||(Array.isArray(scene?.choices)&&scene.choices.length>0);
    if ($('choices')) $('choices').classList.toggle('nf-hidden-choices',inLife&&!hasChoices);
    if ($('aiBtn')) $('aiBtn').classList.toggle('hide',inLife);
    if (inLife && $('chapterTag')) $('chapterTag').textContent = ageLabel(lifeData().age).toUpperCase();
    if (inLife && $('genreTag')) $('genreTag').textContent = 'MY LIFE';
    refreshNewLifeAction();
  }

  function openSideStories() {
    showHomePanel('storySelection');
    $('storySelection')?.classList.remove('hide');
    renderSideStories();
  }

  function renderSideStories() {
    const grid = $('storyGrid');if (!grid) return;
    grid.replaceChildren();
    const title = $('storySelection')?.querySelector('h2');if(title)title.textContent = 'Side Stories';
    const intro = $('storyLibraryInfo');if(intro)intro.textContent = 'Separate adventures. Your main life story stays untouched.';
    const count = $('storyLibraryCount');
    const available = SIDE_IDS.map(id => worlds.find(w => w.id === id)).filter(Boolean).filter(tlsStoryAllowed);
    if(count)count.textContent = available.length ? available.length + ' available side stories' : 'Side stories are available to adults only.';
    if ($('storyCategoryTabs')) $('storyCategoryTabs').classList.add('hide');
    if ($('startBtn')) $('startBtn').classList.add('hide');
    if ($('libraryPager')) $('libraryPager').classList.add('hide');
    for(const story of available){
      const card = document.createElement('button');card.type = 'button';card.className = 'story-card nf-side-story-card';
      const cover = document.createElement('div');cover.className = 'poster';
      try{cover.style.backgroundImage = 'url("' + tlsFixedCover(story) + '")';}catch(_){}
      const details = document.createElement('div');details.className = 'story-info';
      const heading = document.createElement('strong');heading.textContent = story.title;
      const info = document.createElement('small');info.textContent = story.genre;
      const desc = document.createElement('div');desc.className = 'muted';desc.textContent = story.desc;
      details.append(heading,info,desc);card.append(cover,details);
      card.onclick = () => startWorld(story);
      grid.append(card);
    }
  }

  async function startWorld(world,forceNew=false) {
    if(!world || !tlsStoryAllowed(world)) return;
    selected = world;
    const saved = forceNew ? null : getSlotIndex().find(row => row.worldId === world.id && !!getSlot(row.id));
    if(saved){await launchSelectedStory(saved.id);return;}
    const config=typeof requestNewStoryOpening==="function"
      ? await requestNewStoryOpening(world.title) : {mode:"classic",direction:""};
    if(!config)return;
    try {
      const scene=typeof prepareWorldOpening==="function"
        ? await prepareWorldOpening(world,config) : null;
      await launchSelectedStory(null,{...config,scene});
    } catch(error) {
      console.error("NIGHTFALL LIFE: opening setup failed",error);
      alert("Could not prepare that opening: "+error.message+"\nChoose Original beginning or try again.");
    }
  }

  function setupSettings() {
    // No bundled image generator. Keep the existing lightweight online art route.
    localStorage.setItem(IMAGE_MODE_KEY, 'online');
    const source = $('tlsSceneSource');
    if(source){source.value = 'online';source.closest('.tls-v27-settings')?.classList.add('nf-scene-settings');}
    const oldUpdate = $('tlsOpenUpdateSettings')?.closest('.panel');if(oldUpdate)oldUpdate.classList.add('nf-duplicate-update');
    const publisher = $('tlsV28BrowserPublisher');if(publisher)publisher.classList.add('hide');
    const refresh = $('tlsV28RefreshContent');if(refresh)refresh.classList.add('hide');
  }

  function style() {
    if($('nfLifeStyles')) return;
    const css = document.createElement('style');css.id = 'nfLifeStyles';
    css.textContent = `
      #customStoryPanel,.nf-duplicate-update,#tlsV28BrowserPublisher,#tlsV28RefreshContent{display:none!important}
      #tlsV30Dash,#entryOptions #tls26-home-buttons,#entryOptions #tls26-mode-home,#entryOptions #tlsOpenConversationGenerator,#entryOptions .tls34-continue,#entryOptions #tls34UpdateButton,#entryOptions > button:not(#createOption):not(#selectOption):not(#myStoriesOption){display:none!important}
      #entryOptions{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:12px}
      #entryOptions .tls-menu-utility{grid-column:1/-1!important}
      #entryOptions #myStoriesOption{display:flex!important;grid-column:1/-1!important}
      #entryOptions #nfNewLifeAction{grid-column:1/-1;display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;margin:0 0 4px}
      #entryOptions #nfNewLifeAction[hidden]{display:none!important}
      #entryOptions #nfNewLifeAction .btn{border:1px solid #a995d968;background:#252143ad;color:#eee5ff;min-height:40px}
      #entryOptions #nfNewLifeAction small{color:#a7c2d8;font-size:11px}
      @media(max-width:460px){#entryOptions{grid-template-columns:1fr!important}}
      #tlsSceneSource,label[for="tlsSceneSource"],#tlsSceneryStatus{display:none!important}
      #nfActionComposer{display:block;margin:16px 0 4px;padding:14px;border:1px solid #b397ea66;border-radius:18px;background:linear-gradient(140deg,#100d2bb8,#112140ad);backdrop-filter:blur(9px)}
      #nfActionComposer.hide{display:none!important}
      #nfActionComposer label{display:block;font-size:11px;font-weight:850;letter-spacing:.12em;color:#c9bcff;margin-bottom:8px}
      #nfActionText{display:block;width:100%;box-sizing:border-box;min-height:74px;resize:vertical;padding:12px;border-radius:13px;border:1px solid #6e72b5;background:#0a1035df;color:#f1f2ff;font:15px/1.45 system-ui,sans-serif}
      #nfActionText:focus-visible{outline:2px solid #72ceff;outline-offset:2px}
      .nf-action-row{display:flex;gap:8px;align-items:center;margin-top:10px;flex-wrap:wrap}
      .nf-action-row .btn{flex:1 1 130px;min-height:44px}
      #nfActionStatus{color:#a9c8e2;font-size:12px;line-height:1.4;margin:10px 0 0}
      #nfTimeSkip[hidden],#choices.nf-hidden-choices{display:none!important}
      body.nf-life-game .story-stats{display:none!important}
      .nf-side-story-card{display:flex;width:100%;margin:10px 0;align-items:stretch;gap:12px;text-align:left}
      .nf-side-story-card>.poster{flex:0 0 32%;min-width:92px;min-height:140px;background-position:center;background-size:cover;border-radius:13px}
      .nf-side-story-card>.story-info{flex:1;min-width:0;padding:12px 5px}
      .nf-side-story-card .muted{font-size:12px;margin-top:8px;line-height:1.45}
    `;
    document.head.append(css);
  }

  function boot() {
    if(typeof worlds === 'undefined' || typeof launchSelectedStory !== 'function'){
      console.error('NIGHTFALL LIFE: Story engine is unavailable; update was not applied.');return;
    }
    if(!worlds.some(w=>w.id===LIFE_ID))worlds.push(lifeWorld);
    if(!worlds.some(w=>w.id===konekoWorld.id))worlds.push(konekoWorld);
    if(!worlds.some(w=>w.id===dungeonWorld.id))worlds.push(dungeonWorld);
    style();setupSettings();addComposer();addNewLifeAction();
    const hero=$('entryOptions');if(hero){
      const first=$('createOption'),second=$('selectOption');
      if(first){first.querySelector('b').textContent='Main Story · My Life';first.querySelector('small').textContent='Start at age 17, or continue your saved life.';first.onclick=()=>startWorld(lifeWorld);}
      if(second){second.querySelector('b').textContent='Side Stories';second.querySelector('small').textContent='Dungeon RPG, Koneko & Vain, and one adults-only story.';second.onclick=openSideStories;}
    }
    const intro=document.querySelector('.tls-home-hero .tls-hero-content');
    if(intro){const h=intro.querySelector('h2'),p=intro.querySelector('p');if(h)h.innerHTML='One life.<br><em>Every possibility.</em>';if(p)p.textContent='Your story begins at seventeen and grows with every decision.';}
    const originalRender=render;
    render=function(...args){preserveLegacyOpening();const result=originalRender.apply(this,args);updateStoryUi();return result;};
    const originalLibrary=renderLibrary;
    renderLibrary=function(...args){if($('storySelection')&&!$('storySelection').classList.contains('hide'))return renderSideStories();return originalLibrary.apply(this,args);};
    const homeBtn=$('libraryBtn');if(homeBtn)homeBtn.onclick=()=>{stopSpeaking();returnHome('entryOptions');updateStoryUi();};
    window.NightFallLifeMode={version:'1.4',startMain:()=>startWorld(lifeWorld),openSideStories,downloadImageAiAvailable:false};
    console.info('NIGHTFALL LIFE: Main life story and Side Stories installed.');
  }

  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(boot,0),{once:true});
  else setTimeout(boot,0);
})();
