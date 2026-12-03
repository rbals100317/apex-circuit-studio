import {performance} from 'node:perf_hooks';
import {buildTrack,preset} from '../dist/track.mjs';
import {SampleIndex} from '../dist/sample-index.mjs';
const t=buildTrack(preset('alpine')),index=new SampleIndex(t.samples),points=Array.from({length:20000},(_,i)=>{const q=t.at((i*.618%1)*t.length),lane=Math.sin(i*.77)*20;return {x:q.p.x+q.normal.x*lane,z:q.p.z+q.normal.z*lane};});
function linear(x,z){let bi=0,bd=Infinity;for(let i=0;i<t.samples.length;i++){const p=t.samples[i].p,d=(p.x-x)**2+(p.z-z)**2;if(d<bd){bd=d;bi=i;}}return bi;}
const measure=fn=>{const results=[];let checksum=0;for(let round=0;round<6;round++){const start=performance.now();for(const p of points)checksum+=fn(p.x,p.z);if(round)results.push(performance.now()-start);}return {medianMs:results.sort((a,b)=>a-b)[2],checksum};};
console.log(JSON.stringify({workload:'20000 road-adjacent nearest-sample queries; no rendering',linear:measure(linear),indexed:measure((x,z)=>index.nearest(x,z))}));
