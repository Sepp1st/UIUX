"""Morning at the stall. Original 45-bar score, 120 BPM, stereo at 48 kHz."""
from pathlib import Path
import math,json,wave
import numpy as np
from scipy.signal import butter,sosfilt
root=Path(__file__).resolve().parent
(root/"work").mkdir(exist_ok=True)
sr=48000
rng=np.random.default_rng(633)
plan=json.loads((root/'edit-plan.json').read_text())
duration=plan['frames']//plan['fps']
ending=plan['hits']['brand']//plan['fps']
quiet_bars={6,10,13,16,17,18,20,21,25,26,32,38,40,43}
buf=np.zeros((duration*sr,2))
def time(s):return np.arange(round(sr*s))/sr
def put(at,x,g=1,p=0):
 i=round(at*sr);n=min(len(x),len(buf)-i)
 if n>0:buf[i:i+n]+=x[:n,None]*g*np.array([math.sqrt((1-p)/2),math.sqrt((1+p)/2)])
def hz(n):return 440*2**((n-69)/12)
def noise(s,lo,hi):
 x=sosfilt(butter(2,[lo,hi],'bandpass',fs=sr,output='sos'),rng.normal(size=len(time(s))))
 return x/np.max(abs(x))
def note(n,d,kind):
 t=time(d);w=2*np.pi*hz(n)*t
 if kind=='pick':
  x=np.sin(w+1.7*np.sin(w*2.006)*np.exp(-t*17))+.29*np.sin(w*2.001)+.13*np.sin(w*3.01)+.07*np.sin(w*5.01)
  x*=np.exp(-t*5.4)*(1-np.exp(-t*520))
 elif kind=='reed':
  x=(np.sin(w+.056*np.sin(t*30))+.15*np.sin(2*w)+.09*np.sin(3*w))*(1-np.exp(-t*32))*np.exp(-t*1.9)
 elif kind=='bass':
  x=np.tanh(1.7*np.sin(w+.5*np.sin(w)*np.exp(-t*16))+.22*np.sin(2*w))*(1-np.exp(-t*125))*np.exp(-t*2.9)
 elif kind=='felt':
  x=(np.sin(w+.42*np.sin(w*2)*np.exp(-t*4))+.35*np.sin(w*1.003)+.12*np.sin(w*2))*(1-np.exp(-t*90))*np.exp(-t*2.1)
 else:
  x=(np.sin(w)+.5*np.sin(w*1.003)+.33*np.sin(w*.998))*(1-np.exp(-t*4))*np.exp(-t*.45)
 return x*np.minimum(1,(d-t)/min(d*.24,.25))**1.4
