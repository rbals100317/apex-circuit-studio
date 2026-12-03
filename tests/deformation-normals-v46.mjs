import assert from 'node:assert/strict';
import * as T from '../dist/three.module.js';
import {makeCar,applyVehicleDamage} from '../dist/vehicles.mjs';
import {updateDeformedNormals} from '../dist/vehicle-deformation.mjs';
import {RaceSim} from '../dist/race.mjs';
import {buildTrack,preset} from '../dist/track.mjs';
const track=buildTrack(preset('speed'));
for(const type of ['gt3_audi','gt3_mclaren','gt3_mustang','formula','aether']){
 const car=makeCar(type,0xffffff,0,{preview:true}),v=new RaceSim(track,{car:type,count:0,laps:1}).player;
 applyVehicleDamage(car,v);for(const r of car.userData.deformables)assert.equal(r.mesh.geometry.attributes.normal,r.baseNormal,type+' preserves shading on first frame');
 v.damage.front=.35;v.damage.body=.15;v.damageRevision++;applyVehicleDamage(car,v);for(const r of car.userData.deformables){assert(r.damageNormal);for(const x of r.damageNormal.array)assert(Number.isFinite(x));}
 v.damage.front=v.damage.body=0;v.damageRevision++;applyVehicleDamage(car,v);for(const r of car.userData.deformables){assert.equal(r.mesh.geometry.attributes.normal,r.baseNormal,type+' restores original smooth normals');assert.deepEqual(r.mesh.geometry.attributes.position.array,r.base);}
}
// The same smooth sphere vertex must still have the same normal after a dent,
// even when its triangles were expanded by static batching.
const geo=new T.SphereGeometry(1,16,12).toNonIndexed(),record={mesh:new T.Mesh(geo),base:geo.attributes.position.array.slice(),baseNormal:geo.attributes.normal};
for(let i=0;i<geo.attributes.position.count;i++)geo.attributes.position.setX(i,geo.attributes.position.getX(i)*.8);
updateDeformedNormals(record);const seen=new Map();let duplicates=0;
for(let i=0;i<record.normalGroups.length;i++){const group=record.normalGroups[i],normal=Array.from(record.damageNormal.array.slice(i*3,i*3+3));if(seen.has(group)){assert.deepEqual(normal,seen.get(group));duplicates++;}else seen.set(group,normal);}
assert(duplicates>100);console.log('First-frame smooth shading, five-car damage/repair restoration and welded curved-surface normals passed.');
