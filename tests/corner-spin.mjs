import assert from 'node:assert/strict';
import {detectCornerSpin,integrateCornerSpin,resetSpin} from '../dist/corner-spin.mjs';
import {RaceSim} from '../dist/race.mjs';
import {buildTrack,preset} from '../dist/track.mjs';
const vehicle=()=>({type:'gt3',spec:{downforce:1},speed:60,heading:0,velocityHeading:0,x:0,z:0,throttle:1,brakeInput:0,damage:{rear:0},tyres:{RL:{wear:0},RR:{wear:0}}});
function trigger(dt,{speed=60,wet=0,wear=0,yaw=1,disabled=false,df=1}={}){const v=vehicle();v.speed=speed;v.spec.downforce=df;v.tyres.RL.wear=v.tyres.RR.wear=wear;let t=0;for(;t<4;t+=dt)if(detectCornerSpin(v,dt,yaw,60,{wet,disabled}))return {v,t};return {v,t:Infinity};}
const times=[];
for(const dt of [1/30,1/60,1/120]){
 const {v,t}=trigger(dt);assert(v.spinActive&&t<1.5);times.push(t);
 let turn=0;for(let i=0;i<3/dt;i++){integrateCornerSpin(v,dt,{throttle:1});turn=Math.max(turn,v.heading);}assert(turn>Math.PI,'Uncorrected rotation exceeds 180 degrees');assert(v.z>20,'Momentum carries car across ground');assert(v.slip>.5);assert(v.speed<60);
 const caught=trigger(dt).v;for(let i=0;i<1/dt&&caught.spinActive;i++)integrateCornerSpin(caught,dt,{steer:-1,brake:.3});assert(!caught.spinActive,'Early countersteer and lift catch the slide');assert(caught.heading<.6);assert(caught.speed>30);
 assert(!trigger(dt,{speed:12}).v.spinActive);assert(!trigger(dt,{speed:-12}).v.spinActive);assert(!trigger(dt,{yaw:0}).v.spinActive);assert(!trigger(dt,{yaw:.5}).v.spinActive);assert(!trigger(dt,{disabled:true}).v.spinActive);
 const tap=vehicle();for(let t=0;t<.15;t+=dt)detectCornerSpin(tap,dt,1,60);for(let t=0;t<1;t+=dt)detectCornerSpin(tap,dt,0,60);assert(!tap.spinActive);assert.equal(tap.spinLoad,0);
}
assert(Math.max(...times)-Math.min(...times)<.06,'Frame-rate independent trigger');
assert(trigger(1/120,{wet:.8}).t<trigger(1/120).t);assert(trigger(1/120,{wear:.8}).t<trigger(1/120).t);assert(trigger(1/120,{df:1.75}).t>trigger(1/120,{df:.42}).t);
// Real RaceSim dispatch, position/timing updates, reset, pit immunity and AI recovery.
const data=preset('speed');data.points=data.points.map(p=>({...p,h:10}));const track=buildTrack(data);
const options={car:'gt3',steering:'super',difficulty:.9,count:1,laps:3,damage:false};
function place(sim,v,s=track.length*.4){const q=track.at(s);Object.assign(v,{s,lastS:s,progress:s,x:q.p.x,z:q.p.z,y:q.p.y,heading:Math.atan2(q.tangent.x,q.tangent.z),velocityHeading:Math.atan2(q.tangent.x,q.tangent.z),speed:60,lane:0,pitState:'track'});}
const driven=new RaceSim(track,options);place(driven,driven.player);let triggered=false;for(let i=0;i<120;i++){driven.step(1/60,{throttle:true,left:true});if(driven.player.spinActive){triggered=true;break;}}assert(triggered,'Aggressive real player input triggers spin before leaving the road');
const sim=new RaceSim(track,options),v=sim.player;place(sim,v);v.spinActive=true;v.spinRate=2;v.spinTime=0;const before={x:v.x,z:v.z,heading:v.heading};for(let i=0;i<20;i++)sim.step(1/60,{throttle:true});assert(Math.abs(v.heading-before.heading)>.3);assert(Math.hypot(v.x-before.x,v.z-before.z)>5);assert(v.spinActive);sim.recover();assert(!v.spinActive&&v.spinRate===0);
const aiTest=new RaceSim(track,options),racer=aiTest.vehicles[1];const bend=track.samples.reduce((a,b)=>b.curvature>a.curvature?b:a);place(aiTest,racer,bend.s);aiTest.time=5;racer.throttle=1;racer.speed=80;racer.targetSpeed=90;racer.aiTimer=10;let aiTriggered=false;for(let i=0;i<60;i++){aiTest.moveAI(racer,1/60);if(racer.spinActive){aiTriggered=true;break;}}assert(aiTriggered,'AI exceeding corner traction triggers physical spin');
const ai=sim.vehicles[1];place(sim,ai);ai.spinActive=true;ai.spinRate=2;ai.spinTime=0;for(let i=0;i<12*60;i++)sim.step(1/60,{});assert(!ai.spinActive&&!ai.spinRejoin,'AI brakes, turns back and rejoins');assert(Number.isFinite(ai.x)&&Number.isFinite(ai.z));
resetSpin(v);v.spinActive=true;v.spinRate=2;v.retired=true;const pos=[v.x,v.z];sim.step(1/60);assert.equal(v.speed,0);assert.deepEqual([v.x,v.z],pos);assert(!v.spinActive);
console.log({triggerTimes:times,wetTrigger:trigger(1/120,{wet:.8}).t,dryTrigger:trigger(1/120).t});console.log('Corner spin, momentum, countersteer, grip modifiers, exclusions, recovery and AI rejoin passed');
