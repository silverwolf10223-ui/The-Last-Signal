package com.lastsignal.story;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.database.Cursor;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

/** Native APK updates; only Android installs APKs, and it enforces signing compatibility. */
final class UpdateBridge {
 private final Activity activity;
 private final WebView webView;
 private final Handler main=new Handler(Looper.getMainLooper());
 private final ExecutorService worker=Executors.newSingleThreadExecutor();
 private final DownloadManager downloads;
 private JSONObject available;
 private Uri verifiedUri;
 private long downloadId=-1;
 private boolean checking=false;

 UpdateBridge(Activity activity,WebView webView){
  this.activity=activity;
  this.webView=webView;
  downloads=(DownloadManager)activity.getSystemService(Context.DOWNLOAD_SERVICE);
 }
 private int installedCode(){
  try{
   PackageInfo info=activity.getPackageManager().getPackageInfo(activity.getPackageName(),0);
   long code=Build.VERSION.SDK_INT>=28?info.getLongVersionCode():info.versionCode;
   return (int)Math.min(Integer.MAX_VALUE,code);
  }catch(Exception e){return 0;}
 }
 @JavascriptInterface public String version(){
  try{
   PackageInfo info=activity.getPackageManager().getPackageInfo(activity.getPackageName(),0);
   return new JSONObject().put("versionCode",installedCode())
    .put("versionName",info.versionName).put("packageName",activity.getPackageName()).toString();
  }catch(Exception e){return "{}";}
 }
 private void event(String state,String message){event(state,message,null);}
 private void event(String state,String message,JSONObject details){
  try{
   JSONObject payload=new JSONObject().put("state",state).put("message",message);
   if(details!=null)payload.put("update",details);
   final String argument=JSONObject.quote(payload.toString());
   main.post(()->webView.evaluateJavascript(
    "window.TLSUpdateCenter&&window.TLSUpdateCenter.receive("+argument+")",null));
  }catch(Exception ignored){}
 }
 private URL secureUrl(String value) throws Exception {
  URL parsed=new URL(value);
  String host=parsed.getHost().toLowerCase(Locale.US);
  if(!"https".equalsIgnoreCase(parsed.getProtocol())||host.isEmpty()||
     parsed.getUserInfo()!=null||host.equals("localhost")||host.endsWith(".local"))
   throw new Exception("Use an HTTPS update address from your own trusted release service.");
  return parsed;
 }
 @JavascriptInterface public void check(String feedUrl){
  if(checking){event("checking","Already checking for updates…");return;}
  checking=true;
  worker.execute(()->{
   HttpURLConnection connection=null;
   try{
    event("checking","Checking for a newer Android version…");
    URL url=secureUrl(feedUrl);
    connection=(HttpURLConnection)url.openConnection();
    connection.setInstanceFollowRedirects(false);
    connection.setConnectTimeout(12000);
    connection.setReadTimeout(12000);
    connection.setRequestProperty("Accept","application/json");
    if(connection.getResponseCode()!=200)throw new Exception("Update service returned HTTP "+connection.getResponseCode());
    ByteArrayOutputStream bytes=new ByteArrayOutputStream();
    try(InputStream input=connection.getInputStream()){
     byte[] chunk=new byte[2048];int n;
     while((n=input.read(chunk))!=-1){
      if(bytes.size()+n>16384)throw new Exception("Update response is too large");
      bytes.write(chunk,0,n);
     }
    }
    JSONObject result=new JSONObject(bytes.toString("UTF-8"));
    if(!activity.getPackageName().equals(result.optString("packageName")))
     throw new Exception("Update is for a different Android application");
    int nextCode=result.getInt("versionCode");
    if(nextCode<=installedCode()){
     available=null;verifiedUri=null;
     event("current","You're running the latest published version.");return;
    }
    if(nextCode<=0||!result.has("versionName"))throw new Exception("Invalid version metadata");
    secureUrl(result.getString("apkUrl"));
    if(!result.getString("sha256").matches("(?i)[0-9a-f]{64}"))
     throw new Exception("Missing or invalid APK SHA-256 verification value");
    available=result;verifiedUri=null;
    event("available","Update v"+result.optString("versionName")+" is available.",result);
   }catch(Exception e){event("error","Could not check updates: "+e.getMessage());}
   finally{checking=false;if(connection!=null)connection.disconnect();}
  });
 }
 @JavascriptInterface public void download(){
  JSONObject selected=available;
  if(selected==null){event("error","Check for an update first.");return;}
  if(downloadId>=0){event("downloading","The update is already downloading.");return;}
  main.post(()->{
   try{
    URL url=secureUrl(selected.getString("apkUrl"));
    DownloadManager.Request request=new DownloadManager.Request(Uri.parse(url.toString()));
    request.setTitle("The Last Signal v"+selected.optString("versionName"));
    request.setDescription("Android app update");
    request.setMimeType("application/vnd.android.package-archive");
    request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
    request.setAllowedOverMetered(true);
    String destination="last-signal-"+selected.getInt("versionCode")+".apk";
    request.setDestinationInExternalFilesDir(activity,Environment.DIRECTORY_DOWNLOADS,destination);
    downloadId=downloads.enqueue(request);
    event("downloading","Downloading update…");
    main.postDelayed(this::pollDownload,1100);
   }catch(Exception e){downloadId=-1;event("error","Could not start download: "+e.getMessage());}
  });
 }
 private void pollDownload(){
  long id=downloadId;
  if(id<0)return;
  DownloadManager.Query query=new DownloadManager.Query().setFilterById(id);
  try(Cursor cursor=downloads.query(query)){
   if(cursor==null||!cursor.moveToFirst()){
    downloadId=-1;event("error","Android could not find the update download.");return;
   }
   int state=cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
   if(state==DownloadManager.STATUS_SUCCESSFUL){
    downloadId=-1;
    Uri uri=downloads.getUriForDownloadedFile(id);
    if(uri==null){event("error","Android did not provide the downloaded APK.");return;}
    event("verifying","Download complete. Verifying file integrity…");
    worker.execute(()->verify(uri));return;
   }
   if(state==DownloadManager.STATUS_FAILED){
    downloadId=-1;
    event("error","APK download failed. Check connection, storage, and release link.");return;
   }
   long done=cursor.getLong(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR));
   long total=cursor.getLong(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES));
   if(total>0){
    int percent=(int)Math.min(100,done*100/total);
    event("downloading","Downloading update… "+percent+"%");
   }
   main.postDelayed(this::pollDownload,1400);
  }catch(Exception e){downloadId=-1;event("error","Download status error: "+e.getMessage());}
 }
 private void verify(Uri uri){
  try{
   MessageDigest digest=MessageDigest.getInstance("SHA-256");
   try(InputStream input=activity.getContentResolver().openInputStream(uri)){
    if(input==null)throw new Exception("Cannot read downloaded update");
    byte[] chunk=new byte[65536];int n;
    while((n=input.read(chunk))!=-1)digest.update(chunk,0,n);
   }
   StringBuilder result=new StringBuilder();
   for(byte b:digest.digest())result.append(String.format(Locale.US,"%02x",b&255));
   if(available==null||!result.toString().equalsIgnoreCase(available.getString("sha256")))
    throw new Exception("APK checksum did not match. Installation blocked.");
   verifiedUri=uri;
   event("ready","Update verified. Tap Install to approve it in Android.",available);
  }catch(Exception e){verifiedUri=null;event("error","Update verification failed: "+e.getMessage());}
 }
 @JavascriptInterface public void install(){
  main.post(()->{
   if(verifiedUri==null){event("error","Download and verify the update first.");return;}
   try{
    if(Build.VERSION.SDK_INT>=26&&!activity.getPackageManager().canRequestPackageInstalls()){
     event("permission","Allow The Last Signal to install updates, then return and tap Install again.");
     Intent settings=new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
      Uri.parse("package:"+activity.getPackageName()));
     activity.startActivity(settings);return;
    }
    Intent install=new Intent(Intent.ACTION_VIEW);
    install.setDataAndType(verifiedUri,"application/vnd.android.package-archive");
    install.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_ACTIVITY_NEW_TASK);
    activity.startActivity(install);
    event("installer","Android's installer opened. Approve the update to finish.");
   }catch(ActivityNotFoundException e){event("error","No Android package installer is available.");}
   catch(Exception e){event("error","Could not open installer: "+e.getMessage());}
  });
 }
}
