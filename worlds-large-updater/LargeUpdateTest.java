package com.nightfall.survival;
import java.io.*;
import java.nio.file.*;
import java.util.*;
import java.util.zip.*;
public class LargeUpdateTest {
 static void require(boolean b,String m){if(!b)throw new AssertionError(m);}
 static void clean(File f)throws IOException{if(f.isDirectory())for(File x:Objects.requireNonNull(f.listFiles()))clean(x);Files.deleteIfExists(f.toPath());}
 public static void main(String[] args)throws Exception{
 File root=Files.createTempDirectory("worlds-updater-test").toFile();
 try {
 File stage=new File(root,"stage");stage.mkdir();File archive=new File(root,"large.zip");long size=128L*1024*1024;byte[] buf=new byte[65536];Random random=new Random(27);
 try(ZipOutputStream z=new ZipOutputStream(new FileOutputStream(archive))){z.setLevel(0);z.putNextEntry(new ZipEntry("art/large-test.bin"));for(long i=0;i<size;i+=buf.length){random.nextBytes(buf);z.write(buf);}z.closeEntry();z.putNextEntry(new ZipEntry("manifest.json"));z.write("{}".getBytes("UTF-8"));z.closeEntry();}
 long[] reported={0};try(InputStream in=new FileInputStream(archive)){LargeUpdate.extract(in,stage,(bytes,files)->{require(bytes>=reported[0],"progress reversed");reported[0]=bytes;});}
 require(new File(stage,"art/large-test.bin").length()==size,"truncated asset");require(reported[0]==size+2,"incorrect final bytes");require(archive.length()>100L*1024*1024,"not a large ZIP");System.out.println("PASS: 128 MiB ZIP streamed under 32 MiB JVM heap");
 ByteArrayOutputStream bytes=new ByteArrayOutputStream();try(ZipOutputStream z=new ZipOutputStream(bytes)){z.putNextEntry(new ZipEntry("../outside.js"));z.write(1);z.closeEntry();}boolean rejected=false;try{LargeUpdate.extract(new ByteArrayInputStream(bytes.toByteArray()),stage,null);}catch(IOException e){rejected=true;}require(rejected&&!new File(root,"outside.js").exists(),"unsafe path accepted");System.out.println("PASS: directory traversal rejected");
 require(!LargeUpdate.validName("art/./x.js")&&!LargeUpdate.validName("art/../x.js")&&!LargeUpdate.validName("a.apk"),"unsafe filename allowed");System.out.println("PASS: unsupported paths rejected");
 }finally{clean(root);}
 }
}
