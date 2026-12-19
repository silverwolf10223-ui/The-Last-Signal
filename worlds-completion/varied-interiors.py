from pathlib import Path
import shutil
r=Path('project/android/app/src/main/assets');src=Path('worlds-completion')
def nf(p,a,b):
 p=Path(p);s=p.read_text();assert a in s,(p,a[:100]);p.write_text(s.replace(a,b,1))
p=r/'expedition-interior.js'
nf(p,"const divided=s?.world?.expeditionPartitions?.[id]===1;const key=[map,seed,M.version(seed),id,floor,divided?1:0].join(':');","const divided=s?.world?.expeditionPartitions?.[id]===1,varied=s?.world?.expeditionLayouts?.[id]===1;const key=[map,seed,M.version(seed),id,floor,divided?1:0,varied?1:0].join(':');")
nf(p," const sideWidth=Math.min",""" const roll=(n)=>{let h=Math.imul(hash^(floor*13831+n*72337),0x45d9f3b);h=Math.imul(h^(h>>>16),0x45d9f3b);return ((h^(h>>>16))>>>0)/4294967296;};
 const colorShift=(v)=>{const d=[-16,-8,0,8,16][Math.floor(roll(99)*5)],byte=n=>Math.max(0,Math.min(255,n+d));return byte(v>>>16)*65536+byte((v>>>8)&255)*256+byte(v&255);};
 const style=varied?{...c,wall:colorShift(c.wall),base:colorShift(c.base),accent:colorShift(c.accent)}:c;
 const sideWidth=Math.min""")
nf(p,"     props.push({id:side+':'+k,type,x,z,w:sideWidth,d:depth,label:labels[type]||'Storage',side,loot:side===-1&&k===0});","""     const primary=side===-1&&k===0,local=varied&&!primary&&!divided,rand=roll((side+2)*7+k);
     const w=local?sideWidth*(.83+.17*rand):sideWidth,d=local?depth*(.83+.17*roll((side+2)*27+k)):depth;
     const px=x+side*(sideWidth-w)/2,pz=z+(local?(roll((side+2)*43+k)-.5)*Math.min(.20,step-depth-.12):0);
     const alternatives= b.kind==='home'&&floor===0&&side===1&&type==='table'?['table','sofa','bench']:null;
     const actual=local&&alternatives?alternatives[Math.floor(rand*alternatives.length)]:type;
     props.push({id:side+':'+k,type:actual,x:px,z:pz,w,d,label:labels[actual]||'Storage',side,loot:primary});""")
nf(p,"const plan={building:b,style:c,","const plan={building:b,style,")
nf(p,"function enablePartitions(s,b){","""function validLayouts(s){const a=s.world.expeditionLayouts;return a===undefined||s.world.genre==='apocalypse'&&a&&typeof a==='object'&&!Array.isArray(a)&&Object.keys(a).length<=5000&&Object.entries(a).every(([id,v])=>/^map[0-2]_-?\\d{1,3}_-?\\d{1,3}(?:_s[0-3]|_l0)?$/.test(id)&&v===1);}
function enableLayout(s,b){if(s.world.genre!=='apocalypse'||b.custom||s.world.expeditionLayouts?.[b.id]===1)return;
 const key='exp:'+s.world.mapJourney.map+':'+b.id;
 if(s.world.overhaul?.places?.[key]||Object.keys(s.world.expeditionFurniture||{}).some(k=>k.startsWith(b.id+':f'))||Object.keys(s.world.expeditionLoot?.claimed||{}).some(k=>k==='b:'+b.id||k.startsWith('c:'+b.id+':')))return;
 const a=s.world.expeditionLayouts??={};if(Object.keys(a).length<5000)a[b.id]=1;
}
function enablePartitions(s,b){""")
nf(p,"threats()?.pause(s);enablePartitions(s,p.building);","threats()?.pause(s);enableLayout(s,p.building);enablePartitions(s,p.building);")
nf(p,"const api={transition,","const api={validLayouts,transition,")
p=r/'save-audit.js'
nf(p,"if(s?.world?.expeditionPartitions!==undefined","if(s?.world?.expeditionLayouts!==undefined&&!I?.validLayouts?.(s))return false;if(s?.world?.expeditionPartitions!==undefined")
shutil.copyfile(src/'varied-interiors.test.cjs',Path('project/tests/varied-interiors.test.cjs'))
