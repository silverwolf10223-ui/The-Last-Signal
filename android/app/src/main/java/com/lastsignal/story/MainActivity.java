package com.lastsignal.story;

import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
import android.content.Intent;
import android.content.ActivityNotFoundException;
import android.content.ContentValues;
import android.net.Uri;
import android.net.ConnectivityManager;
import android.net.NetworkInfo;
import android.provider.MediaStore;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.ValueCallback;
import android.webkit.WebSettings;
import android.util.Log;
import android.view.WindowManager;
import android.widget.Toast;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import java.util.Set;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.io.File;
import java.io.FileOutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Map;
import java.util.HashMap;
import java.nio.file.Files;
import java.io.ByteArrayOutputStream;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

public final class MainActivity extends Activity {
 private static final String APP_ORIGIN="appassets.androidplatform.net";
 private static final String WEB_HOST="the-last-signal-1.onrender.com";
 private final Object webLock=new Object();
 private volatile Map<String,byte[]> liveAssets=new HashMap<>();
 private volatile String liveVersion="Bundled NightFall 8.4.0";
 private static final int FILE_PICKER=41;
 private static final int MODEL_PICKER=42;
 private static final int ZIP_PICKER=43;
 private WebView webView;
 private TextToSpeech localTts;
 private boolean localTtsReady=false;
 private String pendingSpeech=null;
 private float pendingRate=0.96f,pendingPitch=1.0f;
 private ValueCallback<Uri[]> fileCallback;
 // Use one shared bridge instance so model imports can call its private import handler.
 private final OfflineBridge offlineBridge=new OfflineBridge();
 private final ExecutorService aiWorker=Executors.newSingleThreadExecutor();
 private volatile boolean isDownloading=false;
 private volatile String modelProgress="Model not downloaded";
 private static final String MODEL_NAME="qwen2.5-0.5b-instruct-q4_k_m.gguf";
 // Exact immutable model revision and SHA-256 avoid accidental or tampered model files.
 private static final String MODEL_URL="https://huggingface.co/bartowski/Qwen2.5-0.5B-Instruct-GGUF/resolve/eadd1b868ae382c989d828189bdb8e5d34dc675c/Qwen2.5-0.5B-Instruct-Q4_K_M.gguf";
 private static final String MODEL_SHA256="6eb923e7d26e9cea28811e1a8e852009b21242fb157b26149d3b188f3a8c8653";
 private static final long MODEL_BYTES=398_000_000L; // approximate, used only for progress fallback
 private static final boolean NATIVE_AVAILABLE;
 static {
  boolean available=false;
  try { System.loadLibrary("tls_offline"); available=true; }
  catch(UnsatisfiedLinkError error) { Log.e("LastSignal", "Local inference library unavailable",error); }
  NATIVE_AVAILABLE=available;
 }
 private static native String nativeGenerate(String modelPath,String prompt,int maxTokens);
 private File modelFile(){return new File(getFilesDir(),MODEL_NAME);}
 private boolean modelReady(){File file=modelFile();return file.isFile()&&file.length()>390_000_000L&&file.length()<450_000_000L;}
 private File partialModel(){return new File(getFilesDir(),MODEL_NAME+".partial");}
 private void sendToGame(String js){runOnUiThread(()->{if(webView!=null)webView.evaluateJavascript(js,null);});}
 private void aiStatus(String message){
  modelProgress=message;
  sendToGame("window.TLSOfflineAI&&window.TLSOfflineAI._nativeStatus("+JSONObject.quote(message)+")");
 }


