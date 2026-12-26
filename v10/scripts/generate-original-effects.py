#!/usr/bin/env python3
"""Deterministic original game effects. No sampled/third-party audio or music.
Standard library only. Preserve prior assets; write a distinct original folder.
"""
from pathlib import Path
import array, math, random, wave, json, hashlib
SAMPLE_RATE=32000
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'assets/audio/sfx/original';OUT.mkdir(parents=True,exist_ok=True)
PI=math.pi
def noise(t,seed,low=.04,high=.35):
    rnd=random.Random(seed); a=b=0.0
    for i in range(round(t*SAMPLE_RATE)):
        white=rnd.uniform(-1,1)
        a+=low*(white-a);b+=high*(white-b)
        yield a,b-a
def make(t,seed,shape):
    n=list(noise(t,seed))
    return [shape(i/SAMPLE_RATE,lo,hi) for i,(lo,hi) in enumerate(n)]
def envelope(t,d,attack=.012,release=.05):
    return min(1,max(0,t/attack))*min(1,max(0,(d-t)/release))
def event(d,seed,form):
    return make(d,seed,lambda t,lo,hi:envelope(t,d,.008,min(.08,d/2))*form(t,lo,hi))
def clinks(t,starts):
    v=0.0
    for j,s in enumerate(starts):
        x=t-s
        if 0<=x<.5:
            # Inharmonic metal resonances, no melodic sequence.
            v+=math.exp(-x*(19+j*2))*(1-math.exp(-x*900))*(math.sin(2*PI*(1527+39*j)*x)+.5*math.sin(2*PI*(2389+41*j)*x)+.28*math.sin(2*PI*3923*x))/2
    return v
def write(name,values,peak=.60):
    m=max(abs(x) for x in values) or 1; q=array.array('h',(round(max(-1,min(1,x*peak/m))*32767) for x in values))
    path=OUT/(name+'.wav')
    with wave.open(str(path),'wb') as f:f.setnchannels(1);f.setsampwidth(2);f.setframerate(SAMPLE_RATE);f.writeframes(q.tobytes())
    rows.append({'file':path.name,'durationSeconds':len(q)/SAMPLE_RATE,'sampleRate':SAMPLE_RATE,'peak':round(max(abs(n) for n in q)/32767,4),'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'provenance':'Original deterministic synthesized non-musical effect; no sampled material'})
rows=[]
write('click',event(.075,101,lambda t,l,h:(.7*h+.3*l)*math.exp(-t*52)),.39)
write('pickup',event(.22,102,lambda t,l,h:(.85*h+.2*math.sin(2*PI*(500+350*t)*t))*math.exp(-t*14)),.48)
write('hurt',event(.36,103,lambda t,l,h:(1.4*l+.24*h+.24*math.sin(2*PI*(120-45*t)*t))*math.exp(-t*10)),.48)
write('pause',event(.22,104,lambda t,l,h:(.65*l+.45*h)*math.exp(-t*12)),.34)
write('day_end',event(.67,105,lambda t,l,h:(.9*l+.25*h)*(math.sin(PI*t/.67)**1.7)),.40)
write('game_over',event(.9,106,lambda t,l,h:(1.1*l+.1*h)*math.exp(-t*3.2)),.38)
write('sell',event(.25,107,lambda t,l,h:.2*h*math.exp(-t*12)+clinks(t,[.012,.072])),.43)
write('sell_all',event(.55,108,lambda t,l,h:.15*h*math.exp(-t*9)+clinks(t,[.012,.055,.13,.21])),.47)
coin=event(1.8,109,lambda t,l,h:clinks(t,[.012,.105,.195,.345,.49])+.16*h*math.exp(-t*5))
write('coins',[0.0]*round(.36*SAMPLE_RATE)+coin,.49)
# Water sprite preserves existing .90 s playback interval beginning at 2.34s.
rnd=random.Random(110);bursts=[(rnd.uniform(0,.82),rnd.uniform(250,1050),rnd.uniform(.018,.07)) for _ in range(24)]
def water(t,l,h):
    b=sum(.13*math.sin(2*PI*(freq+140*(t-s))*(t-s))*math.exp(-(t-s)/dec) for s,freq,dec in bursts if 0<=t-s<.16)
    return .4*h+.22*l+b
write('water',[0.0]*round(2.34*SAMPLE_RATE)+event(.9,111,water),.50)
# Long atmospheric wind made from filtered noise with periodic gust envelopes;
# crossfade tail into head and rotate so playback seam uses adjacent samples.
duration=32
raw=make(duration+1,112,lambda t,l,h:(1.4*l+.13*h)*(.58+.25*math.sin(2*PI*t/9.5)+.12*math.sin(2*PI*t/4.1)))
n=SAMPLE_RATE
loop=raw[n:-n]+[(1-i/(n-1))*raw[-n+i]+i/(n-1)*raw[i] for i in range(n)]
write('desert-wind',loop,.42)
(OUT/'manifest.json').write_text(json.dumps({'format':'PCM mono WAV','generator':'scripts/generate-original-effects.py','files':rows},indent=2)+'\n')
print('Generated',len(rows),'original effects.')
