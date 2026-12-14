package com.nightfall.survival;
import java.io.*;
import java.util.*;
import java.util.zip.*;
public final class LargeUpdate {
    public static final long MAX_BYTES=2L*1024*1024*1024;
    public static final long MAX_ENTRY=1024L*1024*1024;
    public static final long RESERVE=128L*1024*1024;
    public static final int MAX_FILES=32768;
    public static final int MAX_MANIFEST=8*1024*1024;
    public interface Progress { void report(long bytes,int files); }
    public static boolean validName(String n) {
        if(n==null||n.length()>240||!n.matches("[A-Za-z0-9_-][A-Za-z0-9_./-]*")||n.contains("//"))return false;
        for(String p:n.split("/",-1))if(p.equals(".")||p.equals("..")||p.isEmpty())return false;
        return n.equals("manifest.json")||n.matches(".+\\.(html|js|css|json|webp|png|jpg|jpeg|ogg|wav|mp3|glb|gltf|bin|woff2|svg|ktx2|basis|m4a|opus)");
    }
    public static void extract(InputStream source,File stage,Progress progress)throws IOException {
        if(!stage.isDirectory())throw new IOException("Staging folder missing");
        Set<String> names=new HashSet<>();long total=0,last=0;byte[] buf=new byte[65536];String root=stage.getCanonicalPath()+File.separator;
        try(ZipInputStream zip=new ZipInputStream(new BufferedInputStream(source,65536))){
            ZipEntry e;while((e=zip.getNextEntry())!=null){
                String name=e.getName();if(!validName(name)||e.isDirectory()||!names.add(name)||names.size()>MAX_FILES)throw new IOException("Unsafe, duplicate or excessive ZIP entry: "+name);
                File f=new File(stage,name);if(!f.getCanonicalPath().startsWith(root)||f.exists())throw new IOException("Unsafe ZIP path: "+name);
                File parent=f.getParentFile();if(!parent.isDirectory()&&!parent.mkdirs())throw new IOException("Cannot create asset folder");
                long cap=name.equals("manifest.json")?MAX_MANIFEST:MAX_ENTRY, size=0;
                if(e.getSize()>cap||e.getSize()>MAX_BYTES-total)throw new IOException("Update exceeds expanded size limit");
                if(stage.getUsableSpace()<RESERVE)throw new IOException("Not enough free storage for update and rollback");
                try(FileOutputStream out=new FileOutputStream(f)){
                    int n;while((n=zip.read(buf))!=-1){
                        if(n==0)continue;size+=n;total+=n;
                        if(size>cap||total>MAX_BYTES)throw new IOException("Update exceeds expanded size limit (2 GiB total, 1 GiB per asset)");
                        if(total-last>=4L*1024*1024){if(stage.getUsableSpace()<RESERVE+buf.length)throw new IOException("Storage running low; previous version retained");last=total;if(progress!=null)progress.report(total,names.size());}
                        out.write(buf,0,n);
                    }out.getFD().sync();
                }zip.closeEntry();
            }
        }
        if(progress!=null)progress.report(total,names.size());
    }
}
