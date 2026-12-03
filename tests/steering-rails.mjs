import assert from 'node:assert/strict';
import * as T from '../dist/three.module.js';
import {steerPlayer} from '../dist/steering.mjs';
import {handling,freshDamage} from '../dist/damage.mjs';
import {preset,buildTrack,cars,mod} from '../dist/track.mjs';
import {barrierOffset,barrierFrame,createGuardrails,barrierStyle} from '../dist/guardrails.mjs';
import {RaceSim} from '../dist/race.mjs';
function pulse(type,speed,mode,dt=1/120){const v={spec:cars[type],speed,steering:0,damage:freshDamage()};const spec=handling(v,'asphalt');let yaw=0,tail=0,peak=0;for(let i=0;i<Math.round(.6/dt);i++){const held=i<Math.round(.1/dt),r=steerPlayer(v,dt,{left:held},spec,spec.grip,mode);yaw+=r*dt;if(!held)tail+=r*dt;peak=Math.max(peak,Math.abs(r));}return {yaw,tail,peak,v};}
for(const type of Object.keys(cars)){
 const easy=pulse(type,60,'easy'),direct=pulse(type,60,'direct');
 assert(easy.yaw<direct.yaw*.45,'High-speed taps should be substantially less abrupt');assert(easy.tail<direct.tail*.3,'Release should stop unwanted turning promptly');assert(Math.abs(easy.v.steering)<.0001);
 const low={spec:cars[type],speed:5,steering:0,damage:freshDamage()},spec=handling(low,'asphalt');let rate;for(let i=0;i<120;i++)rate=steerPlayer(low,1/120,{left:true},spec,spec.grip);assert(low.wheelAngle>.55,'Low-speed parking/pit lock must improve');
 for(let i=0;i<12;i++)steerPlayer(low,1/120,{right:true},spec,spec.grip);assert(low.steering<0,'Countersteer must reverse without long input lag');
 const a=pulse(type,60,'easy',1/60),b=pulse(type,60,'easy',1/120);assert(Math.abs(a.yaw-b.yaw)<.002,'Input response remains consistent between 60 and 120 Hz');
 console.log(type,'100ms at 216km/h, heading change degrees',{easy:(easy.yaw*180/Math.PI).toFixed(2),direct:(direct.yaw*180/Math.PI).toFixed(2)});
 const damaged={spec:cars[type],speed:25,steering:0,damage:{...freshDamage(),left:.8}},effective=handling(damaged,'asphalt');assert(steerPlayer(damaged,1/60,{},effective,effective.grip)>0,'Damage-induced steering pull must remain');
}
for(const name of ['alpine','speed','coastal','reversed']){
 const data=preset(name==='reversed'?'coastal':name);if(name==='reversed')data.points.reverse();const track=buildTrack(data),rails=createGuardrails(track);
 assert.equal(rails.userData.kind,'race-circuit');assert(rails.userData.post>track.length/3);assert(rails.userData.absorber+rails.userData.tyreFace>0);assert(rails.children.some(m=>m.name==='High debris catch fence'));assert(!rails.children.some(m=>m.name==='W-beam'));
 for(const side of [-1,1]){
  assert(barrierFrame(track,0,side).p.distanceTo(barrierFrame(track,track.length,side).p)<1e-6);
  for(let s=0;s<track.length;s+=1.6){const a=barrierFrame(track,s,side),b=barrierFrame(track,s+.01,side);assert(a.p.distanceTo(b.p)<.1,'No breaks, including pit entry/exit');}
  for(const where of [track.pit.box.s,mod(track.pit.exit+80,track.length)]){
   const q=track.at(where),sim=new RaceSim(track,{car:'gt3',count:0,difficulty:1,laps:1}),v=sim.player,offset=barrierOffset(track,where,side);
   Object.assign(v,{x:q.p.x+q.normal.x*side*(offset-.1),z:q.p.z+q.normal.z*side*(offset-.1),s:where,heading:Math.atan2(q.tangent.x,q.tangent.z),velocityHeading:Math.atan2(q.tangent.x,q.tangent.z),speed:10});sim.railContact(v);const n=track.nearest(v.x,v.z);assert(n.dist<=offset-1.03,'Visible barrier and body clearance must agree');
  }
 }
 const pit=track.pit;for(const d of [0,pit.length]){const q=pit.atDistance(d);assert(barrierOffset(track,q.s,pit.side)>Math.abs(q.lateral||pit.baseOffset)+pit.width/2+1,'Open mouths');}
 rails.traverse(o=>{if(o.isMesh){for(const v of o.geometry.attributes.position.array)assert(Number.isFinite(v));if(o.isInstancedMesh)for(let i=0;i<o.count*16;i++)assert(Number.isFinite(o.instanceMatrix.array[i]));}});
 console.log(name,'circuit barriers, closed seams, pit bypass, contacts and instances passed');
}
console.log('Steering and guardrail checks passed');
