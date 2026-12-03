import assert from 'node:assert/strict';
import * as T from '../dist/three.module.js';
import {makeCar,dimensions} from '../dist/vehicles.mjs';
import {setCockpitView,cockpitPose} from '../dist/cockpit.mjs';
import {preset,sanitize,buildTrack,cars,presets} from '../dist/track.mjs';
import {RaceSim} from '../dist/race.mjs';
const calls=[];globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>({fillRect(){},fillText(...a){calls.push(a[0]);},clearRect(){},beginPath(){},moveTo(){},bezierCurveTo(){},stroke(){}})})};
assert.deepEqual(Object.keys(cars),['aether','formula','indycar','formula_e','hypercar','wec_ferrari','wec_toyota','wec_cadillac','gt3','gt3_lambo','gt3_bmw','gt3_ferrari','gt3_amg','gt3_aston','gt3_mclaren','gt3_audi','gt3_mustang','custom_gt','wec_porsche','wec_bmw']);assert(!presets.rally);
const legacy={...preset('alpine'),surface:'dirt',name:'My saved track'};assert.equal(sanitize(legacy).surface,'asphalt');assert.deepEqual(sanitize(legacy).points,legacy.points);assert.equal(buildTrack(legacy).surface,'asphalt');
for(const type of Object.keys(cars)){
 const model=makeCar(type,cars[type].color),u=model.userData,c=u.cockpit,sim=new RaceSim(buildTrack(preset('speed')),{car:type,count:0,difficulty:1,laps:1}),v=sim.player;
 assert(Math.abs(u.wheels[0].userData.baseZ-u.wheels[1].userData.baseZ-cars[type].wheelbase)<1e-8);assert.equal(model.levels.length,3);assert(c.root.children.length>0);assert(c.root.visible);assert(!makeCar(type,cars[type].color,1).userData.cockpit);
 setCockpitView(model,true);assert(c.root.visible);assert(u.hideInCockpit.every(o=>!o.visible));assert(model.visible);
 Object.assign(v,{speed:50,steering:1});c.update(v,.1);assert.equal(c.displayState.speed,180);assert(c.steering.rotation.z<0);assert(calls.includes('180'));Object.assign(v,{steering:-1});c.update(v,.1);assert(c.steering.rotation.z>0);assert(c.leds.some(o=>o.material.color.getHex()!==0x10191b));
 v.steering=0;c.update(v,.1);model.updateMatrixWorld(true);const screenCenter=c.screen.getWorldPosition(new T.Vector3()),screenRay=new T.Raycaster(c.eye,screenCenter.clone().add(new T.Vector3(.0001,0,0)).sub(c.eye).normalize(),.01,2),visible=[];u.high.traverseVisible(o=>{if(o.isMesh)visible.push(o);});const first=screenRay.intersectObjects(visible,false)[0];assert.equal(first?.object,c.screen,`${type}: the live display must not be hidden behind the wheel or dash`);
 // Road visibility through the central viewport, allowing the physically correct narrow F1 halo pillar.
 model.updateMatrixWorld(true);const ray=new T.Raycaster(),eye=c.eye;let clear=0,total=0;const blockers=[];
 for(const x of [-.3,-.15,0,.15,.3])for(const y of [-.05,0,.06]){const dir=new T.Vector3(x,y,1).normalize();ray.set(eye,dir);ray.near=.04;ray.far=2;const objects=[];u.high.traverseVisible(o=>{if(o.isMesh&&(!o.material.transparent||o.material.opacity>.6))objects.push(o);});const hits=ray.intersectObjects(objects,false);total++;if(hits.length===0)clear++;else blockers.push([x,y,hits[0].distance.toFixed(3),hits[0].object.material.color.getHexString()]);}
 console.log(type,'clear road rays',clear,'/',total,blockers);assert(clear>=12,`${type}: cockpit road must be visible`);
 model.position.set(20,5,10);model.rotation.set(.04,Math.PI/2,.03,'YXZ');const pose=cockpitPose(model);assert(pose.look.x>pose.eye.x+25);assert(pose.up.length()>.99);assert(pose.eye.distanceTo(c.eye)>10);
 setCockpitView(model,false);assert(c.root.visible);assert(u.hideInCockpit.every(o=>o.visible));let counts=[];for(const l of model.levels){let n=0;l.object.traverse(o=>{if(o.isMesh){const a=o.geometry.attributes.position;for(const v of a.array)assert(Number.isFinite(v));n+=a.count;}});counts.push(n);}assert(counts[0]>counts[2]);console.log(type,'LOD vertex counts',counts);
}
console.log('Asphalt migration, class selection, wheelbase, cockpit visibility, live instruments and camera pose passed');
const {World}=await import('../dist/world.mjs');
const elements=new Map();document.getElementById=id=>{if(!elements.has(id))elements.set(id,{textContent:'',style:{},classList:{toggle(){}}});return elements.get(id);};
const track=buildTrack(preset('speed')),sim=new RaceSim(track,{car:'gt3',count:0,difficulty:1,laps:1}),model=makeCar('gt3',0xffffff),world={mode:'race',sim,models:[model],camera:new T.PerspectiveCamera(65,1.6,.15,1000),cameraMode:0,clock:0,effects:{cameraKick:0},shadowFollow(){},cameraReady:false};world.cameraRace=World.prototype.cameraRace;world.cycleCamera=World.prototype.cycleCamera;
world.cameraRace(1/60);const initial=world.camera.position.clone();world.cycleCamera();assert.equal(world.cameraMode,1);assert.equal(world.camera.near,.035);assert.equal(document.getElementById('cameraBtn').textContent,'C · 콕핏');assert(model.visible);assert(model.userData.cockpitActive);world.cycleCamera();assert.equal(world.camera.near,.15);assert(!model.userData.cockpitActive);world.cycleCamera();assert.equal(world.cameraMode,0);assert(world.camera.position.distanceTo(initial)<.001);console.log('World camera cycle, clipping planes and cockpit restore passed');
