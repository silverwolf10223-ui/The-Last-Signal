(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NFQuality=api})(typeof globalThis!=='undefined'?globalThis:this,()=>{
const presets={low:{close:.85,far:.50,fps:30,range:22,shadow:false},balanced:{close:1.15,far:.65,fps:30,range:34,shadow:false},high:{close:1.5,far:.75,fps:30,range:44,shadow:true},ultra:{close:1.8,far:.85,fps:30,range:52,shadow:true}};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function profile(q){return presets[q]||presets.balanced}
function target(q,zoom,deviceRatio=1,load=1){const p=profile(q),t=clamp((zoom-.3)/1.8,0,1);return Math.max(.4,Math.round(Math.min(deviceRatio,p.close+(p.far-p.close)*t)*clamp(load,.55,1)*20)/20)}
function motionFacing(dx,dz){return Math.hypot(dx,dz)>.001?Math.atan2(dx,dz):null}
function inPlace(clip){for(const t of clip.tracks||[]){if(!/\b(?:hips|pelvis|root|armature)[^.]*(?:\.position)$/i.test(t.name)&&!/(?:mixamorig[:_]?hips|rootnode)\.position$/i.test(t.name))continue;const a=t.values;if(t.getValueSize()!==3||a.length<3)continue;for(let i=3;i<a.length;i+=3){a[i]=a[0];a[i+2]=a[2]}}return clip}
return {presets,clamp,profile,target,motionFacing,inPlace}
});