 // Trusted first-party web assets: fetch an allowlisted release over HTTPS, verify SHA-256
 // against the hosted manifest, then atomically activate the in-memory release.
 // Offline launches continue using the packaged files. Android native code is never updated here.
 private byte[] getHttpsBytes(String resource,int max) throws Exception {
  URL url=new URL("https://"+WEB_HOST+resource);
  HttpURLConnection c=(HttpURLConnection)url.openConnection();
  c.setConnectTimeout(2500);c.setReadTimeout(3500);c.setInstanceFollowRedirects(false);
  try{
   if(c.getResponseCode()!=200)throw new java.io.IOException("Web update unavailable");
   if(c.getContentLengthLong()>max)throw new java.io.IOException("Asset size exceeded");
   ByteArrayOutputStream out=new ByteArrayOutputStream();try(InputStream in=c.getInputStream()){
    byte[] buf=new byte[8192];int n;while((n=in.read(buf))!=-1){if(out.size()+n>max)throw new java.io.IOException("Asset too large");out.write(buf,0,n);}
   }return out.toByteArray();
  }finally{c.disconnect();}
 }
 private boolean validHash(byte[] bytes,String expected) throws Exception {
  MessageDigest d=MessageDigest.getInstance("SHA-256");StringBuilder sb=new StringBuilder();
  for(byte b:d.digest(bytes))sb.append(String.format(Locale.US,"%02x",b&255));
  return sb.toString().equals(expected);
 }
 private String webMime(String file){
  if(file.endsWith(".css"))return "text/css";
  if(file.endsWith(".js"))return "text/javascript";
  if(file.endsWith(".webp"))return "image/webp";
  if(file.endsWith(".png"))return "image/png";
  if(file.endsWith(".jpg"))return "image/jpeg";
  if(file.endsWith(".svg"))return "image/svg+xml";
  if(file.endsWith(".json"))return "application/json";
  return "text/html";
 }
 private boolean compatibleNightFallContent(byte[] index){
  if(index==null)return false;
  String page=new String(index,StandardCharsets.UTF_8);
  java.util.regex.Matcher m=java.util.regex.Pattern
    .compile("src=[\"']/tls-v34\\.js\\?v=nf-dungeon-(\\d+)")
    .matcher(page);
  if(!m.find())return false;
  try{return Integer.parseInt(m.group(1))>=2;}catch(NumberFormatException ignored){return false;}
 }
 private File webCache(){return new File(getFilesDir(),"tls_web_cache");}
 private void loadCachedWebAssets(){
  try{
   File base=webCache(),manifestFile=new File(base,"manifest.json");
   if(!manifestFile.isFile())return;
   JSONObject m=new JSONObject(new String(Files.readAllBytes(manifestFile.toPath()),StandardCharsets.UTF_8));
   JSONObject hashes=m.getJSONObject("assets");HashMap<String,byte[]> cached=new HashMap<>();int sum=0;
   java.util.Iterator<String> keys=hashes.keys();
   while(keys.hasNext()){
    String name=keys.next();
    if(!name.matches("(?:index\\.html|[a-zA-Z0-9_-]+\\.(?:js|css))"))throw new Exception("Unsafe cached path");
    byte[] bytes=Files.readAllBytes(new File(base,name).toPath());sum+=bytes.length;
    if(sum>32000000||!validHash(bytes,hashes.getString(name)))throw new Exception("Cached file changed");
    cached.put("/"+name,bytes);
   }
   if(compatibleNightFallContent(cached.get("/index.html"))){liveAssets=cached;liveVersion=m.optString("version","Cached web update");}
   else Log.i("LastSignal","Ignoring older cached web UI; keeping NightFall 8.4.0 bundle");
  }catch(Exception e){Log.w("LastSignal","Using bundled files: corrupt cache",e);}
 }
 private void saveCachedWebAssets(JSONObject manifest,Map<String,byte[]> verified){
  try{
   File base=webCache();if(!base.exists()&&!base.mkdirs())return;
   for(Map.Entry<String,byte[]> item:verified.entrySet()){
    try(FileOutputStream out=new FileOutputStream(new File(base,item.getKey().substring(1)))){out.write(item.getValue());}
   }
   // Write manifest last. It serves as the commit point for a complete release.
   File temp=new File(base,"manifest.tmp");
   try(FileOutputStream out=new FileOutputStream(temp)){out.write(manifest.toString().getBytes(StandardCharsets.UTF_8));}
   File target=new File(base,"manifest.json");
   if(!temp.renameTo(target))Log.w("LastSignal","Could not persist web manifest; in-memory version still works");
  }catch(Exception e){Log.w("LastSignal","Web release works in memory, but disk cache unavailable",e);}
 }
 private void refreshLiveWebAssets(){
  synchronized(webLock){
   try{
    byte[] bytes=getHttpsBytes("/api/web-manifest",220000);
    JSONObject manifest=new JSONObject(new String(bytes,StandardCharsets.UTF_8));
    JSONObject hashes=manifest.getJSONObject("assets");
    if(!hashes.has("index.html")||hashes.length()>70)throw new Exception("Invalid web manifest");
    HashMap<String,byte[]> next=new HashMap<>();int total=0;
    java.util.Iterator<String> it=hashes.keys();
    while(it.hasNext()){
     String file=it.next();
     if(!file.matches("(?:index\\.html|[a-zA-Z0-9_-]+\\.(?:js|css))"))throw new Exception("Invalid asset path");
     String expected=hashes.getString(file);if(!expected.matches("[0-9a-f]{64}"))throw new Exception("Invalid asset checksum");
     byte[] content=getHttpsBytes("/"+file,1800000);total+=content.length;
     if(total>8000000||!validHash(content,expected))throw new Exception("Web update checksum mismatch");
     next.put("/"+file,content);
    }
    if(!compatibleNightFallContent(next.get("/index.html")))throw new Exception("Hosted web update predates NightFall dungeon rules");
    saveCachedWebAssets(manifest,next);
    liveAssets=next;liveVersion=manifest.optString("version","Live web update");
    Log.i("LastSignal","Web release activated: "+liveVersion);
   }catch(Exception err){Log.w("LastSignal","Keeping last working web UI: "+err.getMessage());}
  }
 }

