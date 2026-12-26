import zipfile,struct,zlib,json,hashlib
from pathlib import Path
def sha(b):
    return hashlib.sha256(b).hexdigest()
base=Path('NightFall-Worlds-Update-34.zip')
data=base.read_bytes()
assert sha(data)=='189d7078f1b1eb497d4d692fa0e159cd60a14f7f3ac1b213542e8821de156e5b'
raw={}
with zipfile.ZipFile(base) as z:
    for e in z.infolist():
        i=e.header_offset
        i+=30+sum(struct.unpack_from('<HH',data,i+26))
        v=data[i:i+e.compress_size]
        raw[sha(v)]=v
with zipfile.ZipFile('assets.zip') as pack, zipfile.ZipFile(base) as z:
    spec=json.loads(pack.read('spec'))
    for n in range(35,41):
        expected,chunks,tail=spec[str(n)]
        path=Path(f'NightFall-Worlds-Update-{n}.zip')
        with path.open('wb') as out:
            for header,name,h in chunks:
                if h not in raw:
                    raw[h]=pack.read(h) if h in pack.namelist() else zlib.compress(z.read(name),6,wbits=-15)
                    assert sha(raw[h])==h,name
                out.write(bytes.fromhex(header))
                out.write(raw[h])
            out.write(bytes.fromhex(tail))
        assert sha(path.read_bytes())==expected
        with zipfile.ZipFile(path) as archive:
            m=json.loads(archive.read('manifest.json'))
            assert m['version']==n and len(m['files'])==158
            assert all(sha(archive.read(k))==v for k,v in m['files'].items())
        print(path,expected)
