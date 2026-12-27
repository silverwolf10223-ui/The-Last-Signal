import hashlib,zipfile,zlib,json
src=open('NightFall-Worlds-Update-37.zip','rb').read()
data=zlib.decompress(open('publish42/delta','rb').read())
out=bytearray()
for size,start,n in [(90851, 89147, 23842), (171980, 277207, 483627), (47, 760881, 504899), (46, 1265826, 514572), (4779, 1785177, 147367), (155965, 2077481, 8755521), (53, 10833055, 9028882), (51, 19861988, 8531814), (52, 28393854, 8975964), (53, 37369871, 8656377), (50, 46026298, 8958078), (50, 54984426, 9161761), (50, 64146237, 9111543), (51, 73257831, 8838391), (51, 82096273, 661633), (52, 82757958, 9439854), (249215, 92446353, 966829), (54, 93413236, 94587), (54, 93507877, 273388), (54, 93781319, 96651), (55, 93878025, 270543), (54, 94148622, 221748)]:
 out.extend(data[:size]);data=data[size:];out.extend(src[start:start+n])
out.extend(data)
assert hashlib.sha256(out).hexdigest()=='1dc203d21078688c610dadacb9bd50bd41df59e252d8876872dbfb0944e4d21d'
path='NightFall-Worlds-Update-42.zip'
open(path,'wb').write(out)
with zipfile.ZipFile(path) as z:
 m=json.loads(z.read('manifest.json'))
 assert m['version']==42 and all(hashlib.sha256(z.read(f)).hexdigest()==v for f,v in m['files'].items())
