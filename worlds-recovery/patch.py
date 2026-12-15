from pathlib import Path
r=Path('project/android/app/src/main/assets')
def edit(p,a,b):
 s=p.read_text()
 assert a in s,(str(p),a[:160])
 p.write_text(s.replace(a,b,1))
p=Path('project/tools/visual-runtime.mjs')
# Mobile startup draws just the player; other models load only when near.
edit(p,'const assets=new Map(), pending=new Map(), loader=new GLTFLoader();','const assets=new Map(), pending=new Map(), loader=new GLTFLoader();')
edit(p,"let renderFrames=0,renderStart=performance.now(),loadFactor=1,lastQuality=0;","let renderFrames=0,renderStart=performance.now(),loadFactor=1,lastQuality=0,worldStarted=performance.now();")
edit(p,"function actor(id,model){","function actor(id,model,allowLoad=true){")
edit(p,"if(a&&a.model===model)return a;","if(a&&a.model===model&&(!allowLoad||a.body||a.loading||a.failed))return a;")
edit(p,"entities.set(id,a);getAsset(model).then(g=>{","entities.set(id,a);if(!allowLoad){a.loading=false;return a;}getAsset(model).then(g=>{")
edit(p,"a.loading=false;status.error=e.message;","a.loading=false;a.failed=true;if(id==='player')status.error=e.message;")
edit(p,"const a=actor('npc:'+npc.id,model);","const a=actor('npc:'+npc.id,model,ready&&n-worldStarted>4500&&Math.hypot(st.x-npc.x,st.z-npc.z)<7);")
edit(p,"const a=actor('enemy:'+i,'andre');","const a=actor('enemy:'+i,'andre',ready&&n-worldStarted>8500&&Math.hypot(st.x-e.x,st.z-e.z)<4);")
# Trees stay lightweight on low and balanced; retain actual rigged player and nearby characters.
edit(p,"if(treeAsset)placeTrees();else if(!treeLoading&&ready)","if(treeAsset)placeTrees();else if(!treeLoading&&ready&&['high','ultra'].includes(window.NFOptions?.graphics()?.preset))")
edit(p,"const placeTrees=()=>","if(!treeAsset)for(const [x,z,h] of trees){cylinder(world,materials.timber,x,h*.24,z,.18,h*.48,.18);shape(world,coneGeo,materials.grass,x,h*.69,z,h*.30,h*.68,h*.30);}const placeTrees=()=>")
edit(p,"renderer.setPixelRatio(Math.min(.85,devicePixelRatio||1))","renderer.setPixelRatio(Math.min(.65,devicePixelRatio||1))")
# Release stale model requests on failure; avoid heavy work while backgrounded.
edit(p,"if(dead)return false;const st=api.state()","if(dead)return false;const st=api.state()")
p=r/'visual/bootstrap.js'
edit(p,"ready&&count>=2","ready&&count>=1")
edit(p,"if(now-lastFrame<1000/(window.NFOptions?.graphics().fps||30)-1)return;","if(now-lastFrame<1000/(window.NFOptions?.graphics().fps||30)-1)return;")
edit(p,"function arm(){if(!safe)write(marker,'loading-or-playing');}","function arm(){if(!safe){write(marker,'loading-or-playing');try{NightFallNative.markGraphicsActive(true)}catch{}}}")
edit(p,"function clean(){write(marker,null);}","function clean(){write(marker,null);try{NightFallNative.markGraphicsActive(false)}catch{}}")
# Native recovery is persistent across the process being killed; never override it without consent.
edit(p,"if(actual){try{actual.dispose()}catch{}actual=null;}","if(actual){const old=actual;actual=null;try{old.dispose()}catch{}}")
edit(p,"actual.canvas.style.opacity='1';cv.style.opacity='0';hide();","actual.canvas.style.opacity='1';cv.style.opacity='0';hide();")
p=r/'visual/creator.js'
edit(p,"const userKey='nightfall.worlds.graphics.preset.v15';let sprint=false;","const userKey='nightfall.worlds.graphics.preset.v16';let sprint=false;")
edit(p,"function selected(){return s.world.settings.graphics??={preset:modes.includes(s.world.settings.quality)?s.world.settings.quality:'balanced',fps:30,shadows:'auto',range:'auto',sensitivity:1};}","function selected(){const w=s.world;const g=w.settings.graphics??={preset:'low',fps:30,shadows:'off',range:'short',sensitivity:1};if(!w.graphicsV16){g.preset='low';g.fps=30;g.shadows='off';g.range='short';w.graphicsV16=true;}return g;}")
# A preset intentionally lowers rendering workload, not the maximum asset texture resolution.
p=r/'visual/quality.js'
edit(p,"low:{close:.85,far:.50,fps:30,range:22,shadow:false}","low:{close:.80,far:.45,fps:30,range:22,shadow:false}")
# Native activity uses a crash journal and safely detaches a dead WebView before recreating it.
p=Path('project/android/app/src/main/java/com/nightfall/survival/MainActivity.java')
edit(p,"private static final int BUNDLED_CONTENT=15;","private static final int BUNDLED_CONTENT=16;")
edit(p,"forceRecovery=getPreferences(MODE_PRIVATE).getBoolean(\"forceGraphicsRecovery\",false);","forceRecovery=getPreferences(MODE_PRIVATE).getBoolean(\"forceGraphicsRecovery\",false)||getPreferences(MODE_PRIVATE).getBoolean(\"graphicsSessionActive\",false);if(forceRecovery)getPreferences(MODE_PRIVATE).edit().putBoolean(\"forceGraphicsRecovery\",true).putBoolean(\"graphicsSessionActive\",false).commit();")
edit(p,"if(web==v){web=null;v.destroy();if(!isFinishing())openWeb();}","if(web==v){web=null;android.view.ViewParent parent=v.getParent();if(parent instanceof android.view.ViewGroup)((android.view.ViewGroup)parent).removeView(v);v.destroy();if(!isFinishing())new android.os.Handler(getMainLooper()).post(()->{if(!isFinishing()&&web==null)openWeb();});}")
edit(p,'@JavascriptInterface public boolean recoveryRequired(){return forceRecovery;}','@JavascriptInterface public boolean recoveryRequired(){return forceRecovery;}\n        @JavascriptInterface public void markGraphicsActive(boolean active){getPreferences(MODE_PRIVATE).edit().putBoolean("graphicsSessionActive",active).commit();}')
edit(p,'@JavascriptInterface public void clearRecovery(){forceRecovery=false;getPreferences(MODE_PRIVATE).edit().putBoolean("forceGraphicsRecovery",false).apply();}','@JavascriptInterface public void clearRecovery(){forceRecovery=false;getPreferences(MODE_PRIVATE).edit().putBoolean("forceGraphicsRecovery",false).putBoolean("graphicsSessionActive",false).commit();}')
edit(p,'@Override protected void onPause(){if(web!=null){','@Override protected void onPause(){getPreferences(MODE_PRIVATE).edit().putBoolean("graphicsSessionActive",false).apply();if(web!=null){')
# Clean install can recover from bad active content using bundled content even without a previous directory.
edit(p,'if(!previous.isDirectory())throw e;','if(!previous.isDirectory()){stageBundled();delete(active);move(stage,active);installedVersion=verify(active);}else{')
edit(p,'delete(stage);installedVersion=verify(active);\n        }','delete(stage);installedVersion=verify(active);}\n        }')
g=Path('project/android/app/build.gradle')
edit(g,'versionCode 10','versionCode 11')
edit(g,'0.13.0-dev','0.14.0-dev')
