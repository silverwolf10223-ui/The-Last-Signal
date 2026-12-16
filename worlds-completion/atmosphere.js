(function(root){'use strict';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function lighting(hour,weather,indoors=false){const h=((Number.isFinite(hour)?hour:12)%24+24)%24,alt=Math.sin((h-6)/24*Math.PI*2),day=clamp((alt+.12)/.95,0,1),twilight=clamp(1-Math.abs(alt)/.27,0,1)*(h>3&&h<22?1:0),storm=weather==='Storm',rain=weather==='Rain',snow=weather==='Snow',mist=weather==='Fog',cloud=storm?.43:rain?.66:snow?.78:mist?.72:1;
if(indoors)return {sky:[.09,.11,.13],sun:[1,.90,.77],sunIntensity:.24,hemi:1.10,ambient:.48,fog:0,day,twilight};
const sky=[.025+.39*day+.24*twilight,.038+.56*day+.105*twilight,.075+.69*day+.03*twilight].map((v,i)=>clamp(v*(i===2?.82+.18*cloud:cloud)+(snow?.09:0),0,1));
return {sky,sun:[1,1-.31*twilight,1-.50*twilight],sunIntensity:(.035+2.55*day+.25*twilight)*cloud,hemi:.40+1.05*day+.15*twilight,ambient:.13+.23*day,fog:storm?.047:rain?.026:snow?.023:mist?.058:.009,day,twilight};
}
// Low-cost indirect lighting: keep faces and materials readable in the world
// without eliminating night or weather-dependent darkness.
function indirect(hour,weather,indoors=false){const q=lighting(hour,weather,indoors),cloud=['Storm','Rain','Fog','Snow'].includes(weather);if(indoors)return {sky:[.78,.84,.96],ground:[.66,.48,.34],fill:.18};const d=q.day,t=q.twilight;return {sky:[.62+.22*d+.10*t,.72+.18*d,.92+.06*d],ground:[.46+.19*d+.12*t,.42+.16*d,.35+.13*d],fill:(.04+.20*d+.10*t)*(cloud?.80:1)};}
function water(weather){return {amplitude:weather==='Storm'?.28:weather==='Rain'?.18:weather==='Snow'?.08:.07,speed:weather==='Storm'?1.8:weather==='Rain'?1.25:.75};}
function shadowProfile(weather,preset,load=1){const cloud=['Rain','Storm','Fog','Snow'].includes(weather),softness=cloud?2.4:1.4,quality=preset==='low'||load<.68?'low':'filtered';return {quality,radius:quality==='low'?1:softness,normalBias:quality==='low'?.028:.016,bias:-.00025};}
function reflectionBudget(preset,load=1){if(!Number.isFinite(load))load=1;return preset==='low'||load<.65?{size:0,interval:0}:preset==='high'&&load>.85?{size:256,interval:180}:{size:128,interval:350};}
const api={lighting,indirect,water,shadowProfile,reflectionBudget};if(typeof module!=='undefined')module.exports=api;else root.WorldAtmosphere=api;
})(globalThis);
