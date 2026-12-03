import assert from 'node:assert/strict';
import * as T from '../dist/three.module.js';
import {buildTrack,preset,mod} from '../dist/track.mjs';
import {RaceSim} from '../dist/race.mjs';
import {makeCar} from '../dist/vehicles.mjs';
const track=buildTrack(preset('alpine'));
// Test steering in screen coordinates, using the same following-camera convention.
for(const s of [0,track.length*.25,track.length*.5,track.length*.75])for(const direction of ['left','right']){
 const sim=new RaceSim(track,{car:'formula',count:0,difficulty:.9,laps:1,mixed:false}),p=sim.player,q=track.at(s);p.x=q.p.x;p.z=q.p.z;p.lastS=p.s=s;p.heading=Math.atan2(q.tangent.x,q.tangent.z);p.velocityHeading=p.heading;p.speed=20;
 const forward=new T.Vector3(Math.sin(p.heading),0,Math.cos(p.heading)),camera=new T.PerspectiveCamera(65,1,.1,1000),start=new T.Vector3(p.x,p.y,p.z);camera.position.copy(start).addScaledVector(forward,-11);camera.position.y+=4;camera.lookAt(start.clone().addScaledVector(forward,15));camera.updateMatrixWorld();
 for(let i=0;i<18;i++)sim.step(1/60,{throttle:true,[direction]:true});const moved=new T.Vector3(p.x,start.y,p.z).project(camera);assert(direction==='left'?moved.x<-.001:moved.x>.001,`${direction} must move to ${direction} side of the camera`);
}
console.log('Steering: A/left and D/right verified in camera space at four track headings');
const sim=new RaceSim(track,{car:'formula',count:39,difficulty:.9,laps:1,mixed:true,damage:false});assert.equal(sim.vehicles.length,40);assert.equal(new Set(sim.vehicles.map(v=>v.name)).size,40);assert(sim.vehicles.every(v=>Number.isFinite(v.color)));
const began=performance.now();for(let i=0;i<60*360;i++)sim.step(1/60,{});const complete=sim.vehicles.slice(1).filter(v=>v.finished);console.log('40-car test:',{finished:complete.length,of:39,computeMs:Math.round(performance.now()-began),maxFinish:Math.max(...complete.map(v=>v.finishTime)).toFixed(1)});assert.equal(complete.length,39,'Every AI must finish in the damage-disabled grid throughput scenario');assert(sim.vehicles.every(v=>[v.x,v.y,v.z,v.speed].every(Number.isFinite)));
for(const type of ['formula','hypercar','gt3']){const car=makeCar(type,0xd9f279,1);assert.equal(car.levels.length,3);assert.equal(car.userData.wheels.length,4);let vertices=0,meshes=0;car.traverse(o=>{if(!o.isMesh)return;vertices+=o.geometry.attributes.position.count;meshes++;for(const v of o.geometry.attributes.position.array)assert(Number.isFinite(v));});console.log(type,{meshes,vertices,levels:car.levels.map(l=>l.distance)});}
console.log('Upgrade checks passed');
