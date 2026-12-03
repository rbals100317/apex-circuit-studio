"""Prepare licensed recordings obtained from the URLs in dist/audio/CREDITS.md.
Usage: python scripts/prepare-engine-audio.py SOURCE_DIRECTORY
Original archives are development inputs, not fetched at runtime.
"""
from pathlib import Path
import sys, json, hashlib
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfiltfilt, resample_poly
src=Path(sys.argv[1]); dest=Path(__file__).resolve().parents[1]/'dist/audio';dest.mkdir(exist_ok=True)
manifest=[]
for source,target in [('loop_0.wav','engine-idle.wav'),('engine-loop-1-normalized.wav','engine-load.wav')]:
 rate,pcm=wavfile.read(src/source); x=pcm.astype(np.float64)/(2**(8*pcm.dtype.itemsize-1));x=x.mean(axis=1) if x.ndim==2 else x
 x=sosfiltfilt(butter(2,35,fs=rate,btype='highpass',output='sos'),x)
 if rate!=44100:x=resample_poly(x,44100,rate)
 # Overlap the tail into the head; the new loop boundary has the original adjacent samples.
 n=int(.045*44100);w=np.linspace(0,1,n);blend=x[-n:]*(1-w)+x[:n]*w;x=np.concatenate((blend,x[n:-n]));x-=x.mean()
 rms=np.sqrt(np.mean(x*x));x*=min(.88/np.max(np.abs(x)),.23/max(rms,1e-9));out=np.round(x*32767).astype(np.int16);wavfile.write(dest/target,44100,out)
 manifest.append({'file':target,'seconds':len(out)/44100,'rms':float(np.sqrt(np.mean((out/32768.)**2))),'peak':float(np.max(np.abs(out.astype(float)))/32768),'seamJump':float(abs(int(out[0])-int(out[-1]))/32768),'sourceSha256':hashlib.sha256((src/source).read_bytes()).hexdigest(),'sha256':hashlib.sha256((dest/target).read_bytes()).hexdigest()})
(dest/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n');print(json.dumps(manifest,indent=2))
