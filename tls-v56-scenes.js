/* The Last Signal v5.6 — Storybeat Live Scene Director.
   Offline, story-specific scenes for every scene and narration beat.
   No changes to saves, choices, admin tools, network usage or RPG systems. */
(()=>{'use strict';
if(window.TLS56Scenes)return;
const MOTION='tls56_scene_motion',ONLINE='tls56_scene_ai_opt_in';
const $=s=>document.querySelector(s);
const words=s=>String(s||'').toLowerCase();
const int=(s)=>{let n=2166136261;for(const c of String(s))n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0};
const rand=(seed)=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
const rgba=(hex,a)=>{if(hex[0]!=='#')return hex;let x=hex.slice(1);return `rgba(${parseInt(x.slice(0,2),16)},${parseInt(x.slice(2,4),16)},${parseInt(x.slice(4,6),16)},${a})`};
let stage=null,art=null,canvas=null,ctx=null,base=null,bctx=null,ui=null,label=null,count=null,btnPrev=null,btnNext=null,toggle=null;
let currentId='',currentShot=0,shotTotal=3,model=null,frameId=0,lastFrame=0,active=true,observer=null,bodyObserver=null,aiBtn=null,aiWait=null;
const pictureMap=new Map(),picturePending=new Set(),pictureFailed=new Set();
const W=640,H=1080;
const worlds={survival:['#15162c','#6d4659','#f7b27f','#9ecfe7'],cyber:['#080e29','#38234e','#f542b6','#2df5fc'],fantasy:['#151a36','#554374','#ffd19a','#85c6ff'],space:['#060c25','#1b2852','#a9b1ff','#5de4ff'],romance:['#221a44','#986b94','#ffd2aa','#fba9c5'],detective:['#151928','#515267','#f4bf84','#aab3cf']};
function environment(w,s,shot){
 const location=words(s?.label);const loc=words([s?.title,s?.visualPrompt].join(' '));const all=loc+' '+words(w?.title+' '+w?.desc);
 const cases=[
 ['security',/camera|monitor|surveillance|security|terminal|control room|console|broadcast|studio booth/],
 ['basement',/basement|cellar|below|lower level|underground|stairs|stairwell|bunker|sewer|storage|hatch/],
 ['laboratory',/laboratory|research|outpost|medical|hospital|science|specimen|facility|clinic|quarantine/],
 ['train',/train|rail|carriage|platform|subway|locomotive|station platform/],
 ['school',/classroom|academy|campus|school|dorm|library|lecture|classmate/],
 ['castle',/castle|fortress|kingdom|citadel|throne|palace|royal|battlement|keep/],
 ['forest',/forest|grove|woods|orchard|garden|tree|wildwood|glade|jungle/],
 ['harbor',/harbor|dock|ocean|sea|beach|shore|river|boat|shipyard|island|lighthouse/],
 ['space',/space|spaceship|starship|airlock|orbit|cockpit|planet|asteroid|cryopod|ship bridge/],
 ['city',/street|alley|neon|market|city|downtown|tower|rooftop|crosswalk|district/],
 ['stage',/stage|concert|idol|performance|backstage|theater|audience/],
 ['graveyard',/grave|crypt|cemetery|shrine|temple|ritual|tomb|mausoleum|church|choir/],
 ['cave',/cave|cavern|tunnel|mine|abyss|void|deep|chasm/],
 ['room',/room|apartment|bedroom|home|house|inn|kitchen|hotel|suite|office/],
 ['exterior',/gate|exterior|whiteout|snowfield|mountain|outside|wasteland|ruin|desert|field|road|path/],
 ['investigation',/evidence|suspect|interrogation|case|detective|witness|crime|murder/]
 ];
 for(const [key,re] of cases){if(re.test(location))return key}
 for(const [key,re] of cases){if(re.test(loc))return key}
 for(const [key,re] of cases){if(re.test(all))return key}
 const tone=w?.tone||'survival';return ({romance:'school',cyber:'city',detective:'investigation',fantasy:'castle',space:'space',survival:'laboratory'})[tone]||'city';
}
function getModel(){try{const w=typeof selected==='undefined'?null:selected;const st=typeof state==='undefined'?null:state; if(!w||!st||!document.body.classList.contains('playing'))return null;
 const scene=st.aiScenes?.[st.scene]||w.scenes?.[st.scene]||w.scenes?.start;
 if(!scene)return null;
 const id=[w.id,st.scene,scene.title,scene.label,scene.visualPrompt||'',scene.line||'',int(scene.text||'').toString(36)].join('|');
 const env=environment(w,scene);const text=String(scene.text||'');const storyTone=worlds[w.tone]?w.tone:'survival';
 const shotCount=text.length<180?2:text.length<440?3:4;
 return {id,env,scene,story:w,shotCount,seed:int(id),tone:storyTone,text};
 }catch(e){console.warn('Live Scenes: unable to read story',e);return null}}
function path(points,fill,stroke=null,line=1){bctx.beginPath();bctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)bctx.lineTo(points[i][0],points[i][1]);bctx.closePath();if(fill){bctx.fillStyle=fill;bctx.fill()}if(stroke){bctx.lineWidth=line;bctx.strokeStyle=stroke;bctx.stroke()}}
function rect(x,y,w,h,color){bctx.fillStyle=color;bctx.fillRect(x,y,w,h)}
function line(x,y,a,b,color,width=2){bctx.beginPath();bctx.moveTo(x,y);bctx.lineTo(a,b);bctx.lineWidth=width;bctx.strokeStyle=color;bctx.stroke()}
function ellipse(x,y,rX,rY,color){bctx.beginPath();bctx.ellipse(x,y,rX,rY,0,0,Math.PI*2);bctx.fillStyle=color;bctx.fill()}
function glow(x,y,r,c){const g=bctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,rgba(c,.47));g.addColorStop(.3,rgba(c,.15));g.addColorStop(1,rgba(c,0));rect(x-r,y-r,2*r,2*r,g)}
function windowBlock(x,y,w,h,c){rect(x-7,y-7,w+14,h+14,'#11172b');rect(x,y,w,h,'#24344f');const sky=bctx.createLinearGradient(0,y,0,y+h);sky.addColorStop(0,'#385478');sky.addColorStop(1,'#bd7791');rect(x+3,y+3,w-6,h-6,sky);rect(x+w*.48,y,5,h,'#1b243c');rect(x,y+h*.53,w,5,'#1b243c');glow(x+w*.55,y+h*.3,80,c)}
function mountains(r,p){for(let k=0;k<3;k++){const y=410+k*68;let points=[[0,H],[0,y+50]];for(let x=0;x<=W+80;x+=75){points.push([x,y-20+r()*95])}points.push([W,H]);path(points,k===0?'#303653':k===1?'#283149':'#141a2d')}}
function skyline(r,accent){for(let i=0,x=-30;x<W+35;){const w=38+r()*90,h=90+r()*270,y=660-h;rect(x,y,w,h,i%3?'#15243c':'#212340');for(let yy=y+16;yy<660;yy+=23)for(let xx=x+13;xx<x+w-7;xx+=21)if(r()>.46)rect(xx,yy,5,8,rgba(r()>.5?accent:'#ffd7b1',.55));x+=w+4;i++}};
function starfield(r,accent){for(let i=0;i<120;i++){let x=r()*W,y=r()*580;ellipse(x,y,r()*1.7+.5,r()*1.7+.5,rgba(i%4===0?accent:'#d1e6ff',r()*.6+.15))}}
function drawCastle(r,p){mountains(r,p);rect(0,640,W,440,'#131c30');let x=45;for(let i=0;i<4;i++){let w=75+r()*35,h=145+r()*140;rect(x,530-h,w,h,'#2a263b');path([[x-14,530-h],[x+w/2,460-h],[x+w+14,530-h]],'#26213d');rect(x+w*.43,515-h,12,30,rgba(p[2],.3));x+=130+r()*25}rect(0,535,W,24,'#2a293f');for(let i=0;i<28;i++)rect(i*25,510,15,27,'#2a293f');for(let i=0;i<4;i++)glow(80+i*150,560,85,p[2]);}
function drawForest(r,p){mountains(r,p);const tree=(x,y,s,layer)=>{rect(x-s*.11,y-s*.55,s*.2,s*.8,layer?'#251e38':'#181b2b');for(let i=0;i<3;i++){const oy=y-s*(.62+i*.25);path([[x-s*(.43-i*.07),oy+s*.23],[x,oy-s*.49],[x+s*(.43-i*.07),oy+s*.23]],layer?'#303b48':'#192e34')}};
 for(let i=0;i<18;i++)tree(r()*W,480+r()*220,55+r()*95,true);for(let i=0;i<12;i++)tree(r()*W,700+r()*150,105+r()*160,false);glow(310,480,155,p[2]);}
