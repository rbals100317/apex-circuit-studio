import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {execFileSync} from 'node:child_process';
import {buildTrack,preset,cars,cornerSpeed} from '../dist/track.mjs';
import {RaceSim} from '../dist/race.mjs';
import {tuneVehicle,downforceAcceleration} from '../dist/vehicle-setup.mjs';
import {liftAtCrest,launchVehicle,stepFlight} from '../dist/vehicle-flight.mjs';
import {condition,reportableImpact} from '../dist/damage.mjs';
import {RaceControl,sampleReplay} from '../dist/race-control.mjs';
import {migrateCircuit} from '../dist/circuit-migration.mjs';
import {radioAnswer} from '../dist/team-radio.mjs';
const opts={car:'formula',count:0,difficulty:.9,laps:3,weather:'clear',steering:'super',seed:7391};
for(const [id,range,length] of [['yas',10.7,5281],['monza',12.8,5793],['nordschleife',300,20832]]){
 const d=preset(id),t=buildTrack(d);assert(Math.abs(t.maxH-t.minH-range)<.03);assert(Math.abs(t.length-length)<.01);assert(t.maxGrade<21);assert(t.at(.001).p.distanceTo(t.at(t.length-.001).p)<.003);assert(Math.abs(t.at(.001).tangent.y-t.at(t.length-.001).tangent.y)<.00001);
 for(let i=0;i<d.points.length;i++){const p=d.points[i],q=t.at(t.pointS[i]).p;assert(Math.hypot(p.x-q.x,p.h-q.y,p.z-q.z)<.35,'Arc lookup preserves the editor handle position');}
 console.log(id,{elevation:t.maxH-t.minH,grade:t.maxGrade,length:t.length});
}
const old=execFileSync('git',['show','e46a7a47b84aa8d7444a66cf66372c1eb724b21b:dist/real-circuits.mjs'],{encoding:'utf8'}),legacy=JSON.parse(old.split('export const realPresets=')[1].trim().replace(/;$/,''));
for(const [id,c] of Object.entries(legacy)){const d={...preset(id),points:c.points.map(([x,z,h])=>({x,z,h}))};assert.deepEqual(migrateCircuit(d).points,preset(id).points);d.points[0].x+=1;assert.equal(migrateCircuit(d),d,'User edits are preserved');}
const nord=buildTrack(preset('nordschleife')),crest=nord.samples.reduce((a,b)=>a.verticalCurvature<b.verticalCurvature?a:b);
function crestCar(setup,speed){const sim=new RaceSim(nord,{...opts,setup}),v=sim.player;Object.assign(v,{s:crest.s,x:crest.p.x,y:crest.p.y,z:crest.p.z,speed,heading:Math.atan2(crest.tangent.x,crest.tangent.z),pitch:Math.asin(crest.tangent.y)});v.velocityHeading=v.heading;return {sim,v};}
const fast=crestCar('speed',90),stable=crestCar('downforce',90),slow=crestCar('speed',30);assert(liftAtCrest(fast.sim,fast.v,1/60));assert(!liftAtCrest(stable.sim,stable.v,1/60));assert(!liftAtCrest(slow.sim,slow.v,1/60));assert(downforceAcceleration(stable.v)>downforceAcceleration(fast.v)*4);
for(const car of Object.values(cars)){const a=tuneVehicle(car,'speed'),b=tuneVehicle(car,'balance'),c=tuneVehicle(car,'downforce');assert(a.max>b.max&&b.max>c.max);assert(a.grip<b.grip&&b.grip<c.grip);assert(a.drag<b.drag&&b.drag<c.drag);}
const flat=buildTrack({...preset('speed'),points:preset('speed').points.map(p=>({...p,h:10}))});
function flight(dt,setup='speed',pitch=.12,damage=true){const sim=new RaceSim(flat,{...opts,setup,damage}),v=sim.player;v.speed=95;v.pitch=pitch;assert(launchVehicle(v,3));let peak=0,height=0,elapsed=0;while(!v.grounded&&elapsed<20){stepFlight(sim,v,dt);elapsed+=dt;peak=Math.max(peak,Math.abs(v.pitch));height=Math.max(height,v.airHeight);assert([v.x,v.y,v.z,v.pitch,v.bodyRoll||0].every(Number.isFinite));}assert(v.grounded);return {sim,v,peak,height,elapsed};}
const f=flight(1/60);assert(f.peak>Math.PI*2,'High speed blowover completes a rotation');assert(f.height>5);assert(condition(f.v)<92);assert(f.sim.events.some(e=>reportableImpact(e)&&['rollover','landing'].includes(e.cause)));assert(f.sim.debris.items.length>0,'Hard landing scatters physical parts');
const f30=flight(1/30),f120=flight(1/120);assert(Math.abs(f30.elapsed-f120.elapsed)<.05);assert(Math.abs(f30.height-f120.height)<.1);assert(Math.abs(f30.peak-f120.peak)<.15);
const hop=flight(1/60,'downforce',.03);assert(hop.height<f.height&&hop.peak<f.peak);assert(!hop.v.overturned);
f.sim.recover();assert(f.v.grounded&&!f.v.overturned&&f.v.bodyRoll===0&&f.v.vy===0);assert(!launchVehicle({...f.v,retired:true},5));
assert(radioAnswer(stable.sim,stable.v,'7').text.includes('다운포스'));
const control=new RaceSim(flat,{...opts,mode:'control',setup:'speed'}),cv=control.player;cv.pitch=4;cv.bodyRoll=2;cv.grounded=false;cv.airHeight=8;control.time=1;assert.equal(control.control,null,'Director mode remains removed');const recorder=new RaceControl(control);recorder.capture(true);const frames=recorder.history;assert.equal(frames.at(-1).vehicles[0].bodyRoll,2);assert.equal(sampleReplay(frames,control.time).vehicles[0].grounded,false);control.direction.issue('red');const frozen=JSON.stringify(control.vehicles);control.step(1/60);assert.equal(JSON.stringify(control.vehicles),frozen);
// The hot corner look-ahead no longer allocates Vector3s via track.at.
let calls=0;const at=nord.at;nord.at=(...args)=>{calls++;return at(...args);};let sum=0;const begin=performance.now();for(let i=0;i<20000;i++)sum+=cornerSpeed(nord,i*1.3,tuneVehicle(cars.formula));const ms=performance.now()-begin;assert.equal(calls,0);assert(Number.isFinite(sum));
// Remote off-road queries bypass the entire pit segment scan, but pit queries work.
let pitCalls=0;const pn=nord.pit.nearest;nord.pit.nearest=(...args)=>{pitCalls++;return pn(...args);};nord.surfaceAt(nord.bounds.max.x+1000,nord.bounds.max.z+1000);assert.equal(pitCalls,0);const box=nord.pit.box;nord.surfaceAt(box.p.x,box.p.z);assert(pitCalls>0);
console.log({flight:{seconds:f.elapsed,maxHeight:f.height,rotations:f.peak/(Math.PI*2),condition:condition(f.v)},cornerQueries20000Ms:ms,cornerVectorAllocations:0});
console.log('Elevation/seam/distance, migration, setups, actual crest lift, blowover/landing damage/debris, dt stability, recovery, replay/red freeze and hot-path checks passed');
