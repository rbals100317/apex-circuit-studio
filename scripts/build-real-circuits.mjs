import fs from 'node:fs';
import {elevations} from './elevation-profiles.mjs';
import {buildTrack} from '../dist/track.mjs';
const traces=JSON.parse(fs.readFileSync(new URL('./circuit-traces.json',import.meta.url),'utf8')),result={};
for(const [id,c] of Object.entries(traces)){
 const xs=c.pixels.map(p=>p[0]),zs=c.pixels.map(p=>p[1]),cx=(Math.min(...xs)+Math.max(...xs))/2,cz=(Math.min(...zs)+Math.max(...zs))/2;
 const heights=elevations(id,c.pixels);let points=c.pixels.map(([x,z],i)=>({x:x-cx,z:z-cz,h:heights[i]}));
 for(let i=0;i<6;i++){const t=buildTrack({points,width:c.width,scale:1}),factor=c.length/t.length;points=points.map(p=>({...p,x:p.x*factor,z:p.z*factor}));}
 result[id]={name:c.name,environment:c.environment,width:c.width,referenceLength:c.length,points:points.map(p=>[+p.x.toFixed(5),+p.z.toFixed(5),+p.h.toFixed(5)])};
 console.log(id,buildTrack({points,width:c.width,scale:1}).length,points.length);
}
fs.writeFileSync(new URL('../dist/real-circuits.mjs',import.meta.url),'// Traced from user-supplied circuit maps; official 3D lap-length scale.\n// Approximate reference-informed elevation; no laser scan or surveyed banking/pits. See CIRCUITS.md.\nexport const realPresets='+JSON.stringify(result)+';\n');
