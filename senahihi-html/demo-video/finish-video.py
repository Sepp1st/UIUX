"""Trim the recorder slate, export a presentation-friendly MP4, and verify decoding."""
from pathlib import Path
import json
import re
import subprocess
import imageio_ffmpeg

ROOT=Path(__file__).resolve().parent
OUT=ROOT/'output'
FFMPEG=imageio_ffmpeg.get_ffmpeg_exe()
record=json.loads((OUT/'recording.json').read_text())
raw=Path(record['rawVideo'])
assert raw.is_file()

# Recording begins with a teal slate. Detect its last frame rather than guessing
# browser startup time, then start the finished video at the actual demo.
samples=subprocess.run([FFMPEG,'-hide_banner','-v','error','-i',str(raw),'-t','6',
    '-vf','fps=25,crop=8:8:0:0,scale=1:1','-pix_fmt','rgb24','-f','rawvideo','pipe:1'],capture_output=True,check=True).stdout
seen_slate=False
offset=None
for frame in range(len(samples)//3):
    r,g,b=samples[frame*3:frame*3+3]
    if r<40 and 55<g<120 and 60<b<130:
        seen_slate=True
    elif seen_slate and min(r,g,b)>220:
        offset=frame/25
        break
assert offset is not None and 0<offset<6,'Could not locate the start of the live demo.'
target=ROOT/'SenaHiHi-Demo-90s-English.mp4'
args=[FFMPEG,'-hide_banner','-y','-ss',str(offset),'-i',str(raw),
    '-f','lavfi','-i','anullsrc=channel_layout=stereo:sample_rate=48000',
    '-map','0:v:0','-map','1:a:0','-t','90',
    '-vf','fps=30,tpad=stop_mode=clone:stop_duration=1,format=yuv420p',
    '-c:v','libx264','-preset','medium','-crf','18','-profile:v','high','-level:v','4.0','-threads','4',
    '-c:a','aac','-b:a','96k','-movflags','+faststart','-shortest',
    '-metadata','title=SenaHiHi — 90-second HTML demo',
    '-metadata','comment=Actual HTML prototype interactions; English on-screen commentary; fictional data; no narration.',str(target)]
print(f'Exporting {target.name}; removing {offset:.2f}s startup slate.',flush=True)
with (OUT/'encode.log').open('w') as log:
    subprocess.run(args,stdout=log,stderr=log,check=True)

# One full decode checks the exported artifact and supplies frame count and streams.
verify=subprocess.run([FFMPEG,'-hide_banner','-i',str(target),'-map','0:v:0','-map','0:a:0',
    '-progress','pipe:1','-nostats','-f','null','-'],capture_output=True,text=True,check=True)
(OUT/'decode.log').write_text(verify.stderr+'\n'+verify.stdout)
counts=re.findall(r'^frame=(\d+)',verify.stdout,re.M)
frames=int(counts[-1])
assert frames==2700,(frames,'expected 90 seconds at 30 fps')
assert '1920x1080' in verify.stderr and '30 fps' in verify.stderr
assert 'Video: h264' in verify.stderr and 'Audio: aac' in verify.stderr

times=[11,18,33,39,49,58,65,77,85]
select='+'.join(f'eq(n,{int(t*30)})' for t in times)
subprocess.run([FFMPEG,'-hide_banner','-loglevel','error','-y','-i',str(target),
    '-vf',f"select='{select}',scale=640:360,tile=3x3",'-frames:v','1',str(OUT/'video-contact-sheet.jpg')],check=True)
for t,name in [(33,'video-balance-preview.jpg'),(77,'video-owner-review.jpg')]:
    subprocess.run([FFMPEG,'-hide_banner','-loglevel','error','-y','-ss',str(t),'-i',str(target),'-frames:v','1','-q:v','2',str(OUT/name)],check=True)
subprocess.run([FFMPEG,'-hide_banner','-loglevel','error','-y','-ss','1','-i',str(target),'-frames:v','1','-q:v','2',str(ROOT/'poster.jpg')],check=True)
qa={'file':str(target),'duration_seconds':90,'frames':frames,'fps':30,'width':1920,'height':1080,
    'video_codec':'H.264 High','audio':'silent AAC stereo; no narration','language':'English on-screen commentary',
    'raw_recording':str(raw),'removed_startup_seconds':offset,'file_bytes':target.stat().st_size,
    'browser_interaction_steps':len(record['log']),'full_decode':'passed','source':'Live HTML prototype; original app files unchanged'}
(ROOT/'video-qa.json').write_text(json.dumps(qa,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(qa,ensure_ascii=False),flush=True)
