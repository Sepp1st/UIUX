from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED,ZIP_STORED
d=Path(__file__).resolve().parent
base=d.parents[2]
files=[base/'prototype.html',base/'fonts.css',d.parent/'package.json',d.parent/'package-lock.json',d/'work/qa-all.json']
files += [p for p in (base/'assets/fonts').rglob('*') if p.is_file()]
files += [p for p in d.iterdir() if p.suffix in ('.cjs','.mp4','.md','.html','.py','.jpg','.json')]
files += list((d/'frames').glob('*'))
out=d/'SoCho-Counter90-Kit.zip'
with ZipFile(out,'w') as z:
 for f in files:
  z.write(f,'SoCho/'+str(f.relative_to(base)),compress_type=ZIP_STORED if f.suffix in ('.mp4','.jpg','.png') else ZIP_DEFLATED)
with ZipFile(out) as z:
 assert z.testzip()==None and len([x for x in z.namelist() if x.endswith('.mp4')])==3
 print('OK',len(z.namelist()),out.stat().st_size)
