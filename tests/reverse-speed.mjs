import assert from 'node:assert/strict';
import {RaceSim} from '../dist/race.mjs';
import {buildTrack,preset,cars} from '../dist/track.mjs';
import {drivingInput} from '../dist/controls.mjs';
import {stepReverse,REVERSE_LIMIT} from '../dist/reverse.mjs';
import {stepPowertrain} from '../dist/powertrain.mjs';
import {liftAtCrest} from '../dist/vehicle-flight.mjs';
const track=buildTrack({...preset('speed'),points:preset('speed').points.map(p=>({...p,h:10}))});
const opts={count:0,laps:3,difficulty:.9,car:'formula',steering:'super',damage:false};
const key=(...k)=>drivingInput(new Set(k));
for(const dt of [1/30,1/60,1/120]){
 const sim=new RaceSim(track,opts),v=sim.player,start={x:v.x,z:v.z,heading:v.heading};
 for(let i=0;i<.25/dt;i++)sim.step(dt,key('KeyS'));assert.equal(v.speed,0,'Stationary delay before reverse');
 for(let i=0;i<1.2/dt;i++)sim.step(dt,key('KeyS'));assert(v.speed<-3);assert.equal(v.gear,'R');assert((v.x-start.x)*Math.sin(start.heading)+(v.z-start.z)*Math.cos(start.heading)<-2,'Moves backwards');assert.equal(v.lap,0);assert.equal(v.gates,0);assert(v.speed>=-REVERSE_LIMIT);
 const heading=v.heading;sim.step(dt,key('KeyS','KeyA'));assert(v.heading<heading,'Rearward motion reverses yaw sign');
 for(let i=0;i<2/dt;i++)sim.step(dt,key('KeyW'));assert(v.speed>0&&!v.reverseSelected);assert.notEqual(v.gear,'R');
 v.speed=30;v.reverseSelected=false;for(let i=0;i<.4/dt;i++)sim.step(dt,key('KeyS'));assert(v.speed>=0,'Braking at speed never instantly selects reverse');
 sim.recover();for(let i=0;i<1/dt;i++)sim.step(dt,key('Space'));assert.equal(v.speed,0);assert(!v.reverseSelected,'Space never engages reverse');
 for(let i=0;i<1/dt;i++)sim.step(dt,key('KeyW','KeyS'));assert(v.speed>=0,'Opposing inputs cannot select reverse');
 sim.recover();assert(!v.reverseSelected&&v.reverseHold===0);
}
for(const [type,max,accel] of [['formula',408,22.95],['hypercar',390,18.225],['gt3',342,13.5]]){
 assert.equal(cars[type].max*3.6,max);assert.equal(cars[type].accel,accel);
 const sim=new RaceSim(track,{...opts,car:type,count:1}),v=sim.player;assert.equal(sim.vehicles[1].spec.max,v.spec.max);assert.equal(sim.vehicles[1].spec.accel,v.spec.accel);
 for(let i=0;i<600;i++)stepReverse(v,1/60,key('KeyS'),v.spec);assert(v.speed>=-REVERSE_LIMIT&&v.speed<-10);stepPowertrain(v,1/60);assert.equal(v.gear,'R');assert(v.rpm>0);
 v.retired=true;const pos=[v.x,v.y,v.z];sim.step(1/60,key('KeyS'));assert.equal(v.speed,0);assert.deepEqual([v.x,v.y,v.z],pos);
}
// More eligible crests at equal speed, without random flat-road launches.
const nord=buildTrack(preset('nordschleife'));let old=0,now=0;
for(const setup of ['speed','balance','downforce'])for(const speed of [60,75,90,105]){const sim=new RaceSim(nord,{...opts,setup}),v=sim.player;for(const q of nord.samples){v.s=q.s;v.speed=speed;v.grounded=true;v.flightCooldown=0;v.heading=v.velocityHeading=v.roadHeading=Math.atan2(q.tangent.x,q.tangent.z);const df=speed*speed*.0006*v.spec.downforce;if(9.81+df+speed*speed*q.verticalCurvature<-.35)old++;if(liftAtCrest(sim,v,1/60))now++;}}
assert(now>old*1.3);const flat=new RaceSim(track,opts);flat.player.speed=120;assert(!liftAtCrest(flat,flat.player,1/60));console.log({oldEligibleCrests:old,newEligibleCrests:now});
console.log('Reverse transition/yaw/gear/Space/DNF, shared speed+acceleration and increased crest takeoff checks passed.');
