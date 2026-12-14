from pathlib import Path
from PIL import Image
from io import BytesIO
import re,base64,struct,json
root=Path('project/android/app/src/main/assets/visual/models')
for p in sorted(root.glob('*.js')):
 s=p.read_text()
 m=re.fullmatch(r'window.NFAssetReceive\("([^"]+)","([A-Za-z0-9+/=]+)"\);\s*',s)
 assert m,p
 key=m[1];old=base64.b64decode(m[2]);magic,v,n=struct.unpack_from('<4sII',old)
 assert magic==b'glTF' and v==2 and n==len(old)
 length,typ=struct.unpack_from('<II',old,12);assert typ==0x4e4f534a
 g=json.loads(old[20:20+length]);blen,btyp=struct.unpack_from('<II',old,20+length);assert btyp==0x004e4942
 data=old[28+length:28+length+blen];out=bytearray()
 replacements={}
 for img in g.get('images',[]):
  i=img.get('bufferView')
  if i is None:continue
  view=g['bufferViews'][i];start=view.get('byteOffset',0);raw=data[start:start+view['byteLength']]
  with Image.open(BytesIO(raw)) as im:
   if max(im.size)<=512:continue
   im.thumbnail((512,512),Image.Resampling.LANCZOS)
   buf=BytesIO()
   if img.get('mimeType')=='image/jpeg':
    im.convert('RGB').save(buf,format='JPEG',quality=85,optimize=True)
   else:
    im.save(buf,format='PNG',optimize=True);img['mimeType']='image/png'
   replacements[i]=buf.getvalue()
 # Preserve all accessor, skeleton and animation views. Only embedded image buffers change.
 for i,view in enumerate(g['bufferViews']):
  assert view.get('buffer',0)==0
  start=view.get('byteOffset',0);raw=replacements.get(i,data[start:start+view['byteLength']])
  while len(out)%4:out.append(0)
  view['byteOffset']=len(out);view['byteLength']=len(raw);out.extend(raw)
 g['buffers'][0]['byteLength']=len(out)
 while len(out)%4:out.append(0)
 j=json.dumps(g,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
 new=struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(out))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(out),0x004e4942)+out
 p.write_text('window.NFAssetReceive('+json.dumps(key)+',"'+base64.b64encode(new).decode()+'");')
 print(key,len(old),'->',len(new),'bytes;',len(replacements),'resized textures')
# Preserve original license and record transformation.
credit=root.parent/'credits.json'
c=json.loads(credit.read_text());c['mobile_stability_transform']='Embedded model textures resized to at most 512 pixels; meshes, skinning and animation retained.';credit.write_text(json.dumps(c,indent=2))
