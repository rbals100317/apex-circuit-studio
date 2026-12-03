import assert from 'node:assert/strict';
import {buildTrack,preset,mod} from '../dist/track.mjs';
import {RaceSim} from '../dist/race.mjs';
import {bayIndex,pitPlan,PIT_TIMING} from '../dist/pit-stop.mjs';
const opts={car:'formula',count:0,difficulty:.9,laps:30,weather:'clear',compound:'medium'};
let runs=0,maxTotal=0,maxStep=0,maxVelocity=0;
for(const name of ['alpine','speed','coastal'])for(const reverse of [false,true])for(const dt of [1/30,1/60,1/120])for(const work of ['tyres','repair','auto']){
 const data=preset(name);if(reverse)data.points.reverse();const t=buildTrack(data),s=new RaceSim(t,opts),v=s.player,p=t.pit,q=p.atDistance(0);
 Object.assign(v,{x:q.p.x,y:q.p.y,z:q.p.z,s:q.s,lastS:q.s,progress:q.unwrappedS,heading:Math.atan2(q.tangent.x,q.tangent.z),speed:runs%2?0:100/3.6,pitWork:work,repairRequested:true});v.velocityHeading=v.heading;
 v.damage.front=.65;v.damage.engine=.3;v.components.suspensionFL=.7;v.detached.frontWing=true;v.tyres.FL.wear=.9;s.setPitCompound('hard');
 assert(s.enterPit(v));assert.equal(s.setPitWork('tyres'),false);assert.equal(s.setPitCompound('soft'),false);assert(s.requestPit(),'Cannot cancel accepted automatic pit');const target=v.pitVisit.total;let seenService=false,elapsed=0;
 for(let i=0;i<45/dt&&v.pitVisit;i++){const old=[v.x,v.y,v.z];s.step(dt,{throttle:true,left:true});elapsed+=dt;seenService||=v.pitState==='service';const move=Math.hypot(v.x-old[0],v.y-old[1],v.z-old[2]);maxStep=Math.max(maxStep,move);maxVelocity=Math.max(maxVelocity,move/dt);assert(v.speed<=100/3.6+.001);assert(!v.retired);}
 assert(seenService);assert(v.serviceDuration>=PIT_TIMING.minService);assert(!v.pitVisit);assert.equal(s.pitBays.size,0);assert(Math.abs(elapsed-target)<dt+.0001);assert(Math.abs(v.lastPitDuration-target)<1e-6);assert(work==='tyres'?elapsed>=17-1e-6&&elapsed<=18:elapsed<=30.04);maxTotal=Math.max(maxTotal,elapsed);assert(v.tyres.FL.wear<.002&&v.tyres.FL.compound==='hard');
 if(work==='tyres'){assert.equal(v.damage.front,.65);assert.equal(v.components.suspensionFL,.7);assert(v.detached.frontWing);}else{assert.equal(v.damage.front,0);assert.equal(v.components.suspensionFL,0);assert(!v.detached.frontWing);}
 const exit=p.atDistance(p.length);assert(Math.hypot(v.x-exit.p.x,v.z-exit.p.z)<1e-5);const previousProgress=v.progress;s.step(dt,{throttle:true});assert(Math.abs(v.progress-previousProgress)<2,'No progress jump on player handback');runs++;
}
// Reservations are per bay, never a shared global queue after crossing pit entry.
const s=new RaceSim(buildTrack(preset('speed')),{...opts,count:39,mode:'control'}),pit=s.track.pit;
let accepted=0;for(const v of s.vehicles){const q=pit.atDistance(0);Object.assign(v,{x:q.p.x,y:q.p.y,z:q.p.z,s:q.s,lastS:q.s,progress:q.unwrappedS,speed:12,pitWork:'tyres',repairRequested:true});if(s.enterPit(v))accepted++;}
assert(accepted>1);assert.equal(accepted,pit.bays.length);assert.equal(new Set([...s.pitBays.values()]).size,accepted);assert.equal(s.pitBays.get(bayIndex(pit,0)),0);
const active=s.vehicles.filter(v=>v.pitVisit);for(let i=0;i<18*60;i++)for(const v of active)if(v.pitVisit)s.pitAuto(v,1/60);
assert(active.every(v=>Math.abs(v.lastPitDuration-PIT_TIMING.tyres)<1e-6));assert.equal(s.pitBays.size,0);
// Red flag freezes the whole transit. DNF cannot be fixed by pit/recovery.
const frozen=new RaceSim(s.track,{...opts,mode:'control'}),v=frozen.player;v.pitWork='tyres';frozen.enterPit(v);const time=v.pitVisit.elapsed;frozen.direction.flag='red';frozen.step(10);assert.equal(v.pitVisit.elapsed,time);frozen.direction.flag='green';for(const k in v.damage)v.damage[k]=1;frozen.step(1/60);assert(v.retired);assert.equal(v.pitVisit,null);assert.equal(frozen.pitBays.size,0);assert.equal(frozen.enterPit(v),false);assert.equal(frozen.beginService(v),false);
// Small / enlarged custom circuits retain the transit bound.
for(const scale of [.5,1,2])for(const width of [8,14,24]){const data=preset('coastal');data.scale=scale;data.width=width;const sim=new RaceSim(buildTrack(data),opts);sim.player.speed=0;sim.player.pitWork='tyres';assert(pitPlan(sim.track.pit,sim.player).total<=18);}
// Main circuits retain the shorter targets, including maximum repair severity.
for(const key of ['yas','monza','nordschleife','singapore','silverstone']){
 const main=new RaceSim(buildTrack(preset(key)),opts),car=main.player;car.pitWork='tyres';assert(Math.abs(pitPlan(main.track.pit,car).total-PIT_TIMING.tyres)<1e-6);
 car.pitWork='repair';car.components.gearbox=1;for(let i=0;i<20;i++)car.detached['part'+i]=true;assert.equal(pitPlan(main.track.pit,car).total,PIT_TIMING.repairMax);
}
console.log({runs,maxTotal,maxStep,maxVelocity,parallelBays:accepted});