 // An offline cumulative ZIP updates web content only. It never touches
 // WebView localStorage, save slots, Android permissions or native code.
 private void zipStatus(String phase,String message){
  sendToGame("window.TLSLatestContent&&window.TLSLatestContent.receive("+
    JSONObject.quote(phase)+","+JSONObject.quote(message)+")");
 }
 private void importWebZip(Uri selectedZip){
  zipStatus("checking","Opening NightFall update ZIP…");
  try{
   HashMap<String,byte[]> verified=new HashMap<>();
   JSONObject manifest=null;
   int total=0,entries=0;
   try(InputStream input=getContentResolver().openInputStream(selectedZip)){
    if(input==null)throw new Exception("The selected ZIP could not be opened");
    try(java.util.zip.ZipInputStream zip=new java.util.zip.ZipInputStream(input)){
     java.util.zip.ZipEntry entry;
     while((entry=zip.getNextEntry())!=null){
      if(entry.isDirectory())throw new Exception("Folders are not allowed in update ZIPs");
      String name=entry.getName();
      if(!"nightfall-update.json".equals(name)&&
         !name.matches("(?:index\\.html|[a-zA-Z0-9_-]+\\.(?:js|css))"))
       throw new Exception("Unsupported ZIP path: "+name);
      if(++entries>100)throw new Exception("Update contains too many files");
      if(entry.getSize()>4_000_000)throw new Exception("Update file is too large");
      ByteArrayOutputStream out=new ByteArrayOutputStream();
      byte[] chunk=new byte[8192];int count;
      while((count=zip.read(chunk))!=-1){
       if(out.size()+count>4_000_000||total+count>32_000_000)
        throw new Exception("Update exceeds the safe content limit");
       out.write(chunk,0,count);total+=count;
      }
      byte[] bytes=out.toByteArray();
      if("nightfall-update.json".equals(name)){
       if(manifest!=null||bytes.length>150_000)throw new Exception("Invalid update manifest");
       manifest=new JSONObject(new String(bytes,StandardCharsets.UTF_8));
      }else if(verified.put("/"+name,bytes)!=null){
       throw new Exception("Duplicate ZIP file: "+name);
      }
      zip.closeEntry();
     }
    }
   }
   if(manifest==null||!"nightfall-web-update-v1".equals(manifest.optString("format")))
    throw new Exception("This is not a NightFall cumulative update ZIP");
   String version=manifest.optString("version","");
   if(!version.matches("[0-9]+\\.[0-9]+\\.[0-9]+"))
    throw new Exception("Update version is invalid");
   JSONObject hashes=manifest.getJSONObject("assets");
   if(!verified.containsKey("/index.html")||hashes.length()!=verified.size())
    throw new Exception("The ZIP is missing required content files");
   for(Map.Entry<String,byte[]> item:verified.entrySet()){
    String filename=item.getKey().substring(1);
    String expected=hashes.optString(filename,"");
    if(!expected.matches("[a-f0-9]{64}")||!validHash(item.getValue(),expected))
     throw new Exception("Content verification failed: "+filename);
   }
   if(!compatibleNightFallContent(verified.get("/index.html")))
    throw new Exception("This ZIP would downgrade NightFall dungeon and story features");
   zipStatus("installing","Verified "+verified.size()+" files. Saving the complete update…");
   synchronized(webLock){
    saveCachedWebAssets(manifest,verified);
    File saved=new File(webCache(),"manifest.json");
    if(!saved.isFile()||
       !new String(Files.readAllBytes(saved.toPath()),StandardCharsets.UTF_8)
          .equals(manifest.toString()))
     throw new Exception("Could not persist the update; original game is unchanged");
    liveAssets=verified;
    liveVersion="NightFall "+version+" (ZIP)";
   }
   zipStatus("complete","NightFall "+version+" installed. Your saves and settings were kept.");
   runOnUiThread(()->{if(webView!=null)webView.reload();});
  }catch(Exception error){
   Log.w("LastSignal","ZIP update refused: "+error.getMessage());
   zipStatus("error","ZIP update failed: "+error.getMessage()+". Your saved adventures are unchanged.");
  }
 }
 private final class LocalZipBridge {
  @JavascriptInterface public String status(){return liveVersion;}
  @JavascriptInterface public void importZip(){
   runOnUiThread(()->{
    try{
     Intent intent=new Intent(Intent.ACTION_OPEN_DOCUMENT);
     intent.addCategory(Intent.CATEGORY_OPENABLE);
     intent.setType("application/zip");
     intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
     startActivityForResult(intent,ZIP_PICKER);
    }catch(Exception error){zipStatus("error","Cannot open the ZIP picker: "+error.getMessage());}
   });
  }
 }

