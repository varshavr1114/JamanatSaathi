# Voice (Speko, Azure "Priya" Indian English), an original synthesised music bed and click sounds.
import json,wave,subprocess,re,numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
SR=48000;d=json.load(open('src/tutorial.json'));N=int(d['total']*SR);rng=np.random.default_rng(4)
def rd(f): w=wave.open(f);return np.frombuffer(w.readframes(w.getnframes()),'<i2').astype(float)/32768
voice=np.zeros(N)
for i,l in enumerate(d['lines'],1):
    v=rd(f'film/voice/{i:02d}.wav');a=int((l['t']+.4)*SR);voice[a:a+len(v)]+=v[:N-a]
hz=lambda m:440*2**((m-69)/12)
bar=3.6;chords=[(50,57,62,66),(47,54,62,66),(43,55,59,62),(45,52,61,64)];mus=np.zeros((N+SR*4,2))
def add(a,x,pan=0): 
    b=min(len(mus),a+len(x));x=x[:b-a];mus[a:b,0]+=x*(1-pan)/2;mus[a:b,1]+=x*(1+pan)/2
k=0
while k*bar<d['total']-3:
    ch=chords[k%4];t=np.arange(int((bar+1.2)*SR))/SR;env=np.minimum(1,t/.9)*np.minimum(1,np.maximum(0,(bar+1.2-t)/1.2))
    for j,m in enumerate(ch): add(int(k*bar*SR),env*.045*(np.sin(2*np.pi*hz(m)*t)+.35*np.sin(2*np.pi*hz(m)*1.003*t)+.12*np.sin(4*np.pi*hz(m)*t)),(j-1.5)*.3)
    for j,m in enumerate([ch[1],ch[2],ch[3],ch[2]+12,ch[3],ch[2],ch[1]+12,ch[3]]):
        if (k*7+j*3)%5==4: continue
        t=np.arange(int(1.6*SR))/SR;x=np.exp(-t*3.6)*np.minimum(1,t/.004)*(np.sin(2*np.pi*hz(m+12)*t)+.3*np.exp(-t*6)*np.sin(6*np.pi*hz(m+12)*t));add(int((k+j/8)*bar*SR),.05*x,.5*(-1)**j)
    k+=1
ir=rng.normal(size=(int(1.4*SR),2))*np.exp(-np.arange(int(1.4*SR))/SR*4.2)[:,None];wet=np.stack([fftconvolve(mus[:,c],ir[:,c])[:len(mus)] for c in(0,1)],1);wet*=np.abs(mus).max()/np.abs(wet).max()
mus=sosfilt(butter(2,3800,fs=SR,output='sos'),mus*.8+wet*.35,axis=0)[:N]
e=np.sqrt(np.convolve(voice**2,np.ones(4800)/4800,'same'));g=1-.55*np.clip(e/.03,0,1);g=np.convolve(np.pad(g,9600,mode='edge'),np.ones(19200)/19200,'same')[9600:-9600]
fade=np.minimum(1,np.arange(N)/SR/1.5)*np.minimum(1,(N-np.arange(N))/SR/2.5);mus*=(g*fade)[:,None];mus*=.115/np.sqrt((mus**2).mean())*.27
src=open('film/film.html').read();clk=np.zeros(N);t=np.arange(int(.09*SR))/SR;tick=np.exp(-t*90)*np.sin(2*np.pi*1500*t)+.5*np.exp(-t*60)*np.sin(2*np.pi*620*t)
for l in d['lines']:
    m=re.search(r'^'+l['id']+r':\{.*?\bk:\[([^\]]*)\]',src,re.M)
    for f in (m.group(1).split(',') if m else []): a=int((l['t']+l['d']*float(f))*SR);clk[a:a+len(tick)]+=.16*tick
out=mus+(voice+clk)[:,None];out/=max(1,np.abs(out).max()/.97)
w=wave.open('film/mix.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((out*32767).astype('<i2').tobytes());w.close()
r=lambda x:20*np.log10(np.sqrt((x**2).mean())+1e-9);act=e>.02;print('voice',round(r(voice[act]),1),'music under voice',round(r(mus[act]),1),'music alone',round(r(mus[~act]),1),'dB')
