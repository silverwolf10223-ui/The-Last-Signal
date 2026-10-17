/* The Last Signal: large, authenticated, streamed browser release publisher.
 * Up to 300 MB compressed and 1,000 allowlisted files. NOT for APK/server code.
 * Requires one GitHub/Render deployment of this server-side bootstrap.
 */
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import {Readable,Transform} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {createInflateRaw} from 'node:zlib';
import express from 'express';

export const LIMITS={maxZipBytes:300_000_000,maxFiles:1000,chunkBytes:2_000_000,repoPartBytes:7_500_000,maxExpandedBytes:1_200_000_000,maxFileBytes:300_000_000};
const ALLOWED_ROOT=/^(?:index|admin-content)\.html$|^[A-Za-z0-9_-]+\.(?:js|css)$/;
const ALLOWED_ART=/^(?:covers|scene-art|art)\/(?:[A-Za-z0-9_-]+\/){0,3}[A-Za-z0-9_-]+\.(?:png|jpe?g|webp|svg)$/;
const ALLOWED_STORY=/^story-packs\/[A-Za-z0-9_-]+\.zip$/;
const ALLOWED_CONTENT=/^content\/[A-Za-z0-9_-]+\.json$/;
export function allowedUploadFile(n){return typeof n==='string'&&n.length<=200&&!n.includes('..')&&!n.includes('\\')&&!n.includes('%')&&!n.startsWith('/')&&!/[\x00-\x1f]/.test(n)&&(ALLOWED_ROOT.test(n)||ALLOWED_ART.test(n)||ALLOWED_STORY.test(n)||ALLOWED_CONTENT.test(n));}
const sha=b=>createHash('sha256').update(b).digest('hex');
function fail(msg){throw Error(msg)}
function at(fd,pos,n){let b=Buffer.alloc(n),off=0;while(off<n){const r=fs.readSync(fd,b,off,n-off,pos+off);if(!r)fail('Truncated ZIP');off+=r;}return b;}
// CRC32 for ZIP integrity verification without loading an entry into RAM.
const CRC_TABLE=(()=>{const t=new Uint32Array(256);for(let i=0;i<256;i++){let c=i;for(let k=0;k<8;k++)c=(c&1)?0xedb88320^(c>>>1):(c>>>1);t[i]=c>>>0;}return t;})();
function crc32Update(crc,b){for(const x of b)crc=CRC_TABLE[(crc^x)&255]^(crc>>>8);return crc>>>0;}
export function scanZip(file){
 const fd=fs.openSync(file,'r');
 try{
  const size=fs.fstatSync(fd).size;if(!size||size>LIMITS.maxZipBytes)fail('ZIP exceeds 300 MB');
  const tailStart=Math.max(0,size-65557),tail=at(fd,tailStart,size-tailStart);
  let e=-1;for(let i=tail.length-22;i>=0;i--)if(tail.readUInt32LE(i)===0x06054b50&&i+22+tail.readUInt16LE(i+20)===tail.length){e=i;break;}
  if(e<0)fail('Invalid ZIP: central directory missing');
  if(tail.readUInt16LE(e+4)||tail.readUInt16LE(e+6))fail('Multi-disk ZIP is unsupported');
  const declared=tail.readUInt16LE(e+10),cdSize=tail.readUInt32LE(e+12),cdStart=tail.readUInt32LE(e+16);
  if(declared===65535||cdSize===0xffffffff||cdStart===0xffffffff)fail('ZIP64 unsupported; create a normal ZIP with 1,000 files or fewer');
  if(declared<1||declared>4000||cdStart+cdSize>tailStart+e)fail('Invalid ZIP directory');
  let p=cdStart,count=0,expanded=0;const files=[],seen=new Set();
  for(let i=0;i<declared;i++){
   const h=at(fd,p,46);if(h.readUInt32LE(0)!==0x02014b50)fail('Damaged ZIP directory');
   const flags=h.readUInt16LE(8),method=h.readUInt16LE(10),crc=h.readUInt32LE(16),packed=h.readUInt32LE(20),unpacked=h.readUInt32LE(24),n=h.readUInt16LE(28),ex=h.readUInt16LE(30),comment=h.readUInt16LE(32),external=h.readUInt32LE(38),loc=h.readUInt32LE(42);
   if(n<1||n>200||flags&1||![0,8].includes(method)||packed===0xffffffff||unpacked===0xffffffff)fail('Encrypted/unsupported/ZIP64 file');
   const name=at(fd,p+46,n).toString('utf8');p+=46+n+ex+comment;
   if(name.endsWith('/'))continue;
   if(!allowedUploadFile(name))fail('Not an allowed game asset: '+name.slice(0,120));
   if((external>>>16&0xf000)===0xa000)fail('ZIP symlinks are not accepted');
   if(seen.has(name))fail('Duplicate ZIP filename: '+name);seen.add(name);
   count++;expanded+=unpacked;
   if(count>LIMITS.maxFiles)fail('ZIP contains more than 1,000 files');
   if(unpacked>LIMITS.maxFileBytes||expanded>LIMITS.maxExpandedBytes)fail('Decompressed content exceeds safety limits');
   if(ALLOWED_ROOT.test(name)&&unpacked>5_000_000)fail('Website script/page is larger than 5 MB: '+name);
   if(ALLOWED_CONTENT.test(name)&&unpacked>5_000_000)fail('JSON content file is larger than 5 MB: '+name);
   const local=at(fd,loc,30);if(local.readUInt32LE(0)!==0x04034b50)fail('Invalid local ZIP header');
   const localName=at(fd,loc+30,local.readUInt16LE(26)).toString('utf8');if(localName!==name||local.readUInt16LE(8)!==method)fail('ZIP entry header mismatch');
   const start=loc+30+local.readUInt16LE(26)+local.readUInt16LE(28);
   if(start+packed>cdStart)fail('ZIP entry overlaps directory');
   files.push({name,start,packed,unpacked,method,crc});
  }
  if(!files.length||p!==cdStart+cdSize)fail('ZIP directory contains no valid files');
  return {files,count,expanded,compressed:size};
 }finally{fs.closeSync(fd)}
}
function magicGuard(name,head){
 if(name.endsWith('.png')&&!head.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')))fail('Invalid PNG '+name);
 if(/\.jpe?g$/.test(name)&&(head[0]!==255||head[1]!==216))fail('Invalid JPEG '+name);
 if(name.endsWith('.webp')&&(head.toString('ascii',0,4)!=='RIFF'||head.toString('ascii',8,12)!=='WEBP'))fail('Invalid WebP '+name);
 if(name.endsWith('.zip')&&head.toString('ascii',0,4)!=='PK\x03\x04')fail('Invalid nested story ZIP '+name);
 if(name.endsWith('.svg')&&!head.toString('utf8').includes('<svg'))fail('Invalid SVG '+name);
}
export async function extractValidated(zip,out,onProgress){
 const report=scanZip(zip);await fsp.mkdir(out,{recursive:true});let done=0;
 for(const entry of report.files){
  const target=path.join(out,...entry.name.split('/'));await fsp.mkdir(path.dirname(target),{recursive:true});
  let seen=0,crc=0xffffffff,head=Buffer.alloc(0),nul=false;
  const validator=new Transform({transform(chunk,_enc,cb){seen+=chunk.length;if(seen>entry.unpacked||seen>LIMITS.maxFileBytes)return cb(Error('Entry size mismatch: '+entry.name));crc=crc32Update(crc,chunk);if(head.length<512)head=Buffer.concat([head,chunk.subarray(0,512-head.length)]);if(ALLOWED_ROOT.test(entry.name)&&chunk.includes(0))nul=true;cb(null,chunk);}});
  const input=entry.packed?fs.createReadStream(zip,{start:entry.start,end:entry.start+entry.packed-1}):Readable.from([]);
  try{await pipeline(input,...(entry.method===8?[createInflateRaw()]:[]),validator,fs.createWriteStream(target,{flags:'wx'}));}
  catch(e){await fsp.rm(target,{force:true});throw e;}
  if(seen!==entry.unpacked||((crc^0xffffffff)>>>0)!==entry.crc)fail('ZIP checksum/size mismatch: '+entry.name);
  magicGuard(entry.name,head);
  if((ALLOWED_ROOT.test(entry.name)||ALLOWED_CONTENT.test(entry.name))&&(nul||!new TextDecoder('utf-8',{fatal:true}).decode(await fsp.readFile(target))))fail('Invalid text content: '+entry.name);
  done++;onProgress?.(done,report.count);
 }
 return report;
}
async function makeGithub(repo,token){
 if(!/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repo))fail('Invalid GitHub repository setting');
 if(!token)fail('TLS_GITHUB_TOKEN is missing on Render');
 const base='https://api.github.com/repos/'+repo;
 const headers={Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'LastSignalLargePublisher/3.6'};
 const api=async(u,method='GET',payload)=>{
  for(let attempt=0;attempt<4;attempt++){
   const r=await fetch(base+u,{method,headers,body:payload===undefined?undefined:JSON.stringify(payload)});
   if(r.ok)return r.json();const err=(await r.text()).slice(0,200);
   if(![429,502,503,504].includes(r.status)||attempt===3)fail('GitHub '+r.status+': '+err);
   await new Promise(ok=>setTimeout(ok,1500*(2**attempt)));
  }
 };
 return {api};
}
export async function githubPublishLarge(repo,token,zip,stage,report,note,onProgress){
 const {api}=await makeGithub(repo,token);
 const branch=await api('/git/ref/heads/main'),parent=branch.object.sha,old=await api('/git/commits/'+parent);
 const fd=await fsp.open(zip,'r');let parts=[];
 try{let offset=0;while(offset<report.compressed){const length=Math.min(LIMITS.repoPartBytes,report.compressed-offset),buf=Buffer.allocUnsafe(length);const {bytesRead}=await fd.read(buf,0,length,offset);if(bytesRead!==length)fail('Upload archive changed during publishing');parts.push({name:'published-packs/part-'+String(parts.length).padStart(3,'0')+'.bin',buf});offset+=length;}}
 finally{await fd.close()}
 const tree=[];let completed=0;
 for(const item of parts){
  const b=await api('/git/blobs','POST',{content:item.buf.toString('base64'),encoding:'base64'});
  tree.push({path:item.name,mode:'100644',type:'blob',sha:b.sha});completed++;onProgress?.('Publishing package '+completed+'/'+parts.length,completed,parts.length);
  item.buf=null;
 }
 // Publish small root UI scripts as ordinary repo files so native web manifests can see them.
 for(const entry of report.files.filter(e=>ALLOWED_ROOT.test(e.name)||ALLOWED_CONTENT.test(e.name))){
  const data=await fsp.readFile(path.join(stage,entry.name));
  const blob=await api('/git/blobs','POST',{content:data.toString('base64'),encoding:'base64'});
  tree.push({path:entry.name,mode:'100644',type:'blob',sha:blob.sha});
 }
 let oldCount=0;
 try{const prev=await api('/contents/published-packs/current.json?ref=main');oldCount=JSON.parse(Buffer.from(prev.content.replace(/\s/g,''),'base64').toString()).partCount||0;}catch{}
 for(let i=parts.length;i<oldCount;i++)tree.push({path:'published-packs/part-'+String(i).padStart(3,'0')+'.bin',mode:'100644',type:'blob',sha:null});
 const m={format:1,compressedBytes:report.compressed,uncompressedBytes:report.expanded,fileCount:report.count,partCount:parts.length,partBytes:LIMITS.repoPartBytes,sha256:await fileSha(zip),publishedAt:new Date().toISOString()};
 const marker=await api('/git/blobs','POST',{content:Buffer.from(JSON.stringify(m,null,2)+'\n').toString('base64'),encoding:'base64'});
 tree.push({path:'published-packs/current.json',mode:'100644',type:'blob',sha:marker.sha});
 const updatedTree=await api('/git/trees','POST',{base_tree:old.tree.sha,tree});
 const commit=await api('/git/commits','POST',{message:'TLS large web update: '+String(note).slice(0,120),tree:updatedTree.sha,parents:[parent]});
 await api('/git/refs/heads/main','PATCH',{sha:commit.sha,force:false});
 return {sha:commit.sha,parts:parts.length,files:report.count};
}
async function fileSha(file){const h=createHash('sha256');for await(const c of fs.createReadStream(file))h.update(c);return h.digest('hex');}

