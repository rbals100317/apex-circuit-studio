import assert from 'node:assert/strict';
import * as T from '../dist/three.module.js';
import {makeCar,applyVehicleDamage} from '../dist/vehicles.mjs';
import {cars,preset,buildTrack} from '../dist/track.mjs';
import {partsFor} from '../dist/vehicle-parts.mjs';
import {gt3Types} from '../dist/vehicle-types.mjs';
import {RaceSim} from '../dist/race.mjs';
import {stepPowertrain,engineProfiles} from '../dist/powertrain.mjs';
import {telemetryProfiles} from '../dist/telemetry-profiles.mjs';
import {enduranceProfiles,enduranceMeta} from '../dist/endurance-profiles.mjs';
import {brakingAdvice,BrakingGuide} from '../dist/braking-guide.mjs';
import {driverProfile} from '../dist/ai-drivers.mjs';
const track=buildTrack(preset('monza')),options={mode:'drive',car:'gt3',count:5,laps:1,difficulty:.9,damage:false,aiMistakes:false,autoSafety:false,weather:'clear',steering:'super'};
assert.equal(telemetryProfiles.length,40);assert.equal(new Set(telemetryProfiles.map(p=>p.driver)).size,10);for(const key of ['yas','monza','silverstone','singapore'])assert.equal(telemetryProfiles.filter(p=>p.circuit===key).length,10);
assert.equal(enduranceMeta.rawLaps,4410);assert.equal(enduranceMeta.retainedLaps,2124);assert.equal(enduranceProfiles.length,64);
const manufacturers={gt3:'Porsche',gt3_lambo:'Lamborghini',gt3_bmw:'BMW'};
for(const type of gt3Types){
 const sim=new RaceSim(track,{...options,car:type}),model=makeCar(type,cars[type].color),v=sim.player;
 assert.equal(partsFor(type).length,46);assert.equal(model.levels.length,3);
 for(const def of partsFor(type)){assert(model.userData.parts[def.key]?.length,'Render mapping '+type+'/'+def.key);for(const node of model.userData.parts[def.key]){let meshes=0;node.traverse(o=>{if(o.isMesh)meshes++;});assert(meshes>0,'Nonempty part '+type+'/'+def.key);}}
 model.traverse(o=>{if(o.geometry?.attributes.position)for(const x of o.geometry.attributes.position.array)assert(Number.isFinite(x));});
 const bounds=new T.Box3().setFromObject(model);assert(bounds.max.x-bounds.min.x<2.7);assert(bounds.max.y<1.9);assert(bounds.max.z-bounds.min.z>4.5);
 if(manufacturers[type]){assert.equal(v.driver.referenceKind,'timing');assert.equal(v.driver.endurance.manufacturer,manufacturers[type]);}else{assert.equal(v.driver.referenceKind,'controller');assert(!v.driver.endurance,'No invented manufacturer timing data');}assert(!v.driver.telemetry,'GT3 must not use F1 pedal data');
 v.speed=45;v.throttle=1;for(let i=0;i<180;i++)stepPowertrain(v,1/60);assert(v.rpm<=engineProfiles[type].redline);model.userData.cockpit.update(v,1);assert(Number.isFinite(model.userData.cockpit.eye.y));
 v.detached.hood=true;v.damageRevision++;applyVehicleDamage(model,v);assert(!model.userData.parts.hood[0].visible);assert(model.userData.parts.engine[0].visible);assert(!model.userData.parts.wheelFL[0].userData.detached);
 console.log(type,{length:bounds.max.z-bounds.min.z,height:bounds.max.y,driver:v.driver.referenceDriver});
}
assert.equal(driverProfile(0,1,'monza','hypercar').endurance.class,'HYPERCAR');assert.equal(driverProfile(0,1,'monza','formula').referenceKind,'telemetry');
const grid=new RaceSim(track,{...options,car:'gt3_bmw',gridClass:'gt3',count:39});grid.movePlayer=grid.moveAI;assert.equal(grid.player.type,'gt3_bmw');assert.deepEqual(new Set(grid.vehicles.map(v=>v.type)),new Set(gt3Types));
for(let i=0;i<60*300&&!grid.vehicles.every(v=>v.finished);i++){grid.finished=false;grid.step(1/60);}assert(grid.vehicles.every(v=>v.finished));assert(grid.vehicles.every(v=>v.finished&&!v.retired));console.log('40-car six-make GT3 field completed',grid.time.toFixed(2));
const s=new RaceSim(track,{...options,mode:'drive',count:0,steering:'direct'}),v=s.player;
// Deterministic straight ending in a 100 m radius corner, isolated from map approximation.
s.track={length:2000,width:12,at:d=>({p:new T.Vector3(0,0,d),tangent:new T.Vector3(0,0,1),width:12,bank:0}),scalarAt:(d,key)=>key==='curvature'&&d>=250&&d<300?.01:0};
Object.assign(v,{s:0,speed:60,heading:0,pitState:'track',grounded:true,offroad:false});let dry=brakingAdvice(s);assert(dry&&dry.remaining>0&&dry.targetKph<216);v.speed=70;const fast=brakingAdvice(s);assert(fast.remaining<dry.remaining);v.speed=60;s.weather.wetness=.9;const wet=brakingAdvice(s);assert(wet.remaining<dry.remaining&&wet.targetKph<dry.targetKph);s.weather.wetness=0;for(const k of ['FL','FR','RL','RR'])v.components['brake'+k]=.8;assert(brakingAdvice(s).remaining<dry.remaining);for(const k of ['FL','FR','RL','RR'])v.components['brake'+k]=0;v.s=220;assert.equal(brakingAdvice(s).state,'brake');
for(const [key,value] of [['retired',true],['pitState','lane'],['speed',-3],['grounded',false],['offroad',true],['spinActive',true]]){const before=v[key];v[key]=value;assert.equal(brakingAdvice(s),null,key);v[key]=before;}
s.direction.issue('sc');assert.equal(brakingAdvice(s),null);s.direction.issue('green');
const nodes=new Map();globalThis.document={getElementById:id=>{if(!nodes.has(id))nodes.set(id,{textContent:'',dataset:{},classList:{add(){},remove(){},toggle(){}}});return nodes.get(id);}};
v.s=0;const world={sim:s,track:s.track,root:new T.Group(),clock:1,countdown:0,options:{brakingGuide:'road'}};const guide=new BrakingGuide(world);guide.update();assert(guide.marker.visible);assert(nodes.get('brakingTarget').textContent.includes('km/h'));guide.toggle();assert(!guide.marker.visible);guide.toggle();world.clock=2;guide.update();assert(guide.marker.visible);guide.dispose();assert.equal(world.root.children.length,0);delete globalThis.document;
console.log('Correct class/manufacturer data, expanded vehicle types, component damage, cockpit, powertrain and speed/weather/damage-aware braking guide passed');