function drawHarbor(r,p){mountains(r,p);rect(0,560,W,520,'#112b3d');for(let i=0;i<90;i++){const y=565+i*6;line(r()*W,y,60+r()*W,y,rgba(i%4?p[3]:p[2],.06+r()*.12),r()*2)}rect(0,677,440,40,'#282334');for(let i=0;i<7;i++){rect(i*72,700,13,220,'#1c1b2a');line(i*72,700,i*72+30,738,'#382f40',3)}path([[300,690],[520,690],[563,666],[398,651]],'#232d40');rect(414,580,6,86,'#39495d');path([[420,581],[500,630],[420,630]],rgba(p[2],.5));}
function drawExterior(r,p){mountains(r,p);rect(0,660,W,400,'#292b3d');let x=120+r()*160,y=520;rect(x,y,260,175,'#212a3d');path([[x-30,y],[x+130,y-100],[x+294,y]],'#22223a');rect(x+28,y+65,75,95,'#364864');rect(x+153,y+65,65,95,rgba(p[2],.35));line(0,760,W,728,'#485067',2);for(let i=0;i<8;i++)line(i*85,730,i*85+20,840,'#4e5665',2);}
function drawCity(r,p){skyline(r,p[2]);rect(0,690,W,390,'#10182a');path([[0,720],[W,700],[W,930],[0,1030]],'#172139');for(let i=0;i<9;i++){const x=i*94-18;line(x,704,x-110,1050,rgba(p[3],.2),2)}for(let i=0;i<7;i++){let x=i*95+20;rect(x,630,46,9,rgba(i%2?p[2]:p[3],.7));glow(x+20,628,55,p[2]);}}
function drawRoom(r,p,kind){rect(0,0,W,H,'#1b243c');rect(0,0,W,200,'#202c44');path([[0,720],[W,650],[W,H],[0,H]],'#191c32');for(let i=0;i<6;i++)line(0,800+i*75,W,710+i*55,'#404057',1);
 windowBlock(140,230,365,255,p[2]);rect(60,555,515,21,'#413449');rect(100,577,445,170,'#24263e');rect(125,580,12,170,'#57465c');rect(503,580,12,170,'#57465c');rect(157,514,100,45,rgba(p[2],.16));
 if(kind==='school'){for(let i=0;i<3;i++){rect(35+i*200,730,160,22,'#4a3943');rect(60+i*200,750,14,120,'#3e303b');rect(162+i*200,750,14,120,'#3e303b');}rect(50,120,335,80,'#2b4a4c')}
 else if(kind==='investigation'){rect(72,175,480,310,'#46363f');for(let i=0;i<13;i++){const x=95+r()*420,y=201+r()*260;rect(x,y,39+r()*54,36+r()*62,r()>.5?'#e6cfad':'#afb8cd');line(x+12,y+12,400,330,rgba(p[2],.2),1)}}
 else if(kind==='room'){rect(40,716,430,140,'#43384c');rect(67,684,380,90,'#67647b');rect(480,530,70,180,'#2e273a')}}
