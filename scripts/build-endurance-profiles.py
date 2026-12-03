"""Public WEC Spa 2024 lap/sector timing -> bounded pace/consistency traits.
Timing data cannot yield steering/brake/throttle input telemetry.
"""
import csv,json,pathlib,statistics,collections
root=pathlib.Path(__file__).resolve().parents[1];src=root/'scripts/endurance-source'
rows=[{k.strip():v for k,v in r.items() if k} for r in csv.DictReader((src/'analysis.csv').open(encoding='utf-8-sig'),delimiter=';')]
def seconds(v):
 try:
  t=0
  for n in v.replace("'",':').split(':'):t=t*60+float(n)
  return t
 except:return 0
group=collections.defaultdict(list);pit=set((r['NUMBER'],int(r['LAP_NUMBER'])) for r in rows if r['PIT_TIME'] or r['CROSSING_FINISH_LINE_IN_PIT'])
for r in rows:
 lap=int(r['LAP_NUMBER']);sec=seconds(r['LAP_TIME'])
 if r['CLASS']=='LMGT3' and r['MANUFACTURER'] not in ['Porsche','Lamborghini','BMW']:continue
 if r['CLASS'] not in ['HYPERCAR','LMGT3'] or r['FLAG_AT_FL']!='GF' or lap<2 or (r['NUMBER'],lap) in pit or (r['NUMBER'],lap-1) in pit or sec<100:continue
 group[(r['CLASS'],r['MANUFACTURER'],r['DRIVER_NAME'],r['NUMBER'])].append((sec,r))
profiles=[]
for (cls,make,name,car),a in sorted(group.items()):
 best=min(x[0] for x in a);clean=[(t,r) for t,r in a if t<=best*1.06]
 if len(clean)<5:continue
 ts=sorted(t for t,r in clean);median=statistics.median(ts);mad=statistics.median(abs(t-median) for t in ts)/median
 profiles.append({'class':cls,'manufacturer':make,'driver':name,'carNumber':car,'team':clean[0][1]['TEAM'],'circuit':'spa','samples':len(clean),'medianLap':round(median,3),'bestLap':round(best,3),'spread':round(mad,5),'sectors':[round(statistics.median(float(r['S'+str(i)+'_SECONDS']) for t,r in clean),3) for i in [1,2,3]],'topSpeed':max(float(r['TOP_SPEED'] or 0) for t,r in clean)})
for p in profiles:
 baseline=statistics.median(q['medianLap'] for q in profiles if q['class']==p['class']);p['paceScale']=round(max(.97,min(1.03,baseline/p['medianLap'])),4);p['errorIntervalScale']=round(max(.85,min(1.2,1.16-p['spread']*24)),4)
meta={'event':'2024 TotalEnergies 6 Hours of Spa-Francorchamps','source':(src/'analysis.csv.source').read_text(),'rawLaps':len(rows),'retainedLaps':sum(p['samples'] for p in profiles),'profiles':len(profiles),'kind':'lap-sector-timing'}
(root/'dist/endurance-profiles.mjs').write_text('// Public timing, not brake/throttle telemetry. See TELEMETRY.md.\nexport const enduranceMeta='+json.dumps(meta)+';\nexport const enduranceProfiles='+json.dumps(profiles,separators=(',',':'))+';\n')
print(meta);print(collections.Counter((p['class'],p['manufacturer']) for p in profiles))
