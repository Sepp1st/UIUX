"""Original instrumental bed and synchronized UI effects for the edited demo."""
from pathlib import Path
import json
import math
import wave
import sys
import numpy as np

ROOT=Path(__file__).resolve().parent
OUT=ROOT/('output-centered' if '--centered' in sys.argv else 'output-edited')
OUT.mkdir(exist_ok=True)
SR=48000
SECONDS=90
BPM=96
BEAT=60/BPM
BAR=BEAT*4
rng=np.random.default_rng(7122026)
song=np.zeros((SR*SECONDS,2),dtype=np.float32)

def hz(midi):return 440*2**((midi-69)/12)
def clock(length):return np.arange(int(SR*length),dtype=np.float32)/SR
def add(at,signal,volume=1,pan=0):
    start=int(round(at*SR))
    if start<0:signal=signal[-start:];start=0
    if start>=len(song):return
    n=min(len(signal),len(song)-start)
    if n<=0:return
    left=math.cos((pan+1)*math.pi/4)*volume
    right=math.sin((pan+1)*math.pi/4)*volume
    song[start:start+n,0]+=signal[:n]*left
    song[start:start+n,1]+=signal[:n]*right

def keys(note,length=1.5):
    t=clock(length);p=2*np.pi*hz(note)*t
    tone=np.sin(p+.65*np.exp(-4.5*t)*np.sin(2*p))
    tone+=.13*np.sin(3*p)*np.exp(-6*t)
    envelope=(1-np.exp(-t/0.006))*(.63*np.exp(-t/.3)+.37*np.exp(-t/.9))
    envelope*=np.minimum(1,np.maximum(0,(length-t)/.18))
    return (tone*envelope).astype(np.float32)

def pad(note,length):
    t=clock(length);f=hz(note)
    tone=.6*np.sin(2*np.pi*f*t)+.23*np.sin(2*np.pi*(f+.14)*t)+.17*np.sin(2*np.pi*(f-.12)*t)
    envelope=np.minimum(1,t/.45)*np.minimum(1,np.maximum(0,(length-t)/.8))
    return (tone*envelope).astype(np.float32)

def bass(note,length=.75):
    t=clock(length);p=2*np.pi*hz(note)*t
    tone=np.sin(p)+.15*np.sin(2*p)+.06*np.sin(3*p)
    env=(1-np.exp(-t/.009))*np.exp(-t/.45)*np.minimum(1,np.maximum(0,(length-t)/.09))
    return (tone*env).astype(np.float32)

def noise(length,low,high):
    n=int(SR*length);white=rng.standard_normal(n)
    spec=np.fft.rfft(white);freq=np.fft.rfftfreq(n,1/SR)
    curve=(1-np.exp(-(freq/max(low,1))**4))*np.exp(-(freq/high)**6)
    signal=np.fft.irfft(spec*curve,n=n).astype(np.float32)
    signal/=np.max(np.abs(signal))+1e-8
    return signal

def kick():
    t=clock(.43)
    phase=2*np.pi*(51*t+(142-51)*(1-np.exp(-38*t))/38)
    tone=np.sin(phase)*np.exp(-t/.13)*(1-np.exp(-t/.001))
    tone+=.07*noise(.43,1500,7000)*np.exp(-t/.008)
    return tone.astype(np.float32)

def clap():
    t=clock(.19);tone=noise(.19,700,6500)
    bursts=np.exp(-t/.035)+.6*np.exp(-np.maximum(0,t-.014)/.035)*(t>=.014)+.3*np.exp(-np.maximum(0,t-.029)/.035)*(t>=.029)
    return (tone*bursts+.08*np.sin(2*np.pi*185*t)*np.exp(-t/.04)).astype(np.float32)

kick_wave=kick();clap_wave=clap()
hat_time=clock(.075);hat_wave=noise(.075,4800,11500)*np.exp(-hat_time/.022)*np.minimum(1,hat_time/.001)

