"""Export edited 90-second demo with music, transitions and audio verification."""
from pathlib import Path
import json,re,subprocess,sys
import imageio_ffmpeg

ROOT=Path(__file__).resolve().parent
CENTERED='--centered' in sys.argv
OUT=ROOT/('output-centered' if CENTERED else 'output-edited')
FFMPEG=imageio_ffmpeg.get_ffmpeg_exe()
record=json.loads((OUT/'recording.json').read_text())
raw=Path(record['rawVideo']);music=OUT/'SenaHiHi-original-music-and-fx.wav'
assert raw.is_file() and music.is_file()
samples=subprocess.run([FFMPEG,'-hide_banner','-v','error','-i',str(raw),'-t','6','-vf','fps=25,crop=8:8:0:0,scale=1:1','-pix_fmt','rgb24','-f','rawvideo','pipe:1'],capture_output=True,check=True).stdout
seen=False;offset=None
for n in range(len(samples)//3):
    r,g,b=samples[n*3:n*3+3]
    if r<40 and 55<g<120 and 60<b<130:seen=True
    elif seen and min(r,g,b)>220:offset=n/25;break
assert offset is not None and 0<offset<6
target=ROOT/('SoCho-Demo-90s-English.mp4' if CENTERED else 'SenaHiHi-Demo-90s-English-Edited.mp4')
args=[FFMPEG,'-hide_banner','-y','-ss',str(offset),'-i',str(raw),'-i',str(music),
      '-map','0:v:0','-map','1:a:0','-t','90',
      '-vf','fps=30,tpad=stop_mode=clone:stop_duration=1,fade=t=out:st=89.4:d=0.6:color=0x06525c,format=yuv420p',
      '-af','loudnorm=I=-20:TP=-2:LRA=7:print_format=json',
      '-c:v','libx264','-preset','medium','-crf','18','-profile:v','high','-level:v','4.0','-threads','4',
      '-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart','-shortest',
      '-metadata','title=Sổ Chợ — Team SenaHiHi',
      '-metadata','comment=Live HTML demo; English commentary; original instrumental music; chapter wipes, animated text and camera punch-ins.',str(target)]
print('Encoding edited MP4 with music and transitions.',flush=True)
with (OUT/'encode.log').open('w') as log:subprocess.run(args,stdout=log,stderr=log,check=True)
verify=subprocess.run([FFMPEG,'-hide_banner','-i',str(target),'-af','ebur128=peak=true:framelog=verbose','-progress','pipe:1','-nostats','-f','null','-'],capture_output=True,text=True,check=True)
(OUT/'decode-audio-check.log').write_text(verify.stderr+'\n'+verify.stdout)
frames=int(re.findall(r'^frame=(\d+)',verify.stdout,re.M)[-1]);assert frames==2700
assert '1920x1080' in verify.stderr and 'Video: h264' in verify.stderr and 'Audio: aac' in verify.stderr
loudness=re.findall(r'I:\s*(-?[\d.]+) LUFS',verify.stderr)
peaks=re.findall(r'Peak:\s*(-?[\d.]+) dBFS',verify.stderr)
integrated=float(loudness[-1]);peak=float(peaks[-1]);assert -25<integrated<-16,(integrated,'unexpected music loudness');assert peak<-.5,(peak,'audio clipping risk')
for t,name in [(5.45,'transition-swipe.jpg'),(18.5,'transition-diagonal.jpg'),(51.8,'transition-circle.jpg'),(27,'amount-zoom.jpg'),(66,'owner-zoom.jpg'),(75,'daily-debt.jpg'),(82,'daily-receipts.jpg'),(85.5,'outro-transition.jpg')]:
    subprocess.run([FFMPEG,'-hide_banner','-loglevel','error','-y','-ss',str(t),'-i',str(target),'-frames:v','1','-q:v','2',str(OUT/name)],check=True)
subprocess.run([FFMPEG,'-hide_banner','-loglevel','error','-y','-ss','2','-i',str(target),'-frames:v','1','-q:v','2',str(ROOT/('poster-socho.jpg' if CENTERED else 'poster-edited.jpg'))],check=True)
music_meta=json.loads((OUT/'music-qa.json').read_text())
qa={'file':str(target),'duration_seconds':90,'frames':frames,'fps':30,'width':1920,'height':1080,'video_codec':'H.264 High','audio_codec':'AAC stereo 48kHz',
    'music':'Original instrumental, 96 BPM','audio_integrated_lufs':integrated,'audio_true_peak_dbfs':peak,
    'chapter_transitions':sum(c['major'] for c in record['transitionCues']),'subscene_transitions':sum(not c['major'] for c in record['transitionCues']),'camera_punch_ins':3,'language':'English on-screen commentary',
    'source':'Real HTML prototype interactions','original_version_preserved':True,'file_bytes':target.stat().st_size,
    'removed_startup_seconds':offset,'full_decode':'passed','audio':music_meta,'layout':'centered phone with captions below' if CENTERED else 'phone on right with commentary on left'}
if CENTERED:
    layouts=[entry['layout'] for entry in record['log'] if 'layout' in entry]
    assert len(layouts)==39 and not any('error' in entry for entry in record['log'])
    assert all(abs(entry['phoneCenterX']-960)<1 and entry['phoneBottom']<entry['captionTop'] for entry in layouts)
    qa['layout_checks']={'passed':len(layouts),'phone_center_x':960,'minimum_caption_gap_px':round(min(entry['captionTop']-entry['phoneBottom'] for entry in layouts),2)}
(ROOT/('video-qa-socho.json' if CENTERED else 'video-qa-edited.json')).write_text(json.dumps(qa,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(qa,ensure_ascii=False),flush=True)
