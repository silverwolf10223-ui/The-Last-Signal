'use strict';
(()=>{
  const overlay=document.createElement('div');
  overlay.id='nf-campaign-preload';
  Object.assign(overlay.style,{position:'fixed',inset:'0',zIndex:'2000',background:'#121b20',display:'none',alignItems:'center',justifyContent:'center',flexDirection:'column',gap:'12px',color:'#e8e3d2',padding:'20px',textAlign:'center'});
  const title=document.createElement('strong');title.textContent='Preparing world';
  const detail=document.createElement('div'),progress=document.createElement('progress');progress.style.width='min(380px,80vw)';progress.max=1;progress.value=0;
  const retry=document.createElement('button');retry.textContent='Save and restart graphics';retry.hidden=true;retry.onclick=()=>{try{if(typeof persist==='function'&&!persist())return;}catch{return;}location.reload();};
  overlay.append(title,detail,progress,retry);document.body.append(overlay);
  const warning=document.createElement('div');warning.id='nf-recovery-warning';const warningText=document.createElement('span');warningText.textContent='Recovery graphics active — realistic renderer interrupted. ';const try3D=document.createElement('button');try3D.textContent='Retry realistic graphics';try3D.style.fontSize='11px';try3D.onclick=()=>{if(!window.NFRetryRealistic?.())warningText.textContent='Could not save safely. Open diagnostics before retrying. ';};warning.append(warningText,try3D);
  Object.assign(warning.style,{position:'fixed',bottom:'4px',left:'25%',right:'25%',zIndex:'30',background:'#38281ce8',color:'#ffe4bb',fontSize:'11px',padding:'5px',borderRadius:'5px',pointerEvents:'auto',textAlign:'center',display:'none'});
  document.body.append(warning);
  let pendingAt=0;
  function update(){
    const v=window.NFVisualStatus||{},initial=document.getElementById('nf-startup'),recover=v.state==='Recovery graphics active';
    const gate=window.NFAssetGate===true&&!recover;
    const covered=initial&&!initial.hidden;
    if(gate){if(!pendingAt)pendingAt=performance.now();}else pendingAt=0;
    const show=gate&&!covered&&(performance.now()-pendingAt>200||!!v.error);
    overlay.style.display=show?'flex':'none';
    const p=v.preload||{};
    progress.max=p.total||1;progress.value=p.ready||0;
    detail.textContent=v.error||'Local models '+(p.ready||0)+' / '+(p.total||0)+' · preparing textures and animations. Gameplay is paused.';
    retry.hidden=!v.error;
    warning.style.display=recover?'block':'none';
  }
  setInterval(update,150);update();
})();
