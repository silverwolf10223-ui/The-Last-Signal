'use strict';
(()=>{
const R=WorldRenderOptions;
function graphics(){const p=panel('Rendering detail'),st=window.NFVisualStatus||{};para(p,'Texture filtering controls how textures appear at a distance. Source image resolution is unchanged. Higher filtering can increase GPU workload.');const select=document.createElement('select');select.setAttribute('aria-label','Texture filtering quality');for(const v of R.modes){const o=document.createElement('option');o.value=v;o.textContent=v;select.append(o);}select.value=R.texture(s);select.onchange=()=>{R.set(s,select.value);persist();};p.append(select);sectionTitle(p,'Renderer diagnostics');para(p,'FPS: '+(Number.isFinite(st.renderFPS)?st.renderFPS.toFixed(1):'Unavailable')+' · Textures: '+(st.textureCount??'Unavailable')+' · Geometry objects: '+(st.geometryCount??'Unavailable'));para(p,'Draw calls: '+(st.drawCalls??'Unavailable')+' · Triangles: '+(st.triangles??'Unavailable'));para(p,'GPU utilization and GPU memory are not exposed by this Android WebView.');p.append(btn('Refresh diagnostics',graphics),btn('Return to settings',()=>settings()),btn('Return to world',closePanel));}
const oldSettings=settings;settings=function(){oldSettings();$('panel').append(btn('Texture filtering & renderer diagnostics',graphics));};$('settings').onclick=settings;
window.NFRenderOptions=graphics;
})();
