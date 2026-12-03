import {isSingleSeater} from '../dist/vehicle-types.mjs';
import assert from 'node:assert/strict';
import * as T from '../dist/three.module.js';
import {partsFor,partState,partMissing,damageDetailedParts} from '../dist/vehicle-parts.mjs';
import {makeCar,applyVehicleDamage} from '../dist/vehicles.mjs';
import {RaceSim} from '../dist/race.mjs';
import {buildTrack,preset,cars} from '../dist/track.mjs';
import {DebrisView} from '../dist/debris-view.mjs';
import {setCockpitView} from '../dist/cockpit.mjs';
import {explodeCar} from '../dist/garage.mjs';
import {handling,stepMechanicalDamage} from '../dist/damage.mjs';
const track=buildTrack(preset('speed')),opts={car:'gt3',count:0,difficulty:.9,laps:20};
for(const type of Object.keys(cars)){
 const model=makeCar(type,0xffffff),sim=new RaceSim(track,{...opts,car:type}),v=sim.player,defs=partsFor(type);assert.equal(defs.length,type==='aether'?63:isSingleSeater(type)?38:53);assert.deepEqual(Object.keys(model.userData.parts).sort(),defs.map(d=>d.key).sort());
 for(const d of defs){const levels=model.userData.parts[d.key];assert.equal(levels.length,3);for(const group of levels){assert.equal(group.userData.partKey,d.key);let vertices=0;group.traverse(n=>{if(n.isMesh)for(const value of n.geometry.attributes.position.array){assert(Number.isFinite(value));vertices++;}});assert(vertices>0,d.key+' has real geometry at each LOD');}assert.equal(partState(v,d).status,'ok');}
 // A front-left contact cannot equally damage the rear/right quarter.
 damageDetailedParts(v,.9,-1,true);v.damageRevision++;if(isSingleSeater(type)){assert(v.detached.frontFlapLeft);assert(!v.detached.frontFlapRight);assert(partState(v,defs.find(d=>d.key==='frontFlapLeft')).status==='missing');}else{assert(v.detached.fenderFL);assert(!v.detached.fenderFR&&!v.detached.fenderRL&&!v.detached.fenderRR);assert(v.components.doorLeft>v.components.doorRight*10);}
 applyVehicleDamage(model,v);for(const d of defs)if(partMissing(v,d.key))assert(model.userData.parts[d.key].every(p=>!p.visible));
 // Skin removal reveals retained modeled machinery, with no generic debris stand-in.
 v.detached.engineCover=true;v.damageRevision++;applyVehicleDamage(model,v);assert(model.userData.parts.engine.every(p=>p.visible));assert(model.userData.parts.engineCover.every(p=>!p.visible));
 const root=new T.Group(),debris=new DebrisView(root,[model]);const key=isSingleSeater(type)?'frontFlapLeft':'fenderFL';debris.sync([{id:1,owner:0,key,p:{x:0,y:0,z:0},r:{x:0,y:0,z:0}}]);assert(debris.objects.get(1).children[0].children.length>0);debris.sync([]);
 const attachedSize=new T.Box3().setFromObject(model.userData.parts.rearFlap[0]).getSize(new T.Vector3());debris.sync([{id:2,owner:0,key:'rearFlap',p:{x:0,y:0,z:0},r:{x:0,y:0,z:0}}]);const releasedSize=new T.Box3().setFromObject(debris.objects.get(2)).getSize(new T.Vector3());assert(attachedSize.distanceTo(releasedSize)<1e-5,'Nested parent scale is retained by real debris');debris.sync([]);
 // Changing cockpit view / damage revisions never resurrects detached outer assemblies.
 setCockpitView(model,true);v.damageRevision++;applyVehicleDamage(model,v);setCockpitView(model,false);assert(!model.userData.parts.engineCover[0].visible);
 const stateBefore=structuredClone(v.components);v.pitWork='tyres';sim.beginService(v);sim.service(v,50);assert.deepEqual(v.components,stateBefore);assert(v.detached.engineCover);v.pitWork='repair';sim.beginService(v);sim.service(v,50);applyVehicleDamage(model,v);assert(Object.values(v.components).every(x=>x===0));assert(Object.values(model.userData.parts).flat().every(p=>p.visible));
 const centerBefore=new T.Box3().setFromObject(model.userData.parts.engineCover[0]).getCenter(new T.Vector3());explodeCar(model);const centerAfter=new T.Box3().setFromObject(model.userData.parts.engineCover[0]).getCenter(new T.Vector3());assert(centerAfter.y-centerBefore.y>.69);const same=centerAfter.clone();explodeCar(model);assert(new T.Box3().setFromObject(model.userData.parts.engineCover[0]).getCenter(new T.Vector3()).distanceTo(same)<1e-8);
 console.log(type,defs.length,'modeled parts, three LODs, local hits, debris, repair and exploded view passed');
}
const s=new RaceSim(track,opts),v=s.player,clean=handling(v);v.components.floorLeft=v.components.floorRight=1;assert(handling(v).grip<clean.grip);v.components.radiatorLeft=v.components.radiatorRight=1;v.throttle=1;stepMechanicalDamage(v,10);assert(v.damage.engine>0);
// Detached subparts must not regrow when their parent is subsequently lost.
v.type='formula';v.detached.frontFlapLeft=true;v.detached.frontWing=true;damageDetailedParts(v,.8,0,true);assert(v.detached.frontFlapLeft);assert(partMissing(v,'frontFlapRight'));
console.log('Detailed floor grip, cooling degradation and parent-child detachment consistency passed');
