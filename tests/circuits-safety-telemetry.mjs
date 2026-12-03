import assert from 'node:assert/strict';
import * as T from '../dist/three.module.js';
import {World} from '../dist/world.mjs';
import {buildTrack,preset,sanitize} from '../dist/track.mjs';
import {RaceSim} from '../dist/race.mjs';
import {barrierOffset} from '../dist/guardrails.mjs';
import {telemetryProfiles} from '../dist/telemetry-profiles.mjs';
import {migrateCircuit} from '../dist/circuit-migration.mjs';
const lengths={yas:5281,monza:5793,nordschleife:20832,singapore:4940,silverstone:5891};
for(const [key,length] of Object.entries(lengths)){
 const data=preset(key),t=buildTrack(sanitize(data));assert(Math.abs(t.length-length)<.02);assert(!t.crosses);assert(t.maxWidth-t.minWidth>1);assert.equal(t.circuitKey,key);
 // Build the actual renderer's road mesh without creating a browser/WebGL context.
 const world={track:t,root:new T.Group()};World.prototype.ribbon.call(world,-t.width/2,t.width/2,0x555555,.03);const pos=world.root.children[0].geometry.attributes.position;
 for(let i=0;i<t.samples.length;i++){const q=t.samples[i],a=new T.Vector3().fromBufferAttribute(pos,i*2),b=new T.Vector3().fromBufferAttribute(pos,i*2+1);assert(Math.abs(Math.hypot(a.x-b.x,a.z-b.z)-q.width)<.002);assert(Math.abs((b.y-a.y)-Math.sin(q.bank)*q.width)<.002);}
 world.root.traverse(o=>{if(o.geometry){for(const n of o.geometry.attributes.position.array)assert(Number.isFinite(n));o.geometry.dispose();o.material.dispose();}});
 assert(t.pit.length<245);assert(Math.min(t.pit.box.s,t.length-t.pit.box.s)<25,'Pit beside start');
 for(const f of [.12,.4,.6,.85]){const q=t.at(t.length*f),p=q.p.clone().addScaledVector(q.normal,q.width*.4),n=t.nearest(p.x,p.z);assert(Math.abs(n.width-q.width)<.1);assert(Math.abs(n.p.y-(q.p.y+Math.sin(q.bank)*q.width*.4))<.15);assert(barrierOffset(t,q.s,1)>q.width/2);}
 const legacy={...data};delete legacy.circuitKey;assert.equal(migrateCircuit(legacy).circuitKey,key);
 const sim=new RaceSim(t,{mode:'control',car:'formula',count:2,laps:1,difficulty:.9,damage:false,aiMistakes:false,autoSafety:false});assert(sim.vehicles.every(v=>v.driver.telemetrySamples>200));assert.equal(sim.player.driver.telemetryTransfer,key==='nordschleife');
 console.log(key,{length:t.length,width:[t.minWidth,t.maxWidth],height:t.maxH-t.minH});
}
assert.equal(telemetryProfiles.length,40);assert.equal(new Set(telemetryProfiles.map(p=>p.driver)).size,10);assert(telemetryProfiles.every(p=>p.trace.length===p.samples&&p.source.startsWith('https://api.openf1.org/')));
const track=buildTrack(preset('speed')),opts={mode:'drive',car:'formula',count:3,laps:20,difficulty:.9,damage:false,aiMistakes:false};
const make=extra=>new RaceSim(track,{...opts,...extra});
function tick(s,t){for(let i=0;i<Math.ceil(t*60);i++)s.step(1/60,{});}
// Normal drive remains under user control while the separate automatic director operates.
const s=make(),v=s.vehicles[1];assert.equal(s.control,null);v.retired=true;tick(s,.3);assert.equal(s.direction.flag,'yellow');assert(!s.direction.stopped);tick(s,2.3);assert.equal(s.direction.flag,'sc');assert(s.direction.safetyCar);assert.equal(s.direction.speedLimit(s.player),110/3.6);
const end=s.direction.autoEnd;tick(s,10);assert.equal(s.direction.flag,'sc');assert(!v.cleared);assert(s.time<end);tick(s,25);assert.equal(s.direction.flag,'green');assert(v.retired&&v.cleared,'DNF remains, physical wreck removed');assert.equal(s.debris.items.length,0);assert(!s.direction.safetyCar);
// Debris threshold only counts objects in the racing corridor, then extends SC for new incidents.
const d=make();const q=track.at(500);function fragments(n,lane=0){for(let i=0;i<n;i++)d.debris.spawn({vehicle:1,p:{x:q.p.x+q.normal.x*lane,y:q.p.y+.1,z:q.p.z+q.normal.z*lane},strength:1,detached:['fragment']});d.debris.update(0);}
fragments(7);tick(d,.3);assert.equal(d.direction.flag,'green');fragments(1);tick(d,.3);assert.equal(d.direction.flag,'yellow');tick(d,2.2);assert.equal(d.direction.flag,'sc');const firstEnd=d.direction.autoEnd;d.time=firstEnd-3;d.vehicles[2].retired=true;d.direction.hazardTick();assert(d.direction.autoEnd>firstEnd);d.direction.issue('green');assert(d.vehicles[2].cleared);assert.equal(d.debris.items.length,0);
const outside=make();outside.debris.items=[{id:99,onTrack:true,lane:99,s:100,radius:1}];outside.direction.hazardTick();assert.equal(outside.direction.flag,'green');
// Red flags defer new hazards until the race resumes, rather than marking them handled.
const red=make();red.direction.issue('red');red.vehicles[1].retired=true;red.direction.hazardTick();red.direction.issue('green');tick(red,.3);assert.equal(red.direction.flag,'yellow');tick(red,2.3);assert.equal(red.direction.flag,'sc');
const oldNord={...preset('nordschleife'),width:11};delete oldNord.circuitKey;assert.equal(migrateCircuit(oldNord).width,10);assert.equal(migrateCircuit({...oldNord,width:13}).width,13);
// Removed legacy mode is normalized to direct driving and cannot pause for review.
const legacy=make({mode:'control',damage:true});assert.equal(legacy.control,null);assert.equal(legacy.options.mode,'drive');assert(legacy.direction.automatic);assert.equal(legacy.direction.history.length,0);
console.log({telemetryLaps:telemetryProfiles.length,samples:telemetryProfiles.reduce((a,p)=>a+p.samples,0)});console.log('Circuit widths/elevation/pits, real telemetry, automatic flags/SC/cleanup/extension and legacy mode removal passed');