 @Override public void onCreate(Bundle savedInstanceState){
  super.onCreate(savedInstanceState);
  getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
  loadCachedWebAssets();
  webView=new WebView(this);
  WebSettings settings=webView.getSettings();
  settings.setJavaScriptEnabled(true);
  settings.setDomStorageEnabled(true);
  settings.setAllowFileAccess(false);
  settings.setAllowContentAccess(false);
  settings.setJavaScriptCanOpenWindowsAutomatically(false);
  settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  settings.setMediaPlaybackRequiresUserGesture(true);
  webView.addJavascriptInterface(new ExportBridge(),"TLSNative");
  webView.addJavascriptInterface(offlineBridge,"TLSOfflineNative");
  webView.addJavascriptInterface(new VoiceBridge(),"TLSVoiceNative");
  webView.addJavascriptInterface(new UpdateBridge(this,webView),"TLSUpdateNative");
  webView.addJavascriptInterface(new LocalZipBridge(),"TLSLocalUpdateNative");
  webView.addJavascriptInterface(new Object(){
   @JavascriptInterface public void refresh(){
    aiWorker.execute(()->{refreshLiveWebAssets();runOnUiThread(()->{if(webView!=null)webView.reload();});});
   }
   @JavascriptInterface public String version(){return liveVersion;}
  },"TLSWebUpdateNative");
  webView.setWebViewClient(new WebViewClient(){
   @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest request){
    Uri url=request.getUrl();
    if(!"https".equals(url.getScheme())||!APP_ORIGIN.equals(url.getHost()))return null;
    String resource=url.getPath();
    if(resource==null||resource.equals("/"))resource="/index.html";
    // Reject traversal and percent-encoded tricks rather than reading outside bundled assets.
    if(resource.contains("..")||resource.contains("\\")||resource.indexOf('\0')>=0)return new WebResourceResponse("text/plain","UTF-8",null);
    byte[] live=liveAssets.get(resource);
    if(live!=null)return new WebResourceResponse(webMime(resource),"UTF-8",new java.io.ByteArrayInputStream(live));
    String file="www"+resource;
    String mime="text/html";
    if(file.endsWith(".svg"))mime="image/svg+xml";
    else if(file.endsWith(".png"))mime="image/png";
    else if(file.endsWith(".webp"))mime="image/webp";
    else if(file.endsWith(".jpg")||file.endsWith(".jpeg"))mime="image/jpeg";
    else if(file.endsWith(".webmanifest"))mime="application/manifest+json";
    else if(file.endsWith(".js"))mime="text/javascript";
    else if(file.endsWith(".css"))mime="text/css";
    try{
     InputStream stream=getAssets().open(file);
     return new WebResourceResponse(mime,"UTF-8",stream);
    }catch(Exception e){Log.w("LastSignal","Missing asset: "+file);return new WebResourceResponse("text/plain","UTF-8",null);}
   }
   @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){
    Uri url=request.getUrl();
    if("https".equals(url.getScheme()) && APP_ORIGIN.equals(url.getHost()))return false;
    if(request.isForMainFrame()){
     try{startActivity(new Intent(Intent.ACTION_VIEW,url));}catch(Exception ignored){}
     return true;
    }
    return false;
   }
  });
  webView.setWebChromeClient(new WebChromeClient(){
   @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> callback,FileChooserParams params){
    if(fileCallback!=null)fileCallback.onReceiveValue(null);
    fileCallback=callback;
    try{
     Intent intent=new Intent(Intent.ACTION_OPEN_DOCUMENT);
     intent.addCategory(Intent.CATEGORY_OPENABLE);
     intent.setType("application/json");
     startActivityForResult(intent,FILE_PICKER);return true;
    }catch(ActivityNotFoundException e){fileCallback=null;return false;}
   }
   @Override public void onPermissionRequest(android.webkit.PermissionRequest request){request.deny();}
  });
  setContentView(webView);
  webView.loadUrl("https://"+APP_ORIGIN+"/index.html");
 }
 @Override protected void onActivityResult(int code,int resultCode,Intent data){
  super.onActivityResult(code,resultCode,data);
  if(code==ZIP_PICKER){
   if(resultCode==RESULT_OK&&data!=null&&data.getData()!=null){
    Uri zipFile=data.getData();aiWorker.execute(()->importWebZip(zipFile));
   }
   return;
  }
  if(code==MODEL_PICKER){
   if(resultCode==RESULT_OK&&data!=null&&data.getData()!=null){
    Uri selected=data.getData();
    if(isDownloading){aiStatus("Wait for your current download before importing a model.");return;}
    isDownloading=true;
    aiWorker.execute(()->offlineBridge.importFromDevice(selected));
   }
   return;
  }
  if(code==FILE_PICKER&&fileCallback!=null){
   fileCallback.onReceiveValue(resultCode==RESULT_OK&&data!=null&&data.getData()!=null?new Uri[]{data.getData()}:null);
   fileCallback=null;
  }
 }
 @Override public void onBackPressed(){
  webView.evaluateJavascript("(function(){return typeof window.tlsNativeBack==='function'&&window.tlsNativeBack()})()", result->{
   if(!"true".equals(result))runOnUiThread(()->MainActivity.super.onBackPressed());
  });
 }
 @Override protected void onDestroy(){aiWorker.shutdownNow();if(localTts!=null){localTts.stop();localTts.shutdown();localTts=null;}if(webView!=null){webView.destroy();webView=null;}super.onDestroy();}
 // No microphone permission or cloud voice service: speak character lines with Android TTS.
 private void speakDevice(String text,float rate,float pitch){
  if(text==null||text.trim().isEmpty())return;
  final String line=text.substring(0,Math.min(1800,text.length()));
  float speed=Math.max(0.75f,Math.min(1.30f,rate)),tone=Math.max(0.7f,Math.min(1.3f,pitch));
  if(localTts==null){
   pendingSpeech=line;pendingRate=speed;pendingPitch=tone;
   localTts=new TextToSpeech(this,status->{
    if(status!=TextToSpeech.SUCCESS){Log.w("LastSignal","Android voice engine unavailable");return;}
    localTtsReady=true;
    try{
     Set<Voice> available=localTts.getVoices();
     if(available!=null){
      for(Voice voice:available){
       if(voice.getLocale()!=null&&"en".equalsIgnoreCase(voice.getLocale().getLanguage())&&!voice.isNetworkConnectionRequired()){
        localTts.setVoice(voice);break;
       }
      }
     }
    }catch(Exception e){Log.w("LastSignal","System voice selection not available",e);}
    if(pendingSpeech!=null){String pending=pendingSpeech;pendingSpeech=null;speakDevice(pending,pendingRate,pendingPitch);}
   });
   return;
  }
  if(!localTtsReady){pendingSpeech=line;pendingRate=speed;pendingPitch=tone;return;}
  localTts.setSpeechRate(speed);localTts.setPitch(tone);
  localTts.speak(line,TextToSpeech.QUEUE_FLUSH,null,"tls-dialogue");
 }
 private class VoiceBridge {
  @JavascriptInterface public void speak(String text,float speed,float pitch){runOnUiThread(()->speakDevice(text,speed,pitch));}
  @JavascriptInterface public void stop(){runOnUiThread(()->{pendingSpeech=null;if(localTts!=null)localTts.stop();});}
 }
 private class OfflineBridge {
  @JavascriptInterface public String connectionInfo(){
   JSONObject data=new JSONObject();
   try{
    ConnectivityManager cm=(ConnectivityManager)getSystemService(CONNECTIVITY_SERVICE);
    NetworkInfo net=cm!=null?cm.getActiveNetworkInfo():null;
    data.put("connected",net!=null&&net.isConnected());
    data.put("metered",cm==null||cm.isActiveNetworkMetered());
   }catch(Exception e){try{data.put("connected",false);data.put("metered",true);}catch(Exception ignored){}}
   return data.toString();
  }

  @JavascriptInterface public String status(){
   try{return new JSONObject().put("supported",NATIVE_AVAILABLE).put("ready",modelReady()).put("downloading",isDownloading).put("message",modelProgress).toString();}
   catch(Exception e){return "{\"supported\":false}";}
  }
  // A user may download the verified model in Chrome or a download manager and import
  // it through Android's Storage Access Framework. This avoids slow in-app transfers.
  @JavascriptInterface public void importModel(){
   runOnUiThread(()->{
    try{
     Intent intent=new Intent(Intent.ACTION_OPEN_DOCUMENT);
     intent.addCategory(Intent.CATEGORY_OPENABLE);
     intent.setType("*/*");
     startActivityForResult(intent,MODEL_PICKER);
    }catch(Exception error){aiStatus("Cannot open Android file picker: "+error.getMessage());}
   });
  }
  private String verifySHA(File file) throws Exception {
   MessageDigest digest=MessageDigest.getInstance("SHA-256");
   try(InputStream stream=new java.io.FileInputStream(file)){
    byte[] buffer=new byte[256*1024];int n;
    while((n=stream.read(buffer))!=-1){digest.update(buffer,0,n);}
   }
   StringBuilder sha=new StringBuilder();
   for(byte b:digest.digest())sha.append(String.format(Locale.US,"%02x",b&255));
   return sha.toString();
  }
  private void installVerifiedModel(File candidate) throws Exception {
   if(candidate.length()<390_000_000L||candidate.length()>450_000_000L)
    throw new Exception("Model file size is incorrect ("+(candidate.length()/1_000_000)+" MB)");
   aiStatus("Checking AI model integrity. This may take a few seconds…");
   if(!MODEL_SHA256.equalsIgnoreCase(verifySHA(candidate)))
    throw new Exception("Model file failed SHA-256 verification. Use the original Qwen2.5 0.5B Q4_K_M GGUF.");
   File destination=modelFile();
   if(destination.exists()&&!destination.delete())throw new Exception("Cannot replace old model");
   if(!candidate.renameTo(destination)){
    // Files from Android's picker are copied to our own app cache first.
    throw new Exception("Cannot save verified model");
   }
   aiStatus("Offline AI ready · downloaded once, no API credits needed");
  }
  private void importFromDevice(Uri selected){
   File temp=new File(getFilesDir(),MODEL_NAME+".importing");
   try{
    if(!NATIVE_AVAILABLE)throw new Exception("This APK does not include the offline AI engine");
    aiStatus("Importing model selected in Files…");
    long copied=0;int lastPct=-1;
    try(InputStream stream=getContentResolver().openInputStream(selected);FileOutputStream out=new FileOutputStream(temp,false)){
     if(stream==null)throw new Exception("Cannot open selected file");
     byte[] buf=new byte[256*1024];int n;
     while((n=stream.read(buf))!=-1){
      if(Thread.currentThread().isInterrupted())throw new Exception("Import interrupted");
      copied+=n;
      if(copied>450_000_000L)throw new Exception("Selected file is too large");
      out.write(buf,0,n);
      int bucket=(int)(copied/10_000_000L);
      if(bucket!=lastPct){lastPct=bucket;aiStatus("Importing model: "+(copied/1_000_000)+" MB copied");}
     }
     out.getFD().sync();
    }
    installVerifiedModel(temp);
    partialModel().delete();
   }catch(Exception error){temp.delete();aiStatus("Model import failed: "+error.getMessage());Log.w("LastSignal","Model import failed",error);}
   finally{isDownloading=false;}
  }
  @JavascriptInterface public void downloadModel(){
   if(!NATIVE_AVAILABLE){aiStatus("Offline AI isn't supported by this build.");return;}
   if(modelReady()){aiStatus("Offline AI ready. No API credits needed.");return;}
   if(isDownloading)return;
   isDownloading=true;
   aiWorker.execute(()->downloadWithResume());
  }
  private void downloadWithResume(){
   File partial=partialModel();
   HttpURLConnection connection=null;
   try{
    if(partial.length()>450_000_000L)partial.delete();
    // An interrupted transfer may already have all bytes; verify before requesting a 416 range.
    if(partial.length()>=390_000_000L){
     try{installVerifiedModel(partial);return;}
     catch(Exception badFile){partial.delete();aiStatus("Incomplete or incorrect cached model. Starting a clean download…");}
    }
    long saved=partial.length();
    aiStatus(saved>0?"Resuming AI model at "+(saved/1_000_000)+" MB…":"Starting AI model download (398 MB)…");
    // A bad connection should not discard already received data. Retry up to 4 times.
    for(int attempt=0;attempt<4;attempt++){
     long offset=partial.length();
     if(offset>450_000_000L){partial.delete();throw new Exception("Downloaded file exceeds expected size");}
     try{
      connection=(HttpURLConnection)new URL(MODEL_URL).openConnection();
      connection.setConnectTimeout(25000);
      connection.setReadTimeout(90000);
      connection.setInstanceFollowRedirects(true);
      connection.setRequestProperty("User-Agent","TheLastSignal-Android/2.5");
      connection.setRequestProperty("Accept-Encoding","identity");
      if(offset>0)connection.setRequestProperty("Range","bytes="+offset+"-");
      int response=connection.getResponseCode();
      if(response!=200&&response!=206)throw new Exception("Download HTTP "+response);
      if(response==206){
       String contentRange=connection.getHeaderField("Content-Range");
       if(contentRange==null||!contentRange.startsWith("bytes "+offset+"-"))
        throw new Exception("Server returned an unexpected download range");
      }else if(offset>0){
       // The server ignored Range; restart rather than corrupting the model.
       partial.delete();offset=0;
       aiStatus("Server does not support resume; restarting this transfer…");
      }
      long expected=connection.getContentLengthLong();
      long total=expected>0?offset+expected:MODEL_BYTES;
      long current=offset;
      long lastUpdate=0;
      int lastPercent=-1;
      try(InputStream in=connection.getInputStream();FileOutputStream out=new FileOutputStream(partial,offset>0)){
       byte[] buf=new byte[256*1024];int n;
       while((n=in.read(buf))!=-1){
        if(Thread.currentThread().isInterrupted())throw new Exception("Download interrupted");
        current+=n;
        if(current>450_000_000L)throw new Exception("Model download is larger than expected");
        out.write(buf,0,n);
        int percent=(int)Math.min(100,(current*100)/Math.max(1,total));
        long now=android.os.SystemClock.elapsedRealtime();
        if(now-lastUpdate>=750&&percent!=lastPercent){
             aiStatus("AI download: "+percent+"% · "+(current/1_000_000)+" / "+(total/1_000_000)+" MB · resumes if interrupted");
         lastPercent=percent;lastUpdate=now;
        }
       }
       out.getFD().sync();
      }
      if(expected>0&&current!=total)throw new Exception("Download interrupted (received "+current+" of "+total+" bytes)");
      // Verify even resumed chunks against the pinned hash before enabling AI.
      installVerifiedModel(partial);
      return;
     }catch(Exception ex){
      if(attempt==3)throw ex;
      aiStatus("Connection interrupted at "+(partial.length()/1_000_000)+" MB. Retrying without losing progress…");
      try{Thread.sleep(1200L*(attempt+1));}catch(InterruptedException interrupted){Thread.currentThread().interrupt();throw interrupted;}
     }finally{if(connection!=null){connection.disconnect();connection=null;}}
    }
   }catch(Exception error){
    // Keep a partial file, but never treat it as a valid model until verified.
    aiStatus("Download paused at "+(partial.length()/1_000_000)+" MB. Tap Download again to resume. "+error.getMessage());
    Log.w("LastSignal","Resumable download paused",error);
   }finally{isDownloading=false;}
  }
  @JavascriptInterface public void generate(int requestId,String prompt,int maxTokens){
   if(requestId<1||requestId>2_000_000_000)return;
   if(!NATIVE_AVAILABLE||!modelReady()){
    sendAIResult(requestId,"", "Download the free AI model in Settings first.");return;
   }
   if(prompt==null||prompt.length()>12000){sendAIResult(requestId,"","Prompt is too long.");return;}
   aiWorker.execute(()->{
    try{
     aiStatus("Offline AI is thinking… (responses may take a while)");
     String result=nativeGenerate(modelFile().getAbsolutePath(),prompt,Math.min(300,Math.max(24,maxTokens)));
     if(result==null||result.trim().startsWith("ERROR:"))throw new Exception(result==null?"No answer":result);
     sendAIResult(requestId,result, null);
     aiStatus("Offline AI ready · generated on this phone");
    }catch(Exception e){sendAIResult(requestId,"",e.getMessage());aiStatus("Offline AI error: "+e.getMessage());}
   });
  }
  private void sendAIResult(int id,String response,String error){
   String err=error==null?"null":JSONObject.quote(error);
   sendToGame("window.TLSOfflineAI&&window.TLSOfflineAI._finish("+id+","+JSONObject.quote(response)+","+err+")");
  }
 }

 private class ExportBridge{
  @JavascriptInterface public void exportBackup(String requestedName,String contents){
   // Called only for a user-requested backup from the trusted packaged game UI.
   if(contents==null||contents.length()>8_000_000)return;
   String name=requestedName==null?"the-last-signal-backup.json":requestedName.replaceAll("[^a-zA-Z0-9._-]","_");
   if(!name.endsWith(".json"))name+=".json";
   final String filename=name;
   new Thread(()->{
    try{
     ContentValues values=new ContentValues();
     values.put(MediaStore.Downloads.DISPLAY_NAME,filename);
     values.put(MediaStore.Downloads.MIME_TYPE,"application/json");
     Uri uri=getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI,values);
     if(uri==null)throw new Exception("Could not create downloaded file");
     try(OutputStream os=getContentResolver().openOutputStream(uri)){
      if(os==null)throw new Exception("Could not open download");
      os.write(contents.getBytes(StandardCharsets.UTF_8));
     }
     runOnUiThread(()->Toast.makeText(MainActivity.this,"Backup saved to Downloads",Toast.LENGTH_LONG).show());
    }catch(Exception e){
     Log.e("LastSignal","Backup export error",e);
     runOnUiThread(()->Toast.makeText(MainActivity.this,"Backup export failed",Toast.LENGTH_LONG).show());
    }
   }).start();
  }
 }
}
