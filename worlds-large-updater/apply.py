from pathlib import Path
p=Path('project/android/app/src/main/java/com/nightfall/survival/MainActivity.java')
s=p.read_text()
def replace(a,b,count=1):
 global s
 if s.count(a)<count: raise RuntimeError('missing patch anchor: '+a)
 s=s.replace(a,b,count)
replace('100L*1024*1024','LargeUpdate.MAX_BYTES')
replace('private boolean busy=false;','private volatile boolean busy=false;\n    private volatile String updateStatus="Idle";')
replace('@JavascriptInterface public String version()', '@JavascriptInterface public String updateStatus(){return updateStatus;}\n        @JavascriptInterface public String updateCapacity(){return "2 GiB extracted total; 1 GiB per asset; 128 MiB free-space reserve";}\n        @JavascriptInterface public String version()')
replace('busy=true;new Thread(()->{','busy=true;updateStatus="Reading selected ZIP";\n                android.app.ProgressDialog progress=new android.app.ProgressDialog(this);progress.setTitle("Installing offline update");progress.setMessage("Reading archive…");progress.setIndeterminate(true);progress.setCancelable(false);progress.show();new Thread(()->{')
replace('extract(in);int next=verify(stage);','extract(in, (bytes,files)->{updateStatus=String.format(Locale.ROOT,"Extracted %.1f MiB · %d files",bytes/1048576.0,files);runOnUiThread(()->progress.setMessage(updateStatus));});updateStatus="Verifying checksums";runOnUiThread(()->progress.setMessage(updateStatus));int next=verify(stage);')
replace('busy=false;reload("Update "+next+" installed. Saves retained.");','busy=false;updateStatus="Installed content "+next;progress.dismiss();reload("Update "+next+" installed. Saves retained.");')
replace('busy=false;notice("Update rejected: "+e.getMessage());','busy=false;updateStatus="Rejected: "+e.getMessage();progress.dismiss();notice("Update rejected: "+e.getMessage());')
a=s.index('    private void extract(')
b=s.index('    private int verify(',a)
s=s[:a]+'''    private void extract(InputStream source,LargeUpdate.Progress progress) throws Exception {
        delete(stage);if(!stage.mkdirs())throw new IOException("Cannot create staging directory");
        LargeUpdate.extract(source,stage,progress);
    }
    private static boolean validName(String n){return LargeUpdate.validName(n);}
'''+s[b:]
replace('mf.length()>1024*1024','mf.length()>LargeUpdate.MAX_MANIFEST')
replace('files.length()>4095','files.length()>LargeUpdate.MAX_FILES-1')
replace('Update exceeds 100 MB uncompressed','Update exceeds permitted size')
p.write_text(s)
p.with_name('LargeUpdate.java').write_text(Path('worlds-large-updater/LargeUpdate.java').read_text())
g=Path('project/android/app/build.gradle')
s=g.read_text()
assert 'versionCode 8' in s and '0.8.0-dev' in s
g.write_text(s.replace('versionCode 8','versionCode 9').replace('0.8.0-dev','0.9.0-dev'))