chords=[(38,[57,61,64,66]),(40,[56,59,62,66]),(37,[56,59,61,64]),(42,[57,61,64,68]),(38,[54,57,61,64]),(40,[56,59,62,66]),(45,[56,59,61,64]),(45,[54,57,59,64])]
motifs=[[(0,73),(.25,76),(.75,78),(1.5,81)],[(.25,80),(.625,76),(1,71),(1.5,73)],[(0,76),(.375,73),(.75,69),(1.5,71)],[(0,73),(.5,71),(1,69)]]
for bar in range(ending//2+1):
 t=bar*2; bass,keys=chords[(bar-2)%8]
 if bar==ending//2:bass,keys=45,[57,61,64,71]
 intro=bar<2; quiet=bar in quiet_bars; end=bar==ending//2
 for j,n in enumerate(keys):
  put(t+j*.013,note(n-12,3.6 if end else 2.65,'pad'),.021,(j-1.5)*.45)
  for offset in ([0] if intro or end else [.0,.75,1.625] if bar%2==0 else [.25,1,1.75]):
   put(t+offset+j*.009,note(n,2.7 if end else .68,'felt'),.052 if not quiet else .036,(j-1.5)*.31)
 if intro or end:
  for j,n in enumerate(([69,73,76,81] if end else [keys[0]+12,keys[1]+12,keys[3]+12])):
   put(t+j*(.16 if end else .375),note(n,1.8,'pick'),.106,j*.23-.36)
 else:
  for offset,n in motifs[(bar-2)%4]:
   if quiet and offset>.55:continue
   if bar%4==3 and offset>1:continue
   put(t+offset,note(n-(12 if bar%8>=4 else 0),1.15,'pick'),.077 if bar%8<4 else .092,.18)
   if bar%4==2 and offset<.8:put(t+offset,note(n,.53,'reed'),.041,-.33)
  if bar%4==3:
   for j,n in enumerate([69,71,73,76]):put(t+1.25+j*.17,note(n,.53,'pick'),.052+j*.006,-.42+j*.2)
 for off,diff,d in ([(0,0,1.5)] if intro or quiet or end else [(0,0,.46),(.75,12,.22),(1,0,.36),(1.49,7,.22),(1.75,12,.19)]):
  put(t+off,note(bass+diff,d,'bass'),.146 if not intro else .08)
# Stereo echoes and a gentle pulse, before the drum bus.
dry=buf.copy()
for sec,g in [(.16,.105),(.375,.128),(.75,.067),(.804,.045)]:
 n=round(sec*sr);buf[n:]+=dry[:-n,::-1]*g
x=np.arange(len(buf))/sr;buf*=np.where((x>3.95)&(x<ending),1-.23*np.exp(-(x%.5)*14),1)[:,None]
t=time(.48);kick=np.sin(2*np.pi*(49*t+110*(1-np.exp(-43*t))/43))*np.exp(-t*9)*(1-np.exp(-t*1650))+.11*noise(.48,2300,6800)*np.exp(-t*145)
t=time(.24);snap=noise(.24,950,10800)*sum(np.exp(-np.maximum(t-i,0)*26)*(t>=i) for i in [0,.011,.021])+.4*np.sin(2*np.pi*186*t)*np.exp(-t*31)
for bar in range(2,ending//2+1):
 at=bar*2
 quiet=bar in quiet_bars or bar in (2,3,ending//2)
 for off in ([0] if quiet else [0,.5,1,1.5]):
  put(at+off,kick,.4 if bar>=2 else .19)
 if not quiet:
  for off in [.5,1.5]:put(at+off,snap,.146)
  if bar%4==3:put(at+1.75,kick,.21)
 for j in range(16):
  if bar==ending//2 or (quiet and j%4!=2):continue
  t=time(.113);put(at+j*.125+(.013 if j%2 else 0),noise(.113,5900,14600)*np.exp(-t*(30 if j%4==2 else 70)),(.085 if j%4==2 else .028)*rng.uniform(.87,1.14),(-1)**j*.42)
 for off in [.375,1.25,1.875]:
  t=time(.13);put(at+off,(np.sin(2*np.pi*820*t)+np.sin(2*np.pi*1250*t)*.4)*np.exp(-t*60),.032,-.35)
for hit in [x['frame']/30 for x in plan['shots'] if x['transition']=='ink sweep']:
 d=1.6 if hit in [4,ending] else .42;t=time(d)
 put(hit-d,noise(d,400,8100)*(t/d)**3*np.sin(np.pi*t/d)**.55,.27 if d>1 else .13,-.18)
 t=time(1.8);put(hit,noise(1.8,3700,13500)*np.exp(-t*3.8),.105 if d>1 else .047,.18)
 if d>1:put(hit,np.sin(2*np.pi*(42*t+20*(1-np.exp(-8*t))/8))*np.exp(-t*4),.265)
for hit in [1,2.5,4,6,16.5,35.5,40,43,80.5,82.5,85,86.5]+[cue['tapFrame']/plan['fps'] for cue in plan['fullPhone']['cues'] if 'tapFrame' in cue]:
 t=time(.068);put(hit,np.sin(2*np.pi*(730*t+3*(1-np.exp(-t*90))))*np.exp(-t*67)+.4*noise(.068,900,5000)*np.exp(-t*120),.085,.04)
for hit in [23,33,61,68,75,80.5,88]:
 for i,n in enumerate([81,88]):put(hit+.14*i,note(n,1.05,'pick'),.09)
# A pair of distant dawn calls and the graphite strokes that open each spread.
for at in [.28,1.1,3.03]:
 for k in range(3):
  t=time(.14)
  pitch=[1510,1920,1680][k]
  sig=np.sin(2*np.pi*(pitch*t+2600*t*t))*(np.sin(np.pi*t/.14)**2)
  put(at+k*.125,sig,.025,-.63+k*.26)
for at in [2.2,4.45,20.7,52.75,61.1,88.45]:
 for j in range(4):
  t=time(.11)
  put(at+.115*j,noise(.11,1000,4900)*(np.sin(t*math.pi/.11)**.75),.044,j*.25-.4)
buf*=np.minimum(1,(duration-x)/2.35)[:,None]
buf=np.tanh(buf*1.58);buf*=.89/np.max(abs(buf))
with wave.open(str(root/'work/market.wav'),'w') as f:
 f.setparams((2,2,sr,0,'NONE','NONE'));f.writeframes((buf*32767).astype('<i2').tobytes())
print('90s | 120 BPM | drop 4s | 48 kHz stereo')
