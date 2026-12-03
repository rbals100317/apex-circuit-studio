import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {RaceSim} from '../dist/race.mjs';
import {buildTrack,preset} from '../dist/track.mjs';
import {driverProfile,driverState,trafficEnvelope,updateDriverError,driverTargetSpeed} from '../dist/ai-drivers.mjs';
import {handling} from '../dist/damage.mjs';
const opts={car:'formula',count:39,mixed:true,laps:2,difficulty:1,steering:'super',seed:48121,wearRate:1,weather:'clear',setup:'balance'};
const profiles=Array.from({length:40},(_,i)=>driverProfile(i,48121));
assert(profiles.every(p=>p.reaction<=.09&&p.startReaction<=.45));
assert(new Set(profiles.map(p=>p.lineBias)).size===40);
assert(profiles.every(p=>driverState(p).brakingDecisions===0));
const sim=new RaceSim(buildTrack(preset('monza')),{...opts,count:1,mode:'control'});
assert.equal(sim.options.mode,'drive');assert.equal(sim.control,null);assert.equal(sim.player.name,'YOU');assert(sim.direction.automatic);assert.equal(sim.direction.history.length,0);
let v=sim.vehicles[1],o=sim.player;Object.assign(v,{s:100,lane:0,targetLane:3,speed:60});Object.assign(o,{s:125,lane:0,targetLane:0,speed:20});
assert(trafficEnvelope(sim,v,handling(v,sim.weather),1/60).speed<40,'Brake for slower traffic');
o.s=104;o.lane=3;assert(!trafficEnvelope(sim,v,handling(v,sim.weather),1/60).allowLaneStep(.04),'Do not cut into adjacent car');
o.s=50;o.lane=3;o.speed=60;assert(trafficEnvelope(sim,v,handling(v,sim.weather),1/60).allowLaneStep(.04),'Allow safe lane changes');
sim.time=600;updateDriverError(sim,v,false);assert.equal(v.ai.mistake,null);

// Crest prediction applies even with the low-downforce speed setup.
const crest=new RaceSim(buildTrack(preset('speed')),{...opts,count:0,setup:'speed'});const cv=crest.player;cv.speed=60;
const flat={...crest.track,scalarAt:(d,key)=>0,at:d=>({...originalTrack.at(d),curvature:0})};const originalTrack=crest.track;crest.track=flat;
const flatSpeed=driverTargetSpeed(crest,cv,handling(cv,crest.weather));crest.track={...flat,scalarAt:(d,key)=>key==='verticalCurvature'?-.004:0};
assert(driverTargetSpeed(crest,cv,handling(cv,crest.weather))<flatSpeed,'Predict unloading before takeoff');crest.track=originalTrack;

const html=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');assert(!/directorHUD|raceMode|incidentReview|director\.css/.test(html));
console.log('Rare mistakes, quicker distinct drivers, traffic braking, lane reservations and removed mode passed');
const results=[];
for(const key of ['monza','singapore','silverstone']){
 const s=new RaceSim(buildTrack(preset(key)),opts);s.movePlayer=s.moveAI;let impacts=0,spins=new Set(),flights=new Set(),causes={};
 // Harness drives the player with the same AI; production still uses WASD.
 for(let i=0;i<60*400&&!s.vehicles.every(v=>v.finished||v.retired);i++){
  s.finished=false;s.step(1/60);for(const e of s.events)if(e.kind==='impact'){impacts++;causes[e.cause]=(causes[e.cause]||0)+1;}s.events.length=0;
  for(const v of s.vehicles){assert(Number.isFinite(v.x)&&Number.isFinite(v.speed));if(v.spinActive)spins.add(v.id);if(v.grounded===false)flights.add(v.id);}
 }
 const r={key,time:+s.time.toFixed(2),impacts,causes,spins:spins.size,flights:flights.size,finished:s.vehicles.filter(v=>v.finished).length,dnf:s.vehicles.filter(v=>v.retired).length,mistakes:s.vehicles.reduce((n,v)=>n+v.ai.mistakes,0)};results.push(r);console.log(r);
 assert.equal(r.dnf,0,key+' no DNF in regression');assert.equal(r.spins,0);assert.equal(r.finished,40,key+' all forty finish');assert(r.impacts<=6,key+' rare contact');
}
console.log('Three circuits / 40 cars / two laps / damage ON, mistakes ON:',JSON.stringify(results));
// Wet tyres and the high-speed/low-downforce setup remain controllable.
for(const [key,weather,setup] of [['yas','rain','balance'],['nordschleife','clear','speed']]){
 const s=new RaceSim(buildTrack(preset(key)),{...opts,count:7,laps:1,seed:64,weather,setup});s.movePlayer=s.moveAI;const spins=new Set(),flights=new Set();
 for(let i=0;i<60*600&&!s.vehicles.every(v=>v.finished||v.retired);i++){s.finished=false;s.step(1/60);s.events.length=0;for(const v of s.vehicles){if(v.spinActive)spins.add(v.id);if(v.grounded===false)flights.add(v.id);}}
 assert.equal(s.vehicles.filter(v=>v.finished).length,8);assert.equal(spins.size,0);assert.equal(flights.size,0);console.log(key,weather,setup,'8 finishers / no spin or flight');
}
