/* The Last Signal: authenticated browser web-update publisher (not an APK installer).
   Multi-file ZIP commits are atomic on GitHub's main branch. Never upload Android
   source, server routes, secrets, or arbitrary filesystem paths via this endpoint. */
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {inflateRawSync} from 'node:zlib';
const hash=b=>createHash('sha256').update(b).digest('hex');
const MAX_ZIP=20_000_000,MAX_UNZIPPED=32_000_000,MAX_FILES=100;
const safePath=name=>{
 if(typeof name!=='string'||name.length>180||name.includes('\\')||name.includes('..')||name.includes('%')||name.startsWith('/')||/[\u0000-\u001f]/.test(name))return false;
 if(/^(?:index\.html|[A-Za-z0-9_-]+\.(?:js|css))$/.test(name))return true;
 if(/^(?:covers|scene-art|art)\/live\/[A-Za-z0-9_-]+\.(?:png|jpe?g|webp)$/.test(name))return true;
 return false;
};
export function unzipSmall(buffer){
 if(buffer.length>MAX_ZIP)throw Error('ZIP exceeds 20 MB.');
 let end=-1;for(let i=buffer.length-22;i>=Math.max(0,buffer.length-65557);i--){if(buffer.readUInt32LE(i)===0x06054b50){end=i;break;}}
 if(end<0)throw Error('Invalid ZIP: missing directory.');
 const count=buffer.readUInt16LE(end+10),length=buffer.readUInt32LE(end+12),offset=buffer.readUInt32LE(end+16);
 if(!count||count>MAX_FILES||offset+length>end)throw Error('Invalid ZIP file count/directory.');
 const files=new Map();let ptr=offset,total=0;
 for(let i=0;i<count;i++){
  if(ptr+46>buffer.length||buffer.readUInt32LE(ptr)!==0x02014b50)throw Error('Damaged ZIP directory.');
  const flags=buffer.readUInt16LE(ptr+8),method=buffer.readUInt16LE(ptr+10),comp=buffer.readUInt32LE(ptr+20),uncomp=buffer.readUInt32LE(ptr+24);
  const n=buffer.readUInt16LE(ptr+28),extra=buffer.readUInt16LE(ptr+30),comment=buffer.readUInt16LE(ptr+32);
  const pos=buffer.readUInt32LE(ptr+42),attrs=buffer.readUInt32LE(ptr+38);
  if(ptr+46+n+extra+comment>buffer.length)throw Error('Truncated ZIP metadata.');
  const name=buffer.toString('utf8',ptr+46,ptr+46+n);ptr+=46+n+extra+comment;
  if(name.endsWith('/'))continue;
  if(!safePath(name))throw Error('Disallowed path in ZIP: '+name.slice(0,90));
  if(flags&1||![0,8].includes(method)||comp>MAX_ZIP||uncomp>4_000_000||total+uncomp>MAX_UNZIPPED)throw Error('Encrypted, unsupported or oversized ZIP entry.');
  if(((attrs>>>16)&0xf000)===0xa000)throw Error('ZIP symlinks not permitted.');
  if(files.has(name))throw Error('Duplicate ZIP file: '+name);
  if(pos+30>buffer.length||buffer.readUInt32LE(pos)!==0x04034b50)throw Error('Invalid ZIP local header.');
  const start=pos+30+buffer.readUInt16LE(pos+26)+buffer.readUInt16LE(pos+28);
  if(start+comp>buffer.length)throw Error('ZIP entry is truncated.');
  const compressed=buffer.subarray(start,start+comp);
  const raw=method===0?compressed:inflateRawSync(compressed,{maxOutputLength:uncomp+1});
  if(raw.length!==uncomp)throw Error('ZIP entry length mismatch.');
  // HTML/script must be UTF-8. Art files are verified by their magic bytes.
  if(/\.(?:js|css|html)$/.test(name)){
   if(raw.includes(0)||!new TextDecoder('utf-8',{fatal:true}).decode(raw))throw Error('Invalid source text in '+name);
  }else if(/\.(?:png|webp|jpg|jpeg|svg)$/.test(name)){
   if(name.endsWith('.png')&&!raw.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')))throw Error('Invalid PNG');
   if(/\.jpe?g$/.test(name)&&(raw[0]!==255||raw[1]!==216))throw Error('Invalid JPEG');
   if(name.endsWith('.webp')&&(raw.toString('ascii',0,4)!=='RIFF'||raw.toString('ascii',8,12)!=='WEBP'))throw Error('Invalid WebP');
   if(name.endsWith('.svg')&&!raw.toString('utf8',0,500).includes('<svg'))throw Error('Invalid SVG');
  }
  total+=uncomp;files.set(name,raw);
 }
 if(!files.size)throw Error('The ZIP contains no allowed files.');
 return files;
}
async function githubCommit(repo,token,files,note){
 if(!/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repo))throw Error('Invalid repository setting.');
 const base=`https://api.github.com/repos/${repo}`;
 const headers={'Authorization':'Bearer '+token,'Accept':'application/vnd.github+json','Content-Type':'application/json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'LastSignalWebPublisher/3.1'};
 async function api(url,method='GET',body){const r=await fetch(base+url,{method,headers,body:body?JSON.stringify(body):undefined});if(!r.ok)throw Error('GitHub API '+r.status+': '+(await r.text()).slice(0,180));return r.json();}
 const branch=await api('/git/ref/heads/main');const parent=branch.object.sha;
 const old=await api('/git/commits/'+parent);
 const tree=[];
 for(const [name,bytes] of files){const blob=await api('/git/blobs','POST',{content:bytes.toString('base64'),encoding:'base64'});tree.push({path:name,mode:'100644',type:'blob',sha:blob.sha});}
 const made=await api('/git/trees','POST',{base_tree:old.tree.sha,tree});
 const commit=await api('/git/commits','POST',{message:'Publish TLS web update: '+note.slice(0,160),tree:made.sha,parents:[parent]});
 await api('/git/refs/heads/main','PATCH',{sha:commit.sha,force:false});
 return commit.sha;
}
export function installWebPublisher(app,root,auth,repo){
 app.get('/api/web-manifest',(_req,res)=>{
  try{
   const names=['index.html',...fs.readdirSync(root).filter(x=>/^[A-Za-z0-9_-]+\.(?:js|css)$/.test(x))].sort();
   if(names.length>100)throw Error('Web update contains too many files');
   const assets={};let total=0;
   for(const name of names){
    const bytes=fs.readFileSync(path.join(root,name));total+=bytes.length;
    // The old 1.8 MB filter silently omitted bundled illustration/index JS.
    // Never publish a partial manifest as if it were a complete update.
    if(bytes.length>4_000_000||total>32_000_000)throw Error('Web update exceeds Android safe limits');
    assets[name]=hash(bytes);
   }
   const version=hash(Buffer.from(JSON.stringify(assets))).slice(0,16);
   res.setHeader('Cache-Control','no-store');res.json({version,assets,format:1,description:'Live website UI assets. Native app remains bundled.'});
  }catch(e){res.status(503).json({error:'Manifest unavailable: '+e.message.slice(0,100)});}
 });
 app.post('/api/admin/web-upload',auth,async(req,res)=>{
  try{
   const b64=req.body?.zipBase64;
   if(typeof b64!=='string'||!b64.length||b64.length>MAX_ZIP*1.37||!/^[A-Za-z0-9+/=]+$/.test(b64))throw Error('Select a valid ZIP under 20 MB.');
   const files=unzipSmall(Buffer.from(b64,'base64'));
   if(!process.env.TLS_GITHUB_TOKEN)throw Error('TLS_GITHUB_TOKEN must be configured in Render.');
   const sha=await githubCommit(repo,process.env.TLS_GITHUB_TOKEN,files,String(req.body?.notes||'Web UI patch'));
   res.json({ok:true,files:[...files.keys()],commit:sha,message:'Published to GitHub main. Render must finish deploying before Android receives the new web version.'});
  }catch(e){console.error('TLS web publisher:',e.message);res.status(400).json({error:e.message.slice(0,220)});}
 });
}
