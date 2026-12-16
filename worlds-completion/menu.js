(function(root){'use strict';
const groups=['All','Story','Character','World','System'];
function category(text){const t=String(text||'').toLowerCase();if(/save|settings|graphics|admin|diagnostic|performance|update|reset|hud|audio|control/.test(t))return 'System';if(/character|appearance|skill|achievement|inventory|equipment|relationship|personality/.test(t))return 'Character';if(/campaign|chapter|adventure|quest|story|journal|introduction/.test(t))return 'Story';return 'World';}
function snapshot(s){const title=root.WorldSystems?.title(s)||root.NFOptions?.character()?.name||'Adventure',genre=s.world.genre,region=root.Worlds?.genres?.[genre]?.towns?.[s.world.zone]||'Current region';return {title,genre,region,level:s.level||1,hp:Math.max(0,Math.min(100,s.hp||0)),day:1+Math.floor((s.world.sim?.hour||0)/24)};}
const api={groups,category,snapshot};if(typeof module!=='undefined')module.exports=api;else root.WorldMenu=api;
})(globalThis);