export async function hydrateLargeWebAssets(root){
 const manifest=path.join(root,'published-packs/current.json');if(!fs.existsSync(manifest))return null;
 let dir;
 try{
  const m=JSON.parse(await fsp.readFile(manifest,'utf8'));
  if(m.format!==1||m.compressedBytes>LIMITS.maxZipBytes||m.compressedBytes<1||m.partCount<1||m.partCount>100||!/^[0-9a-f]{64}$/.test(m.sha256))fail('Invalid published pack manifest');
  dir=await fsp.mkdtemp(path.join(os.tmpdir(),'tls-live-assets-'));
  const archive=path.join(dir,'all-assets.zip'),f=await fsp.open(archive,'w');const digest=createHash('sha256');let size=0;
  try{for(let i=0;i<m.partCount;i++){
   const part=path.join(root,'published-packs/part-'+String(i).padStart(3,'0')+'.bin');
   for await(const bytes of fs.createReadStream(part)){size+=bytes.length;if(size>LIMITS.maxZipBytes)fail('Pack exceeds upload limit');digest.update(bytes);let written=0;while(written<bytes.length){const r=await f.write(bytes,written,bytes.length-written,null);if(r.bytesWritten<1)fail('Failed to reconstruct archive');written+=r.bytesWritten;}}
  }}finally{await f.close()}
  if(size!==m.compressedBytes||digest.digest('hex')!==m.sha256)fail('Published pack checksum mismatch');
  const output=path.join(dir,'public');const report=await extractValidated(archive,output);
  if(report.count!==m.fileCount)fail('Published pack file count mismatch');
  await fsp.rm(archive,{force:true});console.log('TLS expanded web assets:',report.count,'files');
  return output;
 }catch(e){console.error('TLS web art-pack hydration failed; using working built-in game:',e.message);if(dir)await fsp.rm(dir,{recursive:true,force:true});return null;}
}

