import assert from 'node:assert/strict';
import {vehicleSpecs,vehicleCategories,gridTypes} from '../dist/vehicle-types.mjs';
import {normalizeCustom,customSpec} from '../dist/custom-car.mjs';
import {engineProfiles,stepPowertrain} from '../dist/powertrain.mjs';
import {partsFor} from '../dist/vehicle-parts.mjs';
import {makeCar} from '../dist/vehicles.mjs';
import {buildTrack,preset} from '../dist/track.mjs';
import {RaceSim} from '../dist/race.mjs';
const custom={paint:'#e32636',accent:'#f8d22a',engine:'v10',aero:'downforce'};
assert.equal(Object.keys(vehicleSpecs).length,20);assert.equal(vehicleCategories.find(c=>c.key==='custom').types[0],'custom_gt');assert(!gridTypes('gt3','gt3').includes('custom_gt'));
assert.equal(normalizeCustom({paint:'invalid',engine:'bad'}).paint,'#268da6');const b=vehicleSpecs.custom_gt,c=customSpec(b,custom);assert(c.accel>b.accel&&c.grip>b.grip&&c.max<b.max*1.02);assert.equal(c.customEngine,'v10');
for(const type of Object.keys(vehicleSpecs)){assert(engineProfiles[type],type);assert(partsFor(type).length>20,type);const car=makeCar(type,vehicleSpecs[type].color,0,{preview:true,custom:type==='custom_gt'?custom:null});assert(car.userData.cockpit,type);assert(car.userData.parts.rearWing.length,type);if(type==='custom_gt'){assert.equal(car.userData.paint.color.getHex(),0xe32636);assert(car.userData.parts.rearWing[0].scale.x>1);}}
const t=buildTrack(preset('monza'));for(const type of ['gt3_mclaren','gt3_audi','gt3_mustang','wec_porsche','wec_bmw','custom_gt']){const s=new RaceSim(t,{car:type,custom,count:2,laps:1,difficulty:.9,weather:'clear',seed:7391});for(let i=0;i<180;i++)s.step(1/60,{throttle:true});assert(s.player.progress>-12,type);assert(Number.isFinite(s.player.speed),type);if(type==='custom_gt')assert.equal(s.player.spec.customEngine,'v10');}
console.log('20 models, categorized custom, paint/wing/tuning, cockpit/parts and six moving races passed');
