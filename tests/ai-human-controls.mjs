import assert from 'node:assert/strict';
import {driverProfile,driverState,driverThrottle,driverTargetSpeed,trafficEnvelope} from '../dist/ai-drivers.mjs';
import {driverLaneStep,driverPose} from '../dist/ai-motion.mjs';
import {buildTrack,preset,mod} from '../dist/track.mjs';
import {RaceSim} from '../dist/race.mjs';
const angle=(a,b)=>mod(a-b+Math.PI,Math.PI*2)-Math.PI;
for(const hz of [30,60,120]){
 const dt=1/hz,driver=driverProfile(1,37),v={ai:driverState(driver),driver,speed:50,targetSpeed:49,throttle:0,heading:Math.PI-.02,spec:{wheelbase:3.6},lane:0};
 const sim={time:5};let previous=0,peak=0;
 for(let i=0;i<hz;i++){driverThrottle(sim,v,dt);assert(Math.abs(v.brakeInput-previous)<=4.5*dt+1e-9);previous=v.brakeInput;peak=Math.max(peak,previous);}
 assert(peak>.2&&peak<.5,'Small overspeed uses partial pressure');
 v.targetSpeed=25;for(let i=0;i<hz;i++)driverThrottle(sim,v,dt);assert(v.brakeInput>.99,'Large overspeed can use full pressure');
 v.targetSpeed=60;for(let i=0;i<hz;i++){driverThrottle(sim,v,dt);assert(!(v.throttle>.01&&v.brakeInput>.015),'No simultaneous throttle and brake');}assert.equal(v.brakeInput,0);assert(v.throttle>.5);
 // Reversing a lane choice preserves bounded lateral acceleration.
 let priorVelocity=0,heading=v.heading,initialLane=0;
 for(let i=0;i<hz*4;i++){
  const step=driverLaneStep(v,dt,i<hz*2?3:-3);v.lane+=step;
  assert(Math.abs(v.ai.laneVelocity-priorVelocity)<=1.8*dt+1e-8);priorVelocity=v.ai.laneVelocity;
  driverPose(v,dt,-Math.PI+.02,step/dt);
  assert(Math.abs(angle(v.heading,heading))<=1.6*dt+1e-9,'Bounded body yaw across PI wrap');heading=v.heading;initialLane=Math.max(initialLane,v.lane);
 }assert(initialLane>1,'Smoothing still permits lane changes');
 // A sudden target-heading jump cannot become a 30–60 degree frame snap.
 const old=v.heading;driverPose(v,dt,v.heading+Math.PI/3,0);assert(Math.abs(angle(v.heading,old))<.055);
}
// A corner more than 200 m away is visible to the brake planner.
const p=driverProfile(2,7),v={driver:p,ai:driverState(p),s:0,speed:95,skill:1,spec:{},damage:{front:0,rear:0},type:'formula'};
const flat={length:2000,scalarAt:()=>0,at:()=>({curvature:0})},sim={track:flat,weather:{wetness:0}};
const spec={grip:70,brake:30,max:115},free=driverTargetSpeed(sim,v,spec);
sim.track={...flat,scalarAt:(s,key)=>key==='curvature'&&s>280&&s<320?.08:0};
assert(driverTargetSpeed(sim,v,spec)<free-5,'Early smooth braking begins before old lookahead window');
console.log('30/60/120 Hz: proportional pedals, slew/release, throttle separation, lane acceleration, wrapped yaw and long-range preview passed');
// Real circuit geometry: inspect every AI frame, not merely final lap times.
for(const key of ['monza','singapore']){
 const race=new RaceSim(buildTrack(preset(key)),{car:'formula',count:5,laps:1,difficulty:1,steering:'super',weather:'clear',setup:'balance',seed:98,aiMistakes:false,mechanicalFailures:false});race.movePlayer=race.moveAI;
 let maxHeading=0,maxPressureStep=0,maxDeceleration=0,partial=0,braking=0;
 for(let i=0;i<60*250&&!race.vehicles.every(v=>v.finished);i++){
  const before=race.vehicles.map(v=>({heading:v.heading,brake:Number(v.brakeInput)||0,pit:v.pitState,speed:v.speed}));race.finished=false;race.step(1/60);race.events.length=0;
  for(const v of race.vehicles){if(v.finished||v.retired||v.pitState!=='track'||before[v.id].pit!=='track'||v.spinActive||v.grounded===false)continue;
   maxDeceleration=Math.max(maxDeceleration,(before[v.id].speed-v.speed)*60);
   maxHeading=Math.max(maxHeading,Math.abs(angle(v.heading,before[v.id].heading)));
   maxPressureStep=Math.max(maxPressureStep,Math.abs((v.brakeInput||0)-before[v.id].brake));
   if(v.brakeInput>.02){braking++;if(v.brakeInput<.95)partial++;}
  }
 }
 assert.equal(race.vehicles.filter(v=>v.finished).length,6);assert(maxHeading<.03,'No abrupt normal-driving rotation');assert(maxPressureStep<=.075001);assert(maxDeceleration<36,'Normal driving respects the braking acceleration budget');assert(partial/braking>.4,'Sustained proportional braking, not binary pedal toggles');
 console.log({key,finished:6,maxHeadingDegrees:maxHeading*180/Math.PI,maxPressureStep,maxDeceleration,partialFraction:partial/braking,time:race.time});
}

// Rejoining after pit/spin/flight must not revive a stale body orientation.
const rejoin=new RaceSim(buildTrack(preset('monza')),{car:'formula',count:1,laps:2,difficulty:1,seed:1});rejoin.time=10;const returning=rejoin.vehicles[1];
returning.ai.bodyHeading=returning.heading+2;returning.ai.motionSuspended=true;const arrival=returning.heading;rejoin.moveAI(returning,1/60);assert(Math.abs(angle(returning.heading,arrival))<.03);assert(!returning.ai.motionSuspended);
console.log('Suspended motion state resets at the current pit/spin/flight return pose');

const lookout=new RaceSim(buildTrack(preset('monza')),{car:'formula',count:1,laps:1,difficulty:1});const fast=lookout.vehicles[1],slow=lookout.player;Object.assign(fast,{s:100,lane:0,targetLane:0,speed:110});Object.assign(slow,{s:360,lane:0,targetLane:0,speed:0});assert(trafficEnvelope(lookout,fast,{brake:30},1/60).speed<110,'Stopping-distance lookahead detects a distant stationary car');
console.log('High-speed traffic preview covers the physical stopping distance');
