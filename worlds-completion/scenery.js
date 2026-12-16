(function(root){'use strict';
const groups={hospital:'clinic',town:'city',downtown:'city',oldtown:'city',campus:'city',market:'city',suburb:'city',fort:'military',bunker:'military',ridge:'mountain',hill:'mountain',snow:'mountain',spire:'mountain',forest:'forest',grove:'forest',river:'water',wetland:'water',flood:'water',harbor:'water',dam:'industrial',industrial:'industrial',station:'industrial',tower:'industrial',farm:'farm',village:'farm'};
const palettes={clinic:{trim:'trim',roof:'metal'},city:{trim:'stone',roof:'dark'},military:{trim:'stone',roof:'metal'},mountain:{trim:'timber',roof:'dark'},forest:{trim:'timber',roof:'timber'},water:{trim:'timber',roof:'metal'},industrial:{trim:'metal',roof:'dark'},farm:{trim:'timber',roof:'timber'}};
function theme(layout){return groups[layout.theme]||'rural';}
function pieces(layout){const out=[],type=theme(layout),p=palettes[type]||{trim:'timber',roof:'dark'};
const box=(mat,x,y,z,w,h,d)=>out.push({shape:'box',mat,x,y,z,w,h,d});
const cylinder=(mat,x,y,z,w,h,d)=>out.push({shape:'cylinder',mat,x,y,z,w,h,d});
// Details on existing landmark roofs and facades; no new solid obstacles outside their footprints.
for(const b of layout.buildings.filter(b=>b.landmark)){const {x,z,w,d,h}=b;const rz=z-d*.22,top=h+.06;
 if(type==='clinic'){box('trim',x,h*.78,z+d/2+.06,.74,.72,.10);box('redSign',x,h*.78,z+d/2+.12,.49,.13,.035);box('redSign',x,h*.78,z+d/2+.12,.13,.49,.035);for(const side of [-1,1]){box('metal',x+side*w*.30,top+.14,rz,.38,.28,.42);box('dark',x+side*w*.30,top+.30,rz,.30,.04,.34);}}
 else if(type==='industrial'){for(const side of [-1,1]){cylinder('metal',x+side*w*.29,top+.45,rz,.18,.90,.18);cylinder('dark',x+side*w*.29,top+.93,rz,.23,.10,.23);}box('metal',x,top+.18,z,.8,.36,.55);for(let i=0;i<3;i++)box('dark',x-.24+i*.24,top+.38,z,.13,.035,.46);}
 else if(type==='military'){for(const side of [-1,1]){box('stone',x+side*w*.38,top+.18,z,.19,.36,d*.88);box('dark',x+side*w*.39,h*.64,z+d/2+.04,.23,.30,.08);}box('metal',x,top+.65,rz,.08,1.3,.08);box('metal',x,top+1.22,rz,.65,.065,.065);}
 else if(type==='mountain'){box('timber',x,top+.5,rz,.10,1.0,.10);box('trim',x,top+.88,rz,.55,.32,.08);for(const side of [-1,1])box('timber',x+side*w*.39,top+.19,z,.10,.38,d*.83);}
 else if(type==='forest'){for(const side of [-1,1]){box('timber',x+side*w*.37,h*.55,z+d/2+.04,.16,h*.55,.08);box('trim',x+side*w*.37,h*.86,z+d/2+.05,.27,.14,.08);}box('timber',x,top+.19,rz,.34,.38,.34);}
 else if(type==='water'){for(const side of [-1,1]){box('timber',x+side*w*.38,h*.7,z+d/2+.05,.12,h*.5,.08);box('metal',x+side*w*.31,top+.15,rz,.25,.30,.25);}box('trim',x,top+.24,z,.68,.12,.35);}
 else if(type==='farm'){box('timber',x,top+.48,rz,.48,.96,.48);box('trim',x,top+1.0,rz,.59,.08,.59);for(const side of [-1,1])box('timber',x+side*w*.30,h*.64,z+d/2+.06,.11,h*.64,.09);}
 else if(type==='city'){for(const side of [-1,1]){box('stone',x+side*w*.42,top+.18,z,.19,.36,d*.85);box('glass',x+side*w*.28,h*.82,z+d/2+.055,.42,.26,.07);}box('metal',x,top+.17,rz,.67,.34,.46);}
 else{box(p.trim,x,top+.16,rz,.35,.32,.35);}
}
// Ground-only road detail: no obstruction or fake collision. Wet regions avoid horizontal road marks in water.
if(layout.urban){for(let z=-16;z<=16;z+=4)if(Math.abs(z+4)>3)box('trim',0,.035,z,.06,.01,1.0);for(let x=-16;x<=16;x+=4)if(Math.abs(x)>3&&(!layout.wet||x<5))box('trim',x,.036,-4,1,.01,.06);}
else if(type==='farm'){for(let i=0;i<6;i++)for(let j=0;j<4;j++){const x=-14+i*.75,z=11+j*.65;if(layout.buildings.some(b=>Math.abs(x-b.x)<b.w/2+.7&&Math.abs(z-b.z)<b.d/2+.7))continue;box('soil',x,.025,z,.45,.035,.46);}}
return out.slice(0,100);}
// Low-cost decorative vegetation is reproducible, stays clear of buildings and roads, and has no collision.
function vegetation(layout){const type=theme(layout),forest=type==='forest',farm=type==='farm',urban=layout.urban;
const target=forest?100:farm?65:urban?22:48,out=[];let seed=2166136261;for(const ch of String(layout.theme))seed=Math.imul(seed^ch.charCodeAt(0),16777619)>>>0;
const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
for(let i=0;i<target*8&&out.length<target;i++){const x=-17+rand()*34,z=-17+rand()*34;if(Math.abs(x)<3||Math.abs(z+4)<3||layout.wet&&x>5||layout.buildings.some(b=>Math.abs(x-b.x)<b.w/2+1.2&&Math.abs(z-b.z)<b.d/2+1.2))continue;
if(out.some(p=>Math.hypot(p.x-x,p.z-z)<.68))continue;const tall=forest&&rand()<.32;
out.push({x,z,height:tall?.58+rand()*.38:.17+rand()*.31,width:tall?.35:.14+rand()*.12,rotation:rand()*Math.PI,shade:Math.floor(rand()*3),kind:tall?'fern':'grass'});}
return out;}
function distantElevation(layout,x,z){const edge=Math.max(Math.abs(x),Math.abs(z)),outer=Math.max(0,edge-23),mountain=theme(layout)==='mountain',forest=theme(layout)==='forest';const rise=Math.min(1,outer/24),base=-.055+outer*(.055+.038*Math.sin(x*.15+z*.07))+(Math.sin(x*.1)*Math.cos(z*.15)+1.1)*Math.min(6,outer*.17);return base+rise*(mountain?6:forest?2:0)*(1+.46*Math.sin(x*.125+z*.091));}
// Flush road surface details and building-mounted windows; no new collision geometry.
function roadDetails(layout){const out=[],urban=layout.urban;const add=(mat,x,z,w,d,y=.016,h=.006)=>out.push({shape:'box',mat,x,y,z,w,h,d});
for(let z=-17;z<=17;z+=2){if(Math.abs(z+4)<3.3)continue;if(urban){for(const x of [-1.72,1.72])add('trim',x,z,.055,1.8);if(z%4===1)for(const x of [-2.1,2.1])add('stone',x,z,.32,1.7,.018,.01);}else{for(const x of [-.62,.62])add('soil',x,z,.24,1.65,.012,.005);}}
for(let x=-17;x<=17;x+=2){if(Math.abs(x)<3.3||layout.wet&&x>4)continue;if(urban){for(const z of [-5.72,-2.28])add('trim',x,z,1.8,.055);}else for(const z of [-4.62,-3.38])add('soil',x,z,1.65,.24,.012,.005);}
return out.filter(q=>!layout.buildings.some(b=>Math.abs(q.x-b.x)<b.w/2+q.w/2&&Math.abs(q.z-b.z)<b.d/2+q.d/2));}
function facadeDetails(layout){const out=[];for(const b of layout.buildings){if(![b.x,b.z,b.w,b.d,b.h].every(Number.isFinite)||b.w<2||b.d<2||b.h<1.9)continue;const count=Math.min(3,Math.floor(b.w/1.4));for(let i=0;i<count;i++){const x=b.x+(i-(count-1)/2)*Math.min(1.25,b.w/(count+1)),z=b.z-b.d/2-.015,y=Math.min(b.h-.5,1.38);out.push({shape:'box',mat:'dark',x,y,z,w:.56,h:.69,d:.035},{shape:'box',mat:'glass',x,y,z:z-.024,w:.46,h:.59,d:.012},{shape:'box',mat:'trim',x,y:y-.36,z:z-.018,w:.64,h:.07,d:.10});}if(out.length>=120)break;}return out.slice(0,120);}
// Extend forest canopies using the existing tree assets, while leaving roads and building approaches clear.
function forestTrees(layout,existing=[]){if(theme(layout)!=='forest')return [];const out=[],occupied=existing.map(t=>({x:t[0],z:t[1]}));for(let z=-16;z<=16;z+=3.4)for(let x=-16;x<=16;x+=3.4){const hash=Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453)%1,px=x+(hash-.5)*.8,pz=z+(.5-hash)*.7;if(Math.abs(px)<4||Math.abs(pz+4)<4||layout.wet&&px>4||layout.buildings.some(b=>Math.abs(px-b.x)<b.w/2+2&&Math.abs(pz-b.z)<b.d/2+2)||occupied.some(q=>Math.hypot(q.x-px,q.z-pz)<2.7)||out.some(t=>Math.hypot(t[0]-px,t[1]-pz)<2.7))continue;out.push([px,pz,2.8+hash*2.4,hash*Math.PI*2]);if(out.length>=18)return out;}return out;}
// Organic tree structure uses deterministic branching and several overlapping, irregular leaf clusters.
function treeShape(h,angle=0,conifer=false){h=Math.max(1.5,Math.min(8,Number(h)||3));const stems=[{from:[0,0,0],to:[0,h*.93,0],r:h*.045}],leaves=[];for(let i=0;i<9;i++){const a=angle+i*2.399963,level=.42+i*.053,r=h*(conifer?(.24-i*.017):(.17+.045*Math.sin(i*1.7))),x=Math.cos(a)*r,z=Math.sin(a)*r,y=h*level;stems.push({from:[0,y-h*.16,0],to:[x,y+h*.06,z],r:h*.014});leaves.push({x,y:y+h*.08,z,w:h*(conifer?.31-i*.015:.29),height:h*(conifer?.21:.30),angle:a});}leaves.push({x:0,y:h*.89,z:0,w:h*.20,height:h*.24,angle});return {stems,leaves};}
// Genre-specific facade dressing stays attached to existing buildings, so doors and paths remain usable.
function architecture(layout,genre){const out=[];const type=theme(layout);const box=(mat,x,y,z,w,h,d)=>out.push({shape:'box',mat,x,y,z,w,h,d});for(const b of layout.buildings){if(![b.x,b.z,b.w,b.d,b.h].every(Number.isFinite)||b.w<2||b.d<2||b.h<1.8)continue;const {x,z,w,d,h}=b,back=z-d/2-.035;
if(genre==='fantasy'){for(const side of [-1,1]){box('timber',x+side*(w/2-.10),h*.48,back,.15,h*.94,.12);box('timber',x+side*(w/2-.10),h*.48,z+d/2+.035,.15,h*.94,.12);}for(const y of [.24,h*.56,h-.13]){box('timber',x,y,back,w,.12,.10);box('timber',x,y,z+d/2+.035,w,.12,.10);}for(const side of [-1,1])box('stone',x+side*(w/2+.02),.23,z,.12,.46,d);}
else if(genre==='apocalypse'){for(let j=0;j<Math.min(3,Math.floor(w/1.3));j++){const wx=x+(j-(Math.min(3,Math.floor(w/1.3))-1)/2)*1.1;box('timber',wx,Math.min(h-.55,1.34),back-.035,.70,.13,.07);if((j+Math.round(Math.abs(x)))%2===0)box('timber',wx,Math.min(h-.35,1.58),back-.035,.70,.13,.07);}box('dark',x,h-.10,back,w,.12,.08);if(type==='city'||type==='industrial')box('metal',x+w/2-.28,h+.14,z,.33,.28,.44);}
else{box('trim',x,h-.12,back,w,.16,.08);for(const side of [-1,1])box('stone',x+side*(w/2-.12),.24,back,.20,.48,.12);}
if(out.length>=120)break;}return out.slice(0,120);}
const api={architecture,treeShape,forestTrees,groups,theme,pieces,vegetation,distantElevation,roadDetails,facadeDetails};if(typeof module!=='undefined')module.exports=api;else root.WorldScenery=api;
})(globalThis);