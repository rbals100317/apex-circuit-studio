import assert from 'node:assert/strict';
import * as T from '../dist/three.module.js';
import {cars,buildTrack,preset} from '../dist/track.mjs';
import {makeCar,applyVehicleDamage} from '../dist/vehicles.mjs';
import {vehicleCategories,categoryFor,gridTypes,gt3Types,wecTypes,isSingleSeater} from '../dist/vehicle-types.mjs';
import {partsFor} from '../dist/vehicle-parts.mjs';
import {RaceSim} from '../dist/race.mjs';
import {stepPowertrain,engineProfiles} from '../dist/powertrain.mjs';
import {savePreferences,loadPreferences} from '../dist/race-storage.mjs';
import {readFile} from 'node:fs/promises';
assert.equal(Object.keys(cars).length,14);assert.equal(vehicleCategories.length,6);assert.equal(gt3Types.length,6);assert.equal(wecTypes.length,4);
assert.deepEqual(new Set(vehicleCategories.flatMap(c=>c.types)),new Set(Object.keys(cars)));
const storage={value:'',getItem(){return this.value},setItem(k,v){this.value=v}};
const geometrySignatures=new Set();
for(const [type,spec] of Object.entries(cars)){
 assert(engineProfiles[type]);assert(categoryFor(type));savePreferences({car:type,gridClass:'category'},storage);assert.equal(loadPreferences(storage).car,type);
 const model=makeCar(type,spec.color),u=model.userData;assert.equal(model.levels.length,3);assert(u.cockpit);assert.equal(u.wheels.length,4);assert(Math.abs(u.wheels[0].userData.baseZ-u.wheels[1].userData.baseZ-spec.wheelbase)<1e-8);
 for(const definition of partsFor(type)){assert.equal(u.parts[definition.key].length,3);for(const node of u.parts[definition.key]){let meshes=0;node.traverse(o=>{if(o.isMesh)meshes++});assert(meshes>0,type+'/'+definition.key);}}
 let vertices=0;u.high.traverse(o=>{if(o.isMesh){const p=o.geometry.attributes.position;vertices+=p.count;for(const n of p.array)assert(Number.isFinite(n));}});geometrySignatures.add(vertices);
 const b=new T.Box3().setFromObject(model);assert(b.max.y<1.9&&b.max.x-b.min.x<2.7);assert(u.paint.clearcoat===1&&u.paint.envMapIntensity>1);
 const s=new RaceSim(buildTrack(preset('speed')),{car:type,count:0,laps:2,difficulty:1}),v=s.player;Object.assign(v,{speed:50,throttle:.8});stepPowertrain(v,.1);assert(Number.isFinite(v.rpm));assert(v.rpm<=engineProfiles[type].redline);
 v.detached.engineCover=true;v.damageRevision++;applyVehicleDamage(model,v);assert(!u.parts.engineCover[0].visible&&u.parts.engine[0].visible);
 if(type==='formula_e'){assert.equal(v.gear,1);assert.equal(v.powertrain.serial,0);assert(partsFor(type).find(d=>d.key==='engine').name.includes('전기'));assert(!v.driver.telemetry&&!v.driver.endurance);}
 const preview=makeCar(type,spec.color,0,{preview:true});assert.equal(preview.levels.length,1);
 console.log(type,categoryFor(type),'parts',partsFor(type).length,'high vertices',vertices);
}
assert.equal(geometrySignatures.size,14,'Each model has distinct geometry');
const monza=buildTrack(preset('monza')),opts={car:'formula',count:39,laps:1,difficulty:1,weather:'clear',steering:'super',aiMistakes:false};
for(const [grid,types] of [['gt3',gt3Types],['wec',wecTypes],['mixed',Object.keys(cars)]]){const s=new RaceSim(monza,{...opts,gridClass:grid});assert.deepEqual(new Set(s.vehicles.slice(1).map(v=>v.type)),new Set(types));}
for(const type of ['indycar','formula_e','wec_ferrari','wec_toyota','wec_cadillac','gt3_ferrari','gt3_amg','gt3_aston']){
 const s=new RaceSim(monza,{...opts,car:type,count:3,gridClass:'category'});s.movePlayer=s.moveAI;
 for(let i=0;i<60*240&&!s.vehicles.every(v=>v.finished);i++){s.finished=false;s.step(1/60);s.events.length=0;}
 assert(s.vehicles.every(v=>v.finished&&!v.retired),type+' completes category lap');assert(s.vehicles.every(v=>gridTypes('category',type).includes(v.type)));console.log(type,'category race finished',s.time.toFixed(2));
}
const html=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');assert.equal((html.match(/data-car="/g)||[]).length,14);assert.equal((html.match(/data-car-category="/g)||[]).length,6);assert(html.includes('선택한 카테고리 전체 차종'));assert(html.includes('게임 최고속도'));
console.log('14 models / six categories / damage-cockpit-powertrain-preferences / new-class races passed');
