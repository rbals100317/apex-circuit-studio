"""Extend the retained 2023 qualifying sample with seven additional drivers."""
import urllib.request,urllib.parse,json,pathlib,datetime,time
root=pathlib.Path(__file__).resolve().parents[1];out=root/'scripts/telemetry-source'
names={4:'Lando Norris',11:'Sergio Perez',14:'Fernando Alonso',23:'Alexander Albon',55:'Carlos Sainz',63:'George Russell',81:'Oscar Piastri'}
def get(endpoint,params):
 url='https://api.openf1.org/v1/'+endpoint+'?'+urllib.parse.urlencode(params)
 for attempt in range(4):
  try:
   with urllib.request.urlopen(url,timeout=30) as r:return json.load(r),url
  except Exception:
   if attempt==3:raise
   time.sleep(2+attempt*2)
for circuit in ['monza','silverstone','singapore','yas']:
 original=json.loads((out/f'{circuit}-1.json').read_text());session=original['session'];key=session['session_key']
 for driver,name in names.items():
  path=out/f'{circuit}-{driver}.json'
  if path.exists():continue
  try:
   laps,_=get('laps',{'session_key':key,'driver_number':driver});valid=[r for r in laps if r.get('lap_duration') and r.get('date_start') and not r.get('is_pit_out_lap')];lap=min(valid,key=lambda r:r['lap_duration'])
   start=datetime.datetime.fromisoformat(lap['date_start']);end=start+datetime.timedelta(seconds=lap['lap_duration'])
   data,url=get('car_data',{'session_key':key,'driver_number':driver,'date>':start.strftime('%Y-%m-%dT%H:%M:%S'),'date<':(end+datetime.timedelta(seconds=1)).strftime('%Y-%m-%dT%H:%M:%S')})
   assert len(data)>200
   payload={'circuit':circuit,'session':session,'driver':driver,'driverName':name,'lap':lap,'source':url,'data':data};path.write_text(json.dumps(payload));print(circuit,name,len(data),flush=True);time.sleep(.3)
  except Exception as e:print('FAILED',circuit,name,str(e),flush=True)