function drawLab(r,p,kind){rect(0,0,W,H,'#142034');path([[0,60],[W,60],[W,180],[0,220]],'#202d42');for(let i=0;i<6;i++)line(0,190+i*38,W,140+i*43,'#2f3d54',2);windowBlock(130,260,385,300,p[3]);for(let i=0;i<6;i++){let x=i*118-40;rect(x,620,108,125,'#1c2839');rect(x+10,635,75,60,'#35435b');rect(x+12,638,70,12,rgba(p[3],.48));}rect(0,790,W,290,'#121d30');for(let x=0;x<W;x+=80)line(x,790,x-140,H,'#344158',2);for(let y=810;y<H;y+=66)line(0,y,W,y,'#344158',2);
 if(kind==='security'){for(let i=0;i<5;i++){const x=55+(i%3)*186,y=220+Math.floor(i/3)*155;rect(x-4,y-4,160,110,'#050e20');rect(x,y,152,102,'#24384e');for(let j=0;j<4;j++)line(x+8,y+20+j*19,x+145,y+20+j*19,rgba(p[3],.22),2);glow(x+75,y+50,77,p[3]);}rect(90,660,440,48,'#45536c');}
 if(kind==='basement'){rect(65,145,485,560,'#111727');path([[80,685],[480,685],[440,870],[130,870]],'#252b39');for(let i=0;i<9;i++)line(120,665+i*25,455,665+i*25,'#444758',3);glow(300,585,225,p[2]);for(let i=0;i<3;i++){rect(460+i*50,500-i*50,20,160,'#384054')}}
}
function drawSpace(r,p){starfield(r,p[3]);glow(410,420,190,p[3]);ellipse(405,405,175,175,'#324b71');ellipse(366,362,130,130,'#49668d');ellipse(335,333,60,45,rgba(p[2],.2));path([[0,90],[100,225],[100,675],[0,790]],'#1e2a44');path([[W,90],[540,225],[540,675],[W,790]],'#202a44');rect(0,740,W,340,'#18253d');path([[0,760],[W,730],[W,860],[0,915]],'#31415d');for(let i=0;i<6;i++){let x=45+i*100;rect(x,810,76,54,'#0d1830');rect(x+7,815,62,31,rgba(p[3],.25));}}
function drawTrain(r,p){drawRoom(r,p,'room');for(let i=0;i<4;i++){const x=60+i*155;rect(x,240,125,250,'#141f32');rect(x+9,252,108,224,'#3b4e73');rect(x+50,252,6,224,'#182138');glow(x+65,310,90,p[2]);}rect(0,590,W,310,'#31304c');for(let i=0;i<4;i++){rect(i*172,600,148,166,'#60485c');rect(i*172+15,600,108,45,'#745972')}}
function drawGraveyard(r,p){mountains(r,p);rect(0,650,W,420,'#161f32');for(let i=0;i<17;i++){const x=r()*W,y=620+r()*250,w=30+r()*50,h=44+r()*100;rect(x,y-h,w,h,'#292839');ellipse(x+w/2,y-h,w/2,w/3,'#292839');}for(let i=0;i<5;i++){const x=i*150;rect(x+23,540,17,150,'#352d44');rect(x,572,64,16,'#352d44')}glow(310,475,190,p[2])}
function drawStage(r,p){rect(0,0,W,H,'#13122f');for(let i=0;i<13;i++)glow(r()*W,250+r()*410,150,i%2?p[2]:p[3]);rect(20,650,W-40,80,'#2c1b49');path([[0,742],[W,742],[W,H],[0,H]],'#100d29');for(let i=0;i<32;i++)ellipse(r()*W,875+r()*160,9+r()*23,12+r()*27,'#151025');for(let i=0;i<5;i++){const x=i*135+30;path([[x,0],[x+15,0],[x+190,660],[x+95,660]],rgba(i%2?p[2]:p[3],.055))}}
function drawCave(r,p){rect(0,0,W,H,'#111929');for(let i=0;i<18;i++){const x=i*46-35,s=r()*130+50;path([[x,0],[x+35,0],[x+22,s]],'#292638');path([[x,H],[x+40,H],[x+22,H-s*.9]],'#242437')}glow(270,460,220,p[3]);rect(0,700,W,400,'#172437');for(let i=0;i<9;i++){const x=r()*W,y=r()*220+700;path([[x-35,y+70],[x,y-80],[x+48,y+65]],'#353a51')}}
function drawCharacter(r,p,mode,shot){if(shot===0&&r()>.36)return;const x=(shot===2?W*.68:W*(.24+r()*.43)),y=630+(r()-.5)*48,scale=(shot===2?1.22:.8+r()*.2);bctx.save();bctx.translate(x,y);bctx.scale(scale,scale);const c=mode==='cyber'?'#22213e':mode==='romance'?'#46334d':'#151a32';ellipse(0,-198,35,48,'#5c4350');path([[-40,-180],[-62,-132],[-87,95],[85,95],[59,-133],[34,-180]],c);path([[-36,-225],[-56,-214],[-39,-176],[-18,-190],[20,-187],[39,-174],[51,-220],[17,-260],[-17,-258]],'#21192b');line(-54,-104,-74,-12,'#5c4b65',13);line(52,-104,70,-12,'#5c4b65',13);ellipse(-12,-199,4,2,rgba(p[2],.55));ellipse(13,-199,4,2,rgba(p[2],.55));glow(2,-120,70,p[3]);bctx.restore()}
function foreground(r,p,env,shot){const dark='#121827';path([[0,935],[W,880],[W,H],[0,H]],dark);for(let i=0;i<22;i++){const x=i*34+r()*20;line(x,940+r()*70,x+20,H,rgba(p[3],.04),2)}if(['city','forest','castle','harbor','exterior','graveyard','cave'].includes(env))for(let i=0;i<9;i++)ellipse(r()*W,955+r()*210,r()*32+5,r()*17+3,rgba(p[3],.04))}
function objectDetail(r,p,env,shot){if(shot!==1&&shot!==3)return;const x=345+(r()-.5)*95,y=600;glow(x,y,140,p[2]);
 if(env==='security'||env==='laboratory'){rect(x-83,y-90,168,120,'#192034');rect(x-71,y-78,144,95,'#2b5f6b');for(let i=0;i<7;i++)line(x-60,y-58+i*13,x+55,y-58+i*13,rgba(p[3],.35),1);ellipse(x+17,y-32,20,20,rgba(p[2],.7))}
 else if(env==='castle'||env==='forest'||env==='graveyard'){line(x,y-143,x,y+120,'#9ca4b6',8);path([[x-46,y-86],[x,y-150],[x+46,y-86]],p[3]);rect(x-57,y+35,115,18,'#8f6a60')}
 else if(env==='school'||env==='room'||env==='investigation'){path([[x-120,y-90],[x+100,y-90],[x+90,y+120],[x-100,y+120]],'#dfc49f');for(let i=0;i<8;i++)line(x-78,y-60+i*22,x+70,y-55+i*22,'#aa807f',3)}
 else if(env==='space'){ellipse(x,y,106,106,rgba(p[3],.5));ellipse(x,y,50,50,'#3f6a8d');for(let i=0;i<6;i++){const a=i*Math.PI/3;ellipse(x+Math.cos(a)*77,y+Math.sin(a)*77,7,7,p[2])}}
 else {rect(x-95,y-55,190,110,'#282b45');rect(x-73,y-38,148,76,rgba(p[3],.28));glow(x,y,110,p[2])}}
