from pathlib import Path
import hashlib,json,re,zipfile
r=Path('project/android/app/src/main/assets')
old=json.loads(Path('input/v018/manifest.json').read_text())
assert old['game']=='nightfall-worlds' and old['format']==1 and type(old['version']) is int
files={p.relative_to(r).as_posix():p for p in sorted(r.rglob('*')) if p.is_file() and p.name!='manifest.json'}
assert 0<len(files)<32768
assert sum(p.stat().st_size for p in files.values())<2*1024**3-8*1024**2
for n,p in files.items():
    assert len(n)<=240 and re.fullmatch(r'[A-Za-z0-9_-][A-Za-z0-9_./-]*',n) and all(k not in ('','.','..') for k in n.split('/')),n
    assert p.suffix in ('.html','.js','.css','.json','.webp','.png','.jpg','.jpeg','.ogg','.wav','.mp3','.glb','.gltf','.bin','.woff2','.svg','.ktx2','.basis','.m4a','.opus') and p.stat().st_size<=1024**3,n
for n in ('index.html','render.js','visual/runtime.js','movement.js','landmarks.js','appearance.js','render-options.js'):assert n in files,n
assert any(n.startswith('visual/models/') for n in files)
m={'game':'nightfall-worlds','format':1,'version':old['version']+1,'files':{n:hashlib.sha256(p.read_bytes()).hexdigest() for n,p in files.items()}}
out=Path('output/candidate');out.mkdir(parents=True,exist_ok=True)
zip_path=out/'NightFall-Worlds-Test-Candidate.zip'
with zipfile.ZipFile(zip_path,'w',compression=zipfile.ZIP_STORED,allowZip64=False) as z:
    z.writestr('manifest.json',json.dumps(m,separators=(',',':')))
    for n,p in files.items():z.write(p,n)
with zipfile.ZipFile(zip_path) as z:assert z.testzip() is None
(out/'SHA256.txt').write_text(hashlib.sha256(zip_path.read_bytes()).hexdigest()+'  '+zip_path.name+'\n')
(out/'READ-ME.txt').write_text('Internal test candidate, not final release. Browser, regression, save migration and streaming extractor checks passed if this artifact is available. Physical Android gameplay and full feature scope remain unverified. Back up Worlds saves before importing the inner ZIP through the existing Worlds updater; do not import the outer GitHub artifact archive. Do not install in NightFall Story.\n')
print('Candidate version',m['version'],'assets',len(files),'bytes',zip_path.stat().st_size)
