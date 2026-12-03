import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as T from '../dist/three.module.js';
import {makeCar} from '../dist/vehicles.mjs';
import {vehicleSpecs,modelDimensions,isGT3,isSingleSeater} from '../dist/vehicle-types.mjs';
import {vehicleDesigns,designFor} from '../dist/vehicle-designs.mjs';
import {partsFor} from '../dist/vehicle-parts.mjs';
import {explodeCar} from '../dist/garage.mjs';
import {RaceSim} from '../dist/race.mjs';
import {buildTrack,preset} from '../dist/track.mjs';
import {openingSurface} from '../dist/body-openings.mjs';
const hashes=new Set(),triangles={};
assert.throws(()=>designFor('not-a-car'),/Missing authored/);
// A cavity crossing a triangle diagonal must leave exactly the surrounding skin.
const patch=openingSurface(new T.Group(),new T.MeshBasicMaterial(),[[0,0,0],[2,0,0],[2,2,0],[0,2,0]],[0,1,2,0,2,3],[[[.5,.5],[1.5,.5],[1.5,1.5],[.5,1.5]]]);
const pv=patch.geometry.attributes.position,pi=patch.geometry.index;let area=0;
for(let i=0;i<pi.count;i+=3){const a=new T.Vector3().fromBufferAttribute(pv,pi.getX(i)),b=new T.Vector3().fromBufferAttribute(pv,pi.getX(i+1)),c=new T.Vector3().fromBufferAttribute(pv,pi.getX(i+2));area+=b.sub(a).cross(c.sub(a)).length()/2;}
assert(Math.abs(area-3)<1e-6,'exact opening area across triangle edges');
function shapeHash(model){const h=createHash('sha256');for(const key of ['fenderFL','doorLeft','hood','roof','frontBumper','lightLeft','lightRearLeft','engine'])for(const part of model.userData.parts[key]||[]){part.traverse(o=>{if(o.isMesh)h.update(new Uint8Array(o.geometry.attributes.position.array.buffer));});}return h.digest('hex');}
for(const type of Object.keys(vehicleSpecs)){
 const car=makeCar(type,0xb8bec2,0),u=car.userData,d=modelDimensions[type];
 assert.equal(u.wheels[0].userData.baseZ-u.wheels[1].userData.baseZ,vehicleSpecs[type].wheelbase,type+' wheelbase');
 if(vehicleDesigns[type]){
  assert.equal(u.high.userData.designId,type+':v46:'+designFor(type).face);
  const hash=shapeHash(car);assert(!hashes.has(hash),type+' must not share another model shape');hashes.add(hash);
  assert.equal(u.parts.engine[0].userData.engineArchitecture,designFor(type).engine,type);
  assert(u.parts.frontBumper[0].children.length);assert(u.parts.intakeLeft[0].children.length);assert(u.parts.lightRearLeft[0].children.length);
 }
 let counts=[];for(const level of car.levels){let n=0;level.object.traverse(o=>{if(o.isMesh){for(const v of o.geometry.attributes.position.array)assert(Number.isFinite(v),type+' finite mesh');n+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});counts.push(n);}triangles[type]=counts;assert(counts[0]>counts[1]&&counts[1]>counts[2]);assert(counts[0]<180000,type+' high-detail budget');assert(counts[2]<22000,type+' distant geometry budget');
 car.updateMatrixWorld(true);const size=new T.Box3().setFromObject(u.high).getSize(new T.Vector3());assert(size.x<3.1&&size.z<6.3&&size.y<2.4,type+' bounded geometry');
 const parts=u.parts,duct=parts.brakeDuctLeft[0],before=duct.position.clone();explodeCar(car);assert(duct.position.distanceTo(before)>.3,'brake ducts participate in exploded view');
 const low=makeCar(type,0x999999,1,{lowSpec:true});assert.equal(low.levels.length,2);assert.equal(low.userData.high.userData.designId,u.high.userData.designId);if(vehicleDesigns[type])assert(low.userData.parts.lightLeft[0].children.length,type+' retains signature at performance LOD');
}
assert.equal(hashes.size,16,'all closed race cars have authored, different geometry');
const custom=makeCar('custom_gt',0xffffff,0,{preview:true,custom:{engine:'v12'}});assert.equal(custom.userData.parts.engine[0].userData.engineArchitecture,'v12');
const sim=new RaceSim(buildTrack(preset('speed')),{car:'gt3_mustang',gridClass:'mixed',count:39,difficulty:1,laps:1});for(let i=0;i<180;i++)sim.step(1/60,{throttle:1,brake:0,steer:0});assert.equal(sim.vehicles.length,40);for(const v of sim.vehicles)assert(Number.isFinite(v.speed));
console.log('20 models: distinct geometry, complete assemblies, all LOD budgets, custom V12 and 40-car simulation passed.');console.log(JSON.stringify(triangles));
