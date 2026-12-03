import assert from 'node:assert/strict';
import {preset,sanitize,buildTrack,cars,cornerSpeed} from '../dist/track.mjs';
import {RaceSim} from '../dist/race.mjs';
for(const name of ['alpine','speed','coastal']){const t=buildTrack(preset(name));assert(t.length>1000);assert(!t.crosses,name+' default must not cross');assert(t.at(0).p.distanceTo(t.at(t.length).p)<.001);assert(t.maxH>t.minH);assert(t.samples.every(s=>Number.isFinite(s.curvature)));console.log(name,Math.round(t.length)+'m',t.maxGrade.toFixed(1)+'% max grade');}
assert.throws(()=>sanitize({points:[]}));assert.throws(()=>sanitize({points:Array.from({length:4},()=>({x:0,z:0,h:0}))}));
const d=preset('alpine'),t=buildTrack(d),sim=new RaceSim(t,{car:'formula',count:6,difficulty:.9,laps:1,mixed:true});
for(let i=0;i<60*240;i++)sim.step(1/60,{});
assert(sim.vehicles.slice(1).every(v=>v.finished),'all AI must finish');assert(sim.player.lap===0,'stationary player cannot gain laps');assert(sim.vehicles.every(v=>Number.isFinite(v.x)&&Number.isFinite(v.y)&&Number.isFinite(v.z)));console.log('AI complete:',sim.vehicles.slice(1).map(v=>[v.type,v.finishTime.toFixed(1)]));
// Feed a steering controller into the same keyboard-driven player simulation.
const drive=new RaceSim(t,{car:'formula',count:0,difficulty:.9,laps:1,mixed:false});let off=0;
for(let i=0;i<60*240&&!drive.finished;i++){const p=drive.player,q=t.at(p.s+Math.max(9,p.speed*.55)),desired=Math.atan2(q.p.x-p.x,q.p.z-p.z),error=((desired-p.heading+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;const target=cornerSpeed(t,p.s,p.spec,.72);drive.step(1/60,{throttle:p.speed<target,brake:p.speed>target+1,left:error>.015,right:error<-.015});if(p.offroad)off++;}
console.log('player drive:',{finished:drive.finished,lap:drive.player.lap,time:drive.time,gates:drive.player.gates,offroadFrames:off});assert(drive.finished,'keyboard physics must support a complete lap');assert(drive.player.gates===32);
const cut=new RaceSim(t,{car:'formula',count:0,difficulty:.9,laps:1,mixed:false});const finish=t.at(t.length-1);cut.player.x=finish.p.x;cut.player.z=finish.p.z;cut.player.heading=Math.atan2(finish.tangent.x,finish.tangent.z);cut.player.speed=30;for(let i=0;i<60;i++)cut.step(1/60,{throttle:true});assert(cut.player.lap===0,'teleporting to finish cannot complete a lap');cut.recover();assert(cut.player.speed===0);
console.log('Simulation checks passed');