export function installLargeWebPublisher(app,auth,repo){
 const sessions=new Map();let active=null;
 const maxAge=4*60*60_000;
 setInterval(()=>{for(const [id,s] of sessions)if(Date.now()-s.updated>maxAge&&s.state!=='publishing'){sessions.delete(id);fsp.rm(s.dir,{recursive:true,force:true}).catch(()=>{});if(active===id)active=null;}},15*60_000).unref?.();
 const err=(res,e)=>res.status(400).json({error:e.message.slice(0,300)});
 const get=(req)=>{const s=sessions.get(req.params.id);if(!s)fail('Upload session unavailable; start again');return s;};
 app.post('/api/admin/large-upload/start',auth,async(req,res)=>{try{
  const size=Number(req.body?.size);if(!Number.isSafeInteger(size)||size<22||size>LIMITS.maxZipBytes)fail('ZIP must be at most 300 MB');
  if(active&&sessions.has(active))fail('Another upload is in progress. Finish or cancel it first.');
  const dir=await fsp.mkdtemp(path.join(os.tmpdir(),'tls-large-upload-'));const file=path.join(dir,'update.zip');await fsp.writeFile(file,'');
  const id=randomUUID();sessions.set(id,{id,dir,file,size,received:0,state:'uploading',status:'Ready',note:String(req.body?.notes||'Artwork and game content').slice(0,120),updated:Date.now()});active=id;
  res.json({id,offset:0,chunkBytes:LIMITS.chunkBytes,maxFiles:LIMITS.maxFiles});
 }catch(e){err(res,e)}});
 app.post('/api/admin/large-upload/chunk/:id',auth,express.raw({type:'application/octet-stream',limit:'3mb'}),async(req,res)=>{try{
  const s=get(req);if(s.state!=='uploading')fail('Upload is no longer active');
  const offset=Number(req.get('x-tls-offset'));if(offset!==s.received)fail('Chunk offset does not match; current offset '+s.received);
  const bytes=req.body;if(!Buffer.isBuffer(bytes)||!bytes.length||bytes.length>LIMITS.chunkBytes||s.received+bytes.length>s.size)fail('Invalid upload chunk');
  const f=await fsp.open(s.file,'r+');try{let written=0;while(written<bytes.length){const r=await f.write(bytes,written,bytes.length-written,s.received+written);if(r.bytesWritten<1)fail('Upload chunk write failed');written+=r.bytesWritten;}}finally{await f.close()}
  s.received+=bytes.length;s.updated=Date.now();res.json({offset:s.received,size:s.size});
 }catch(e){err(res,e)}});
 app.get('/api/admin/large-upload/status/:id',auth,(req,res)=>{try{const s=get(req);res.setHeader('Cache-Control','no-store');res.json({id:s.id,state:s.state,status:s.status,received:s.received,size:s.size,result:s.result,error:s.error});}catch(e){err(res,e)}});
 app.post('/api/admin/large-upload/finish/:id',auth,(req,res)=>{try{
  const s=get(req);if(s.state!=='uploading'||s.received!==s.size)fail('Upload is incomplete');
  s.state='publishing';s.status='Validating ZIP and artwork filenames';s.updated=Date.now();
  res.status(202).json({id:s.id,state:s.state});
  (async()=>{try{
   const report=scanZip(s.file);s.status='Checking '+report.count+' assets';const stage=path.join(s.dir,'validated');
   await extractValidated(s.file,stage,(n,total)=>{if(n%20===0||n===total)s.status='Validating artwork '+n+'/'+total;});
   s.status='Committing '+report.count+' files to GitHub';
   s.result=await githubPublishLarge(repo,process.env.TLS_GITHUB_TOKEN,s.file,stage,report,s.note,(progress)=>{s.status=progress;s.updated=Date.now()});
   s.state='complete';s.status='Published to GitHub. Wait for Render deployment.';
  }catch(e){s.state='failed';s.error=e.message;console.error('TLS large web upload:',e);}finally{if(active===s.id)active=null;s.updated=Date.now();await fsp.rm(s.dir,{recursive:true,force:true});}})();
 }catch(e){err(res,e)}});
 app.post('/api/admin/large-upload/cancel/:id',auth,async(req,res)=>{try{const s=get(req);if(s.state!=='uploading')fail('Cannot cancel once publishing starts');sessions.delete(s.id);if(active===s.id)active=null;await fsp.rm(s.dir,{recursive:true,force:true});res.json({ok:true});}catch(e){err(res,e)}});
 app.get('/api/web-large-upload-capabilities',(_req,res)=>{res.setHeader('Cache-Control','no-store');res.json({maxZipBytes:LIMITS.maxZipBytes,maxFiles:LIMITS.maxFiles,chunkBytes:LIMITS.chunkBytes,route:'chunked',serverReady:true});});
}