function paintBase(m,shot){if(!bctx)return;
 const picture=localStorage.getItem(ONLINE)==='true'?pictureMap.get(m.id+'#'+shot):null;
 if(picture){const ratio=Math.max(W/picture.width,H/picture.height);const rw=picture.width*ratio,rh=picture.height*ratio;bctx.drawImage(picture,(W-rw)/2,(H-rh)/2,rw,rh);
 const tint=bctx.createLinearGradient(0,0,0,H);tint.addColorStop(0,'#090d2633');tint.addColorStop(.55,'#060b202a');tint.addColorStop(1,'#040814be');rect(0,0,W,H,tint);return;}

 const env=m.env;
 const r=rand(m.seed+Math.imul(shot+3,84673));const p=worlds[m.tone];let sky=bctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,p[0]);sky.addColorStop(.48,p[1]);sky.addColorStop(1,'#0b1121');rect(0,0,W,H,sky);
 glow(115+r()*440,270,220,p[2]);glow(200+r()*240,620,310,p[3]);
 if(!['room','school','investigation','laboratory','security','basement','train','space','stage'].includes(env)){starfield(r,p[3]);ellipse(115+r()*390,120+r()*140,38+r()*22,38+r()*22,rgba(p[2],.7))}
 bctx.save();bctx.translate(0,-130);
 if(env==='castle')drawCastle(r,p);else if(env==='forest')drawForest(r,p);else if(env==='harbor')drawHarbor(r,p);else if(env==='exterior')drawExterior(r,p);else if(env==='city')drawCity(r,p);else if(env==='room'||env==='school'||env==='investigation')drawRoom(r,p,env);else if(env==='laboratory'||env==='basement'||env==='security')drawLab(r,p,env);else if(env==='space')drawSpace(r,p);else if(env==='train')drawTrain(r,p);else if(env==='graveyard')drawGraveyard(r,p);else if(env==='stage')drawStage(r,p);else if(env==='cave')drawCave(r,p);else drawCity(r,p);
 objectDetail(r,p,env,shot);
 if(shot===2||shot===0)drawCharacter(r,p,m.tone,shot);
 foreground(r,p,env,shot);bctx.restore();
 // Anime-inspired outlines, vignette and color grading; no repeated cover or generic single backdrop.
 const v=bctx.createRadialGradient(W*.5,H*.42,90,W*.5,H*.46,H*.73);v.addColorStop(0,'#05081600');v.addColorStop(1,'#050816b5');rect(0,0,W,H,v);
}
function drawMotion(ts){frameId=0;if(!active||!canvas||!ctx||!base)return;
 ctx.clearRect(0,0,W,H);ctx.drawImage(base,0,0);
 if(localStorage.getItem(MOTION)!=='off'&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
  const r=rand(model.seed+currentShot*31337);const p=worlds[model.tone];const kind=/snow|whiteout|winter|blizzard|ice/i.test(String(model.scene.label||'')+' '+String(model.scene.text||'').slice(0,320))?'snow':/rain|storm|thunder/i.test(String(model.scene.label||'')+' '+String(model.scene.text||'').slice(0,320))?'rain':model.env==='city'?'rain':model.env==='forest'?'fireflies':'dust';
  for(let i=0;i<(kind==='rain'?68:45);i++){let x=r()*W,y=r()*H,sz=r()*2+1,speed=r()*.07+.02;let d=ts*speed; if(kind==='rain'){const xx=(x+d*.24)%W,yy=(y+d*2.8)%H;ctx.strokeStyle='rgba(151,206,247,.23)';ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(xx,yy);ctx.lineTo(xx-8,yy+27);ctx.stroke()}
   else if(kind==='snow'){ctx.fillStyle='rgba(240,245,255,.6)';ctx.beginPath();ctx.arc((x+Math.sin(ts*.00045+i)*26)%W,(y+d*.56)%H,sz+1,0,Math.PI*2);ctx.fill()}
   else{ctx.fillStyle=rgba(i%5===0?p[2]:p[3],kind==='fireflies'?.25+r()*.35:.09+r()*.12);ctx.beginPath();ctx.arc(x+Math.sin(ts*.0005+i*1.7)*9,(y-d*.4+H)%H,sz+(kind==='fireflies'?1:0),0,Math.PI*2);ctx.fill()}}
 }
 const next=()=>{if(!active||!document.body.classList.contains('playing')||localStorage.getItem(MOTION)==='off'||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;frameId=requestAnimationFrame(tick)};
 lastFrame=ts;next();
}
function tick(ts){if(ts-lastFrame<65){frameId=requestAnimationFrame(tick);return}drawMotion(ts)}
function start(){if(frameId)cancelAnimationFrame(frameId);frameId=0;if(active&&model&&document.body.classList.contains('playing'))frameId=requestAnimationFrame(tick)}
function stop(){if(frameId)cancelAnimationFrame(frameId);frameId=0}
function updateHUD(){if(!ui)return;ui.hidden=!model;const sceneName=String(model?.scene?.label||model?.scene?.title||'New scene').split('·')[0].trim();label.textContent=(sceneName||'SCENE').slice(0,36);count.textContent=`${currentShot+1} / ${shotTotal}`;btnPrev.disabled=currentShot===0;btnNext.disabled=currentShot===shotTotal-1;toggle.textContent=localStorage.getItem(MOTION)==='off'?'◉ Still':'✦ Live';if(aiBtn)aiBtn.textContent=localStorage.getItem(ONLINE)==='true'?(pictureFailed.has(currentId+'#'+currentShot)?'🖼 Unavailable':'🖼 AI On'):'🖼 AI Off';}
function setShot(shot){if(!model)return;currentShot=Math.max(0,Math.min(shotTotal-1,shot));paintBase(model,currentShot);updateHUD();start();if(aiWait)clearTimeout(aiWait);if(localStorage.getItem(ONLINE)==='true')aiWait=setTimeout(()=>loadIllustration(model,currentShot),600);}
function update(force=false){const fresh=getModel();if(!fresh){active=false;ui&&(ui.hidden=true);stop();return}
 if(fresh.id===currentId&&!force){return}
 active=true;model=fresh;currentId=fresh.id;shotTotal=fresh.shotCount;currentShot=0;
 if(!base){base=document.createElement('canvas');base.width=W;base.height=H;bctx=base.getContext('2d',{alpha:false})}
 setShot(0);if(canvas){canvas.dataset.storyScene=fresh.story.id+'|'+(typeof state!=='undefined'?state.scene:'');canvas.dataset.environment=fresh.env;}
}
// Image generation is optional because the online provider can charge for each scene.
function artDB(){return new Promise(done=>{if(!('indexedDB' in window))return done(null);let req;try{req=indexedDB.open('tls56_story_scene_pictures',1)}catch(e){return done(null)}req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('pictures'))req.result.createObjectStore('pictures')};req.onsuccess=()=>done(req.result);req.onerror=()=>done(null)})}
async function artRead(key){const db=await artDB();if(!db)return null;return new Promise(done=>{try{const tx=db.transaction('pictures','readonly');const req=tx.objectStore('pictures').get(key);req.onsuccess=()=>done(req.result||null);req.onerror=()=>done(null);tx.oncomplete=()=>db.close()}catch(_){db.close();done(null)}})}
async function artSave(key,blob){const db=await artDB();if(!db)return;await new Promise(done=>{try{const tx=db.transaction('pictures','readwrite');tx.objectStore('pictures').put(blob,key);tx.oncomplete=()=>done();tx.onerror=()=>done()}catch(_){done()}});db.close()}
function imageDecode(blob){return new Promise((done,reject)=>{const url=URL.createObjectURL(blob),img=new Image();img.onload=()=>{URL.revokeObjectURL(url);done(img)};img.onerror=()=>{URL.revokeObjectURL(url);reject(Error('Cannot decode scene artwork'))};img.src=url})}
async function loadIllustration(m,shot){if(localStorage.getItem(ONLINE)!=='true')return;
 const key=m.id+'#'+shot;if(pictureMap.has(key)||picturePending.has(key)||pictureFailed.has(key))return;
 picturePending.add(key);if(aiBtn)aiBtn.textContent='🖼 Loading…';
 try{let blob=await artRead(key);
 if(!blob){if(navigator.onLine===false)throw Error('Offline');
  const request={key:'tls56-'+int(key).toString(36),story:m.story.title,genre:m.story.genre,hero:m.story.hero,mood:m.story.tone,scene:typeof state!=='undefined'?state.scene:'start',label:m.scene.label,title:m.scene.title,speaker:m.scene.speaker,line:m.scene.line,narrative:String(m.scene.text||'').slice(0,1200),beat:shot,
  visualDirection:`A distinctive illustrated anime scene inside ${m.story.title}, location: ${m.scene.label}. Narration: ${String(m.scene.text||'').slice(0,400)}. Show this actual location and its people; storyboard view ${shot+1} of ${m.shotCount}, camera composition must differ from other views. No lettering, no generic decorative background.`};
  const res=await fetch(typeof tlsApiPath==='function'?tlsApiPath('/api/scene-image'):'/api/scene-image',{method:'POST',headers:typeof tlsImageHeaders==='function'?tlsImageHeaders():{'Content-Type':'application/json'},body:JSON.stringify(request)});
  const data=await res.json();if(!res.ok||!data.image)throw Error(data.error||'Image provider unavailable');const imgRes=await fetch(data.image);blob=await imgRes.blob();if(blob.size>4_000_000)throw Error('Scene image too large');await artSave(key,blob);
 }
 const img=await imageDecode(blob);pictureMap.set(key,img);if(pictureMap.size>12)pictureMap.delete(pictureMap.keys().next().value);
 if(model?.id===m.id&&currentShot===shot&&localStorage.getItem(ONLINE)==='true'){paintBase(m,shot);start()}
 }catch(error){pictureFailed.add(key);console.info('Scene illustration unavailable; offline animated view remains:',error.message)}finally{picturePending.delete(key);updateHUD()}
}
function boot(){stage=$('#stage');art=$('#stage .scene-art');if(!stage||!art)return;
 canvas=document.createElement('canvas');canvas.id='tls56SceneCanvas';canvas.width=W;canvas.height=H;canvas.setAttribute('aria-hidden','true');ctx=canvas.getContext('2d',{alpha:false});art.appendChild(canvas);
 ui=document.createElement('div');ui.id='tls56SceneHUD';ui.setAttribute('aria-label','Scene visualization controls');
 label=document.createElement('span');label.className='tls56-scene-name';count=document.createElement('span');count.className='tls56-scene-count';
 btnPrev=document.createElement('button');btnPrev.type='button';btnPrev.className='tls56-scene-button';btnPrev.textContent='‹';btnPrev.title='Previous view';btnPrev.setAttribute('aria-label','Previous scene view');btnPrev.addEventListener('click',()=>setShot(currentShot-1));
 btnNext=document.createElement('button');btnNext.type='button';btnNext.className='tls56-scene-button';btnNext.textContent='›';btnNext.title='Next view';btnNext.setAttribute('aria-label','Next scene view');btnNext.addEventListener('click',()=>setShot(currentShot+1));
 toggle=document.createElement('button');toggle.type='button';toggle.className='tls56-scene-button tls56-live-toggle';toggle.title='Toggle animated effects';toggle.addEventListener('click',()=>{localStorage.setItem(MOTION,localStorage.getItem(MOTION)==='off'?'on':'off');updateHUD();start()});
 aiBtn=document.createElement('button');aiBtn.type='button';aiBtn.className='tls56-scene-button tls56-ai-toggle';aiBtn.title='Optional AI-generated illustration for each scene. Uses configured online image API and may incur API charges.';
 aiBtn.addEventListener('click',()=>{const on=localStorage.getItem(ONLINE)==='true';
 if(!on&&!confirm('AI scene pictures use your configured online image service and may use paid API credits for each new scene/view. Enable optional AI illustrations?'))return;
 localStorage.setItem(ONLINE,on?'false':'true');updateHUD();if(!on&&model)loadIllustration(model,currentShot);if(on&&model){paintBase(model,currentShot);start();}});
 ui.append(label,btnPrev,count,btnNext,toggle,aiBtn);stage.appendChild(ui);
 observer=new MutationObserver(()=>queueMicrotask(update));observer.observe(art,{attributes:true,attributeFilter:['data-scene-key']});
 bodyObserver=new MutationObserver(()=>queueMicrotask(update));bodyObserver.observe(document.body,{attributes:true,attributeFilter:['class']});
 const narrative=$('#narrative');if(narrative)new MutationObserver(()=>queueMicrotask(update)).observe(narrative,{subtree:true,childList:true,characterData:true});
 document.addEventListener('visibilitychange',()=>{active=!document.hidden;active?start():stop()});
 // In long chapters the illustrated shot follows reading progress, not just choice clicks.
 const textPanel=$('#game .story-overlay');if(textPanel){textPanel.addEventListener('scroll',()=>{if(!model||!model.text||!textPanel.scrollHeight)return;const range=Math.max(1,textPanel.scrollHeight-textPanel.clientHeight);const progress=textPanel.scrollTop/range;const shot=Math.min(shotTotal-1,Math.floor(progress*shotTotal));if(shot!==currentShot)setShot(shot)},{passive:true})}
 update();console.info('Live Scenes v5.6: per-story/per-scene animated storyboards enabled');
}
window.TLS56Scenes={getStatus:()=>({story:model?.story?.id||null,scene:typeof state!=='undefined'?state?.scene:null,environment:model?.env||null,shot:currentShot+1,views:shotTotal,animated:localStorage.getItem(MOTION)!=='off',aiImages:localStorage.getItem(ONLINE)==='true',actualPicture:pictureMap.has(currentId+'#'+currentShot),version:'5.6'}),nextView:()=>setShot(currentShot+1),previousView:()=>setShot(currentShot-1),refresh:()=>update(true)};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
