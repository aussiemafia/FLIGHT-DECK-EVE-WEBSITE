"""Render an original loopable station theme. All voices are pitched oscillators."""
from pathlib import Path
import subprocess, sys
import numpy as np
rate=32000
bar=5.0
frames=int(16*bar*rate)
mix=np.zeros((frames,2),np.float32)
def note(start,length,midi,gain,pan,voice):
    count=int(length*rate); t=np.arange(count)/rate
    hz=440*2**((midi-69)/12); phase=2*np.pi*hz*t
    if voice=='pad':
        env=np.minimum(1,t/1.7)*np.minimum(1,(length-t)/2.15)
        wav=(np.sin(phase)+.37*np.sin(phase*1.0018)+.19*np.sin(phase*2+.11*np.sin(t*.5)))/1.56
    elif voice=='bell':
        env=(1-np.exp(-t*7))*np.exp(-t*.87)*np.minimum(1,(length-t)/.5)
        wav=np.sin(phase+.46*np.exp(-t*1.9)*np.sin(2*phase))+.14*np.sin(phase*2)
    else:
        env=np.minimum(1,t/.8)*np.minimum(1,(length-t)/1.15)
        wav=np.sin(phase)+.18*np.sin(phase*2)
    mono=wav*np.maximum(0,env)*gain
    offset=int(start*rate)%frames
    for channel,weight in enumerate([np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)]):
        stop=min(count,frames-offset)
        mix[offset:offset+stop,channel]+=mono[:stop]*weight
        if stop<count:mix[:count-stop,channel]+=mono[stop:]*weight
# Two eight-bar phrases, voiced around D minor, B-flat major, F and C.
chords=[(38,[53,57,60,64]),(34,[53,57,62,65]),(41,[52,57,60,67]),(36,[52,55,62,67])]
for phrase in range(2):
    for i,(bass,chord) in enumerate(chords):
        start=(phrase*8+i*2)*bar
        note(start,10.45,bass,.10,0,'bass')
        for j,n in enumerate(chord):note(start+j*.18,10.7,n,.055,(-.66,.34,-.30,.68)[j],'pad')
        for beat,n in enumerate([chord[0],chord[2],chord[1],chord[3]]):
            note(start+beat*2.5+.52,2.7,n+12,.033,-.25 if beat%2 else .32,'bell')
melody=[(1,69),(4.75,72),(7.5,74),(13.5,77),(17.25,76),(21,72),(27,69),(34,67),
        (41,69),(44.75,72),(47.5,76),(53.5,77),(57.25,81),(61,79),(67,76),(74,74)]
for i,(start,n) in enumerate(melody):note(start,4.6,n,.079,(-.16,.19)[i%2],'bell')
dry=mix.copy()
for delay,left,right in [(.37,.18,.13),(.62,.13,.16),(.94,.07,.09),(1.42,.055,.045)]:
    mix+=np.roll(dry[:,::-1],int(delay*rate),axis=0)*[left,right]
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(rate),'-ac','2','-i','-','-c:a','libvorbis','-q:a','5',sys.argv[1]],input=mix.astype('<f4').tobytes(),check=True)
