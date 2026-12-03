"""Derive bounded game-driver controls from actual OpenF1 qualifying telemetry.
No neural model is trained. Input records retain source URL/session/lap provenance.
"""
import pathlib,json,datetime,statistics,math
root=pathlib.Path(__file__).resolve().parents[1]
def stamp(s):return datetime.datetime.fromisoformat(s).timestamp()
def percentile(a,q,default):
 if not a:return default
 a=sorted(a);return a[min(len(a)-1,int((len(a)-1)*q))]
profiles=[]
for path in sorted((root/'scripts/telemetry-source').glob('*.json')):
 p=json.loads(path.read_text());raw=sorted(p['data'],key=lambda r:r['date']);start=stamp(p['lap']['date_start']);end=start+p['lap']['lap_duration'];a=[r for r in raw if start<=stamp(r['date'])<=end]
 assert len(a)>200
 decel=[];delays=[];ramps=[];brake_end=None;power_start=None;dist=0;trace=[]
 for i,r in enumerate(a):
  t=stamp(r['date']);speed=r['speed']/3.6;brake=r['brake']>=50;throttle=min(100,r['throttle'])
  if i:
   prev=a[i-1];dt=t-stamp(prev['date']);dv=(prev['speed']-r['speed'])/3.6
   if 0<dt<1:
    dist+=dt*(speed+prev['speed']/3.6)/2
    if (brake or prev['brake']>=50) and prev['speed']>90 and 2<dv/dt<65:decel.append(dv/dt)
   if prev['brake']>=50 and not brake:brake_end=t;power_start=None
  if brake:brake_end=power_start=None
  if brake_end is not None and throttle>=20 and power_start is None:power_start=t;delays.append(t-brake_end)
  if power_start is not None and throttle>=90:ramps.append(t-power_start);power_start=brake_end=None
  trace.append([dist,r['speed'],throttle,100 if brake else 0])
 for r in trace:r[0]=round(r[0]/max(dist,1),5)
 dec=percentile(decel,.8,30);delay=min(.65,max(.05,percentile(delays,.5,.15)));ramp=min(.8,max(.12,percentile(ramps,.5,.3)))
 profile={'circuit':p['circuit'],'driver':{1:'Max Verstappen',44:'Lewis Hamilton',16:'Charles Leclerc',4:'Lando Norris',11:'Sergio Perez',14:'Fernando Alonso',23:'Alexander Albon',55:'Carlos Sainz',63:'George Russell',81:'Oscar Piastri'}[p['driver']],'driverNumber':p['driver'],'session':p['session']['session_key'],'lap':p['lap']['lap_number'],'lapSeconds':p['lap']['lap_duration'],'samples':len(a),'source':p['source'],'brakingDecel':round(dec,3),'brakeStrength':round(min(1.16,max(.94,dec/33)),4),'throttleDelay':round(delay,3),'throttleRamp':round(ramp,3),'trace':trace}
 profiles.append(profile)
assert len(profiles)==40
(root/'dist/telemetry-profiles.mjs').write_text('// Derived from 40 real 2023 OpenF1 qualifying laps. See TELEMETRY.md.\nexport const telemetryProfiles='+json.dumps(profiles,separators=(',',':'))+';\n')
print(json.dumps([{k:v for k,v in p.items() if k not in ['trace','source']} for p in profiles],indent=2))
