import math, wave, array, random, sys
sr=44100
duration=float(sys.argv[1]) if len(sys.argv)>1 else 20
output=sys.argv[2] if len(sys.argv)>2 else "/tmp/manna-score.wav"
rng=random.Random(8)
data=array.array('h')
notes=[146.83,174.61,196.0,220.0,261.63,220.0,196.0,174.61]
for i in range(round(sr*duration)):
 t=i/sr
 fade=min(1,t/1.2,(duration-t)/1.5)
 v=0.09*math.sin(2*math.pi*73.415*t)+0.045*math.sin(2*math.pi*110*t)+0.025*math.sin(2*math.pi*146.83*t)
 beat=t%0.625
 n=notes[int(t/0.625)%len(notes)]
 v+=0.085*math.exp(-beat*6)*min(1,beat*100)*(math.sin(2*math.pi*n*beat)+0.35*math.sin(2*math.pi*n*2*beat))
 drum=t%1.25
 v+=0.13*math.exp(-drum*12)*math.sin(2*math.pi*(55*drum+2*(1-math.exp(-drum*25))))
 for hit in range(5,math.ceil(duration),5):
  d=t-hit
  if 0<=d<0.5: v+=0.045*math.exp(-d*9)*(rng.random()*2-1)
 data.append(int(max(-1,min(1,v*fade))*30000))
with wave.open(output,'wb') as w:
 w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(data.tobytes())
