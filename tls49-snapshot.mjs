// The Last Signal v4.9 -- complete latest-state content manifest for Android and web.
// Read-only. The browser publisher remains the ONLY authenticated write route.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const hashFile = file => sha(fs.readFileSync(file));
const ALLOWED_ROOT = /^(?:index\.html|[A-Za-z0-9_-]+\.(?:js|css|webmanifest))$/;
const SUBDIR = /^(?:artwork|covers|scene-art|art|icons|content|story-packs)\//;
const ASSET = /\.(?:png|jpe?g|webp|svg|json|zip|js|css|webmanifest|html)$/i;
const LIMIT_FILES=5000, LIMIT_BYTES=1_200_000_000, LIMIT_ITEM=300_000_000;
export function validSnapshotPath(name) {
  if (typeof name!=='string' || name.length>200 || name.startsWith('/') || name.includes('..') || name.includes('\\') || name.includes('%') || /[\x00-\x1f]/.test(name))return false;
  if(ALLOWED_ROOT.test(name))return true;
  if(!SUBDIR.test(name)||!ASSET.test(name)||!name.split('/').every(x=>/^[A-Za-z0-9_.-]+$/.test(x)))return false;
  return true;
}
export function snapshotVersion(assets){
  const text=Object.keys(assets).sort().map(name=>`${name}\u0000${assets[name].sha256}\u0000${assets[name].size}\n`).join('');
  return sha(Buffer.from(text,'utf8'));
}
export function makeSnapshot(root,overlayRoot=null) {
  // Build a latest-state manifest using the SAME precedence as Express static:
  // fully published 300 MB overlay files override the repository's base files.
  const assets={};let count=0,total=0;
  const walk=(directory,sub='')=>{
    const base=path.join(directory,sub);
    for(const item of fs.readdirSync(base,{withFileTypes:true})){
      if(item.name.startsWith('.'))continue;
      const rel=(sub?sub+'/':'')+item.name;
      if(item.isDirectory()){
        if(!sub && !/^(artwork|covers|scene-art|art|icons|content|story-packs)$/.test(rel))continue;
        if(!sub || SUBDIR.test(rel+'/'))walk(directory,rel);
      } else if(item.isFile()&&validSnapshotPath(rel)){
        const f=path.join(directory,rel);const stat=fs.statSync(f);
        if(stat.size>LIMIT_ITEM)throw Error('Snapshot asset too large: '+rel);
        assets[rel]={sha256:hashFile(f),size:stat.size};
      }
    }
  };
  walk(root);
  if(overlayRoot && fs.existsSync(overlayRoot))walk(overlayRoot);
  count=Object.keys(assets).length;
  total=Object.values(assets).reduce((sum,item)=>sum+item.size,0);
  if(count>LIMIT_FILES||total>LIMIT_BYTES)throw Error('Content manifest exceeds safety limit');
  if(!assets['index.html'])throw Error('Missing index.html');
  const sorted=Object.fromEntries(Object.entries(assets).sort(([a],[b])=>a.localeCompare(b,'en')));
  return {format:2,version:snapshotVersion(sorted),assets:sorted,totalBytes:total,fileCount:count};
}
export function installSnapshotEndpoint(app,root,overlayRoot=null){
  app.get('/api/latest-content-manifest',(_req,res)=>{
    try{
      const snapshot=makeSnapshot(root,overlayRoot);
      res.set('Cache-Control','no-store, max-age=0');
      res.set('X-Content-Type-Options','nosniff');
      res.json(snapshot);
    }catch(error){res.status(503).json({error:'The latest content snapshot is unavailable: '+error.message.slice(0,130)});}
  });
}
