"""Assemble the standalone project with its artwork, MP4s and HTML prototype."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED
launch=Path(__file__).resolve().parent
base=launch.parents[1]
dest=launch/'work/SoCho-Launch-Kit.zip'
dest.parent.mkdir(exist_ok=True)
files=[base/'prototype.html',base/'demo-video/index.html',base/'demo-video/SoCho-Demo-90s-English.mp4']
files+=[p for d in ('assets/fonts','assets/motion','demo-video/launch/frames') for p in (base/d).rglob('*') if p.is_file()]
files+=[p for p in launch.iterdir() if p.is_file() and p.name != "evening.png" and (p.suffix!='.mp4' or p.name.startswith('SoCho-Launch-90s-')) and p.suffix in ('.md','.mp4','.cjs','.png','.jpg','.py','.json')]
tmp=dest.with_suffix('.tmp')
with ZipFile(tmp,'w') as z:
 for p in sorted(files):
  compression=ZIP_STORED if p.suffix in ('.mp4','.png','.jpg') else ZIP_DEFLATED
  z.write(p,'SoCho/'+str(p.relative_to(base)),compress_type=compression)
with ZipFile(tmp) as z:
 assert z.testzip() is None
tmp.replace(dest)
print(len(files),'files,',dest.stat().st_size,'bytes')
