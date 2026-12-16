from pathlib import Path
p=Path('project/android/app/src/main/java/com/nightfall/survival/MainActivity.java');s=p.read_text()
def rep(a,b):
 global s
 assert a in s,a[:100]
 s=s.replace(a,b,1)
rep('private static final int BUNDLED_CONTENT=11;','private static final int BUNDLED_CONTENT=15;')
rep('private WebView web;','private WebView web; private boolean forceRecovery=false; private long lastCpu=0,lastWall=0; private boolean resumed=false;')
a=s.index('        try { initialize(); }')
b=s.index('        web=new WebView(this);',a)
s=s[:a]+'''        forceRecovery=getPreferences(MODE_PRIVATE).getBoolean("forceGraphicsRecovery",false);
        android.widget.TextView splash=new android.widget.TextView(this);
        splash.setText("NIGHTFALL : WORLDS\\n\\nChecking offline game files…");
        splash.setTextColor(0xffe5cd9c);splash.setTextSize(24);splash.setGravity(android.view.Gravity.CENTER);splash.setBackgroundColor(0xff101921);setContentView(splash);
        busy=true;
        new Thread(()->{try{initialize();runOnUiThread(()->{busy=false;if(!isFinishing())openWeb();});}catch(Exception e){runOnUiThread(()->{busy=false;if(!isFinishing())new AlertDialog.Builder(this).setTitle("Game content error").setMessage(e.toString()).setItems(new String[]{"Install offline update ZIP","Restore previous content","Exit"},(d,i)->{if(i==0)chooseUpdate();else if(i==1)confirmRollback();else finish();}).show();});}}).start();
    }
    private void openWeb(){
'''+s[b:]
rep('            @Override public boolean shouldOverrideUrlLoading','''            @Override public boolean onRenderProcessGone(WebView v,android.webkit.RenderProcessGoneDetail detail){
                forceRecovery=true;
                getPreferences(MODE_PRIVATE).edit().putBoolean("forceGraphicsRecovery",true).putString("lastRendererExit",new java.util.Date()+": "+(detail.didCrash()?"WebView renderer crashed":"WebView renderer killed; possible memory pressure")+", priority "+detail.rendererPriorityAtExit()).commit();
                if(web==v){web=null;v.destroy();if(!isFinishing())openWeb();}
                return true;
            }
            @Override public boolean shouldOverrideUrlLoading''')
# Replace fixed bundled asset lists with one streamed, manifest-verified archive.
a=s.index('        if(!active.isDirectory()){')
b=s.index('        try{installedVersion=verify(active);}',a)
s=s[:a]+'''        if(!active.isDirectory()){
            stageBundled();installedVersion=verify(stage);move(stage,active);
        }
'''+s[b:]
a=s.index('            if(!stage.mkdirs())throw new IOException("Cannot stage bundled update");')
b=s.index('        }\n        getPreferences',a)
s=s[:a]+'''            stageBundled();activate(verify(stage));
'''+s[b:]
a=s.index('    private static String[] bundledNames()')
b=s.index('    private class NativeControls',a)
s=s[:a]+'''    private void stageBundled() throws Exception {
        delete(stage);if(!stage.mkdirs())throw new IOException("Cannot stage bundled content");
        try(InputStream in=getAssets().open("bundled-content.zip")){LargeUpdate.extract(in,stage,null);}
        if(verify(stage)!=BUNDLED_CONTENT)throw new IOException("Unexpected bundled content version");
    }
'''+s[b:]
rep('        @JavascriptInterface public String memorySnapshot(){','''        @JavascriptInterface public boolean recoveryRequired(){return forceRecovery;}
        @JavascriptInterface public void clearRecovery(){forceRecovery=false;getPreferences(MODE_PRIVATE).edit().putBoolean("forceGraphicsRecovery",false).apply();}
        @JavascriptInterface public String lastCrash(){return getPreferences(MODE_PRIVATE).getString("lastRendererExit","");}
        @JavascriptInterface public synchronized String memorySnapshot(){''')
rep('                o.put("timestampMs",System.currentTimeMillis());','''                long cpu=android.os.Process.getElapsedCpuTime(),wall=SystemClock.elapsedRealtime();
                if(lastWall==0||wall<lastWall||cpu<lastCpu){lastCpu=cpu;lastWall=wall;}
                else if(wall-lastWall>=500){o.put("hostCpuPercent",100.0*(cpu-lastCpu)/(wall-lastWall));lastCpu=cpu;lastWall=wall;}
                // Optional Qualcomm driver counters. Android may deny access; never invent GPU utilization.
                try(java.io.BufferedReader br=new java.io.BufferedReader(new java.io.FileReader("/sys/class/kgsl/kgsl-3d0/gpubusy"))){
                    String line=br.readLine();if(line!=null){String[] v=line.trim().split("\\\\s+");if(v.length==2){long busy=Long.parseLong(v[0]),total=Long.parseLong(v[1]);if(total>0&&busy>=0&&busy<=total){o.put("gpuUtilizationPercent",100.0*busy/total);o.put("gpuUtilizationSource","KGSL driver");}}}
                }catch(Exception ignored){}
                o.put("timestampMs",System.currentTimeMillis());''')
rep('private void reload(String text){if(web!=null){web.clearCache(true);web.loadUrl(entry());}notice(text);}','private void reload(String text){if(web!=null){web.clearCache(true);web.loadUrl(entry());}else openWeb();notice(text);}')
rep('new String[]{"Return to game","Install offline update ZIP","Restore previous content","Exit"},(d,i)->{if(i==1)chooseUpdate();else if(i==2)confirmRollback();else if(i==3)finish();}','new String[]{"Return to game","Install offline update ZIP","Restore previous content","Launch in recovery graphics","Exit"},(d,i)->{if(i==1)chooseUpdate();else if(i==2)confirmRollback();else if(i==3){forceRecovery=true;getPreferences(MODE_PRIVATE).edit().putBoolean("forceGraphicsRecovery",true).apply();reload("Recovery graphics");}else if(i==4)finish();}')
rep('    @Override protected void onPause(){','''    @Override public void onTrimMemory(int level){super.onTrimMemory(level);if((level==android.content.ComponentCallbacks2.TRIM_MEMORY_RUNNING_LOW||level==android.content.ComponentCallbacks2.TRIM_MEMORY_RUNNING_CRITICAL)&&web!=null)web.evaluateJavascript("window.NFNativeLowMemory?.()",null);}
    @Override protected void onPause(){''')
p.write_text(s)
g=Path('project/android/app/build.gradle');s=g.read_text()
assert 'versionCode 9' in s
g.write_text(s.replace('versionCode 9','versionCode 10').replace("0.9.0-dev","0.13.0-dev").replace('android { namespace','android { androidResources { noCompress += "zip" }; namespace'))