# Two bars per chord: Cmaj9, Am7, Fmaj9, G6. Final bars resolve to C.
chords=[([60,64,67,71,74],36),([57,60,64,67,72],33),([57,60,64,65,69],29),([55,59,62,64,67],31)]
arp=[0,2,1,3,2,4,1,3]
for bar in range(36):
    start=bar*BAR
    notes,root=chords[(bar//2)%4]
    if bar>=34:notes,root=chords[0]
    active=1 if bar<32 else .82
    if bar%2==0:
        for i,note in enumerate(notes):
            add(start+i*.012,keys(note,2.2),.032*active,pan=(i-2)*.19)
            add(start,pad(note-12,5.55),.010*active,pan=(2-i)*.25)
    if bar%2:
        for i,note in enumerate(notes[1:4]):add(start+2.5*BEAT+i*.012,keys(note,1.3),.017*active,pan=(i-1)*.22)
    for step,index in enumerate(arp):
        if bar<2 and step%2:continue
        at=start+step*BEAT/2+(0.014 if step%2 else 0)
        note=notes[index]+(12 if bar%8>=6 and step in [3,7] else 0)
        add(at,keys(note,1.05),(.017 if step%2 else .021)*active,pan=(-.28 if step%2 else .28))
    add(start,bass(root),.10*active)
    add(start+2*BEAT,bass(root, .57),.077*active)
    if bar>=2 and bar<35:
        add(start,kick_wave,.21*active)
        add(start+2*BEAT,kick_wave,.18*active)
        if bar%4==3:add(start+3.5*BEAT,kick_wave,.095*active)
        for beat in [1,3]:add(start+beat*BEAT,clap_wave,.048*active,pan=-.08)
        for step in range(8):
            swing=.014 if step%2 else 0
            add(start+step*BEAT/2+swing,hat_wave,(.019 if step%2 else .013)*active,pan=.3 if step%2 else -.3)

# A small stereo echo gives the keys space without an external sample library.
dry=song.copy()
for delay,gain in [(.133,.11),(.273,.065),(.409,.035)]:
    samples=int(delay*SR)
    song[samples:,0]+=dry[:-samples,1]*gain
    song[samples:,1]+=dry[:-samples,0]*gain

record_path=OUT/'recording.json'
record=json.loads(record_path.read_text()) if record_path.exists() else {'clickCues':[],'transitionCues':[]}
for cue in record.get('transitionCues',[]):
    length=.65 if cue['major'] else .29
    t=clock(length)
    sweep=noise(length,300,5200)*np.sin(np.pi*t/length)**2
    sweep+=.15*np.sin(2*np.pi*(320*t+1100*t*t))*np.sin(np.pi*t/length)**2
    add(cue['time']+.01,sweep,.065 if cue['major'] else .03,pan=.08)
for cue in record.get('clickCues',[]):
    t=clock(.075)
    tick=(.7*np.sin(2*np.pi*780*t)+.2*np.sin(2*np.pi*1510*t))*np.exp(-t/.009)*(1-np.exp(-t/.0004))
    add(cue['time'],tick.astype(np.float32),.047,pan=.42)

# Fade the arrangement itself, then loudness-normalize at mux time.
fade_in=np.minimum(1,np.arange(len(song),dtype=np.float32)/(SR*.7))
fade_out=np.minimum(1,np.maximum(0,(len(song)-1-np.arange(len(song),dtype=np.float32))/(SR*3.8)))
song*=np.minimum(fade_in,fade_out)[:,None]
song=np.tanh(song*1.15)
peak=float(np.max(np.abs(song)));song*=.78/max(peak,1e-6)
assert np.isfinite(song).all()
pcm=(song*32767).astype('<i2')
target=OUT/'SenaHiHi-original-music-and-fx.wav'
with wave.open(str(target),'wb') as wav:
    wav.setnchannels(2);wav.setsampwidth(2);wav.setframerate(SR);wav.writeframes(pcm.tobytes())
meta={'file':str(target),'duration_seconds':SECONDS,'sample_rate':SR,'channels':2,'bpm':BPM,
      'credit':'Original instrumental composition and synthesized sounds created for this SenaHiHi demo. No third-party music samples.',
      'instruments':['FM electric keys','soft chord pad','synth bass','light kick/clap/hi-hat'],
      'click_effects':len(record.get('clickCues',[])),'transition_effects':len(record.get('transitionCues',[])),
      'source_peak':float(np.max(np.abs(song))),'source_rms':float(np.sqrt(np.mean(song**2)))}
(OUT/'music-qa.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(meta,ensure_ascii=False),flush=True)
