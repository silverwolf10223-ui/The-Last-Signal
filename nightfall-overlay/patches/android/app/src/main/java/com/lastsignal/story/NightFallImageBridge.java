package com.lastsignal.story;

import android.app.ActivityManager;
import android.content.Context;
import android.graphics.Bitmap;
import android.util.Base64;
import android.util.Log;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.atomic.AtomicInteger;
import org.json.JSONObject;

/** Experimental, entirely on-device 512px SDXS image generator for NightFall. */
public final class NightFallImageBridge {
 private static final String MODEL="sdxs-512-tinySDdistilled_Q8_0.gguf";
 private static final long MIN_MODEL_BYTES=620_000_000L;
 private static final long MAX_MODEL_BYTES=740_000_000L;
 private static final boolean LIB_AVAILABLE;
 static {
  boolean loaded=false;
  try { System.loadLibrary("tls_images"); loaded=true; }
  catch (Throwable error) { Log.w("NightFallImages","Native image runtime unavailable",error); }
  LIB_AVAILABLE=loaded;
 }
 private static native byte[] nativeGenerate(String path,String prompt,long seed);
 private final MainActivity app;
 private final WebView web;
 private final ExecutorService worker;
 private final AtomicInteger mostRecent=new AtomicInteger();
 NightFallImageBridge(MainActivity activity,WebView view,ExecutorService queue){
  app=activity;web=view;worker=queue;
 }
 @JavascriptInterface public String status(){
  try {
   File f=new File(app.getFilesDir(),MODEL);
   return new JSONObject()
    .put("supported",LIB_AVAILABLE)
    .put("ready",f.isFile()&&f.length()>=MIN_MODEL_BYTES&&f.length()<=MAX_MODEL_BYTES)
    .put("bundled",hasBundledModel())
    .put("engine","SDXS 512 · CPU · experimental").toString();
  }catch(Exception error){return "{\"supported\":false,\"ready\":false}";}
 }
 private boolean hasBundledModel(){
  try(InputStream stream=app.getAssets().open("models/"+MODEL)){return stream.read()!=-1;}
  catch(Exception error){return false;}
 }
 private File prepareModel() throws Exception {
  File f=new File(app.getFilesDir(),MODEL);
  if(f.isFile()&&f.length()>=MIN_MODEL_BYTES&&f.length()<=MAX_MODEL_BYTES)return f;
  if(!hasBundledModel())throw new Exception("The offline image model is not bundled in this APK.");
  File tmp=new File(app.getFilesDir(),MODEL+".staging");
  try(InputStream input=app.getAssets().open("models/"+MODEL);
      FileOutputStream output=new FileOutputStream(tmp,false)){
   byte[] buffer=new byte[256*1024];int n;
   while((n=input.read(buffer))!=-1){output.write(buffer,0,n);}
  }catch(Exception error){tmp.delete();throw error;}
  if(tmp.length()<MIN_MODEL_BYTES||tmp.length()>MAX_MODEL_BYTES){tmp.delete();throw new Exception("Incorrect image model size.");}
  if(f.exists()&&!f.delete()){tmp.delete();throw new Exception("Cannot replace the local image model.");}
  if(!tmp.renameTo(f)){tmp.delete();throw new Exception("Cannot install offline image model.");}
  return f;
 }
 @JavascriptInterface public void generate(int requestId,String prompt){
  mostRecent.set(requestId);
  worker.execute(()->{
   if(requestId!=mostRecent.get()){finish(requestId,null,"Superseded by a newer scene");return;}
   try {
    if(!LIB_AVAILABLE)throw new Exception("Offline image engine is not installed.");
    ActivityManager mgr=(ActivityManager)app.getSystemService(Context.ACTIVITY_SERVICE);
    ActivityManager.MemoryInfo info=new ActivityManager.MemoryInfo();
    if(mgr!=null){mgr.getMemoryInfo(info);if(info.lowMemory||info.availMem<1_500_000_000L)throw new Exception("Not enough free RAM for image generation. Close other apps and retry.");}
    sendStatus("Preparing offline image model…");
    File model=prepareModel();
    if(requestId!=mostRecent.get()){finish(requestId,null,"Superseded by a newer scene");return;}
    sendStatus("Generating your scene on this phone…");
    String text=String.valueOf(prompt==null?"anime story scene":prompt).replaceAll("[\r\n]+"," ");
    text=text.substring(0,Math.min(850,text.length()));
    byte[] rgb=nativeGenerate(model.getAbsolutePath(),text,((long)text.hashCode()&0xffffffffL)+requestId);
    if(rgb==null||rgb.length!=512*512*3)throw new Exception("Image model returned no valid picture.");
    Bitmap bitmap=Bitmap.createBitmap(512,512,Bitmap.Config.ARGB_8888);
    int[] pixels=new int[512*512];
    for(int i=0,j=0;i<pixels.length;i++,j+=3)pixels[i]=0xff000000|((rgb[j]&255)<<16)|((rgb[j+1]&255)<<8)|(rgb[j+2]&255);
    bitmap.setPixels(pixels,0,512,0,0,512,512);
    ByteArrayOutputStream out=new ByteArrayOutputStream(128*1024);
    if(!bitmap.compress(Bitmap.CompressFormat.WEBP,88,out))throw new Exception("Could not encode image.");
    bitmap.recycle();
    String url="data:image/webp;base64,"+Base64.encodeToString(out.toByteArray(),Base64.NO_WRAP);
    finish(requestId,url,null);
   }catch(Throwable error){
    Log.e("NightFallImages","Image generation unavailable",error);
    finish(requestId,null,String.valueOf(error.getMessage()));
   }
  });
 }
 private void sendStatus(String message){
  app.runOnUiThread(()->web.evaluateJavascript("window.NightFallImageAI&&window.NightFallImageAI._status("+JSONObject.quote(message)+")",null));
 }
 private void finish(int id,String url,String error){
  String script="window.NightFallImageAI&&window.NightFallImageAI._finish("+id+","+
   (url==null?"null":JSONObject.quote(url))+","+(error==null?"null":JSONObject.quote(error))+")";
  app.runOnUiThread(()->web.evaluateJavascript(script,null));
 }
}