import assert from 'node:assert/strict';
import * as T from '../dist/three.module.js';
import {cars,buildTrack,preset} from '../dist/track.mjs';
import {makeCar} from '../dist/vehicles.mjs';
import {vehicleCategories,categoryFor,wecTypes,gt3Types} from '../dist/vehicle-types.mjs';
import {partsFor} from '../dist/vehicle-parts.mjs';
import {RaceSim} from '../dist/race.mjs';
import {stepPowertrain,engineProfiles} from '../dist/powertrain.mjs';
import {aetherSpecification as spec,aetherState} from '../dist/aether-system.mjs';
import {detectCornerSpin} from '../dist/corner-spin.mjs';
import {handling} from '../dist/damage.mjs';
import {radioAnswer} from '../dist/team-radio.mjs';
assert.equal(categoryFor('aether'),'ultimate');assert.deepEqual(vehicleCategories.find(c=>c.key==='ultimate').types,['aether']);assert(!wecTypes.includes('aether')&&!gt3Types.includes('aether'));
assert.equal(spec.enginePS,1600);assert.equal(spec.motorKW,2*spec.frontMotorKW+2*spec.rearMotorKW);assert.equal(spec.systemPS,2500);assert.equal(spec.batteryKWh,40);assert.equal(engineProfiles.aether.gears.length,8);
const model=makeCar('aether',cars.aether.color,0,{preview:true}),bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3());assert(Math.abs(size.z-5.2)<.01);assert(Math.abs(size.x-2.1)<.03);assert(bounds.max.y<=1.16);assert.equal(model.userData.cockpit.eye.x,0);assert(Math.abs(model.userData.wheels[0].position.z-model.userData.wheels[1].position.z-3.05)<1e-8);
assert.equal(partsFor('aether').length,56);for(const key of ['engine','battery','inverter','motorFL','motorFR','motorRL','motorRR','turbo1','turbo2','turbo3','turbo4'])assert(model.userData.parts[key][0].children.length);
const track=buildTrack(preset('monza')),options={car:'aether',count:0,laps:3,difficulty:1,steering:'super',aiMistakes:false},sim=new RaceSim(track,options),v=sim.player;
assert.equal(v.driver.referenceKind,'controller');Object.assign(v,{speed:80,throttle:1,brakeInput:0});
for(let i=0;i<600;i++){stepPowertrain(v,1/60);assert(v.aether.outputPS<=2500+1e-7);assert(v.aether.motorKW<=800);assert(Math.abs(Object.values(v.aether.wheelMotorKW).reduce((a,b)=>a+b,0)-v.aether.motorKW)<1e-4);for(const k of ['FL','FR','RL','RR'])assert(v.aether.wheelMotorKW[k]<=(k[0]==='F'?240:160)+1e-7);assert(v.aether.energyKWh>=0&&v.aether.energyKWh<=40);}
assert(v.aether.energyKWh<39);assert(v.aether.outputPS>2499);const depleted=v.aether.energyKWh;v.throttle=0;v.brakeInput=1;for(let i=0;i<120;i++)stepPowertrain(v,1/60);assert(v.aether.energyKWh>depleted);assert(v.aether.recoveredKWh>0);assert(v.aether.regenKW<=360);
const healthy=handling(v).accel;v.components.motorFL=v.components.motorFR=v.components.battery=1;assert(handling(v).accel<healthy);v.components.motorFL=v.components.motorFR=v.components.battery=0;
for(const dt of [1/30,1/60,1/120])for(const wet of [0,1]){v.speed=130;v.throttle=v.brakeInput=1;v.damage.rear=0;v.spinCooldown=0;for(let i=0;i<10/dt;i++)assert(!detectCornerSpin(v,dt,3,20,{wet}));assert(!v.spinActive);}
const report=radioAnswer(sim,v,'7').text;assert(report.includes('KERS')&&report.includes('배터리')&&report.includes('kW'));
// Compare the same flat, open straight at fixed timesteps. Only track constraints
// are stubbed; the production throttle, braking, steering and ERS paths execute.
function straight(type,dt){const s=new RaceSim(track,{...options,car:type}),v=s.player;const q=track.at(0);q.tangent.set(0,0,1);q.normal.set(-1,0,0);q.dist=q.offset=q.curvature=0;q.width=10000;q.pit=false;q.p.y=0;s.track={...track,at:()=>q,surfaceAt:()=>q,scalarAt:()=>0};s.pitBarriers=s.railContact=s.playerTiming=()=>{};Object.assign(v,{x:0,z:0,y:0,heading:0,velocityHeading:0,pitState:'track'});let t100=null,t300=null;
 for(let t=0;t<10;t+=dt){s.movePlayer(v,dt,{throttle:true});stepPowertrain(v,dt);if(t100===null&&v.speed*3.6>=100)t100=t+dt;if(t300===null&&v.speed*3.6>=300)t300=t+dt;}const speed=v.speed;for(let t=0;t<2;t+=dt){s.movePlayer(v,dt,{brake:true});stepPowertrain(v,dt);}return {speed,t100,t300,afterBraking:v.speed};}
for(const dt of [1/30,1/60,1/120]){const a=straight('aether',dt),f=straight('formula',dt);assert(a.speed>f.speed*1.3);assert(a.t100<f.t100*.65);assert(a.t300<4);assert(a.afterBraking<a.speed*.45);console.log('Unrestricted game straight',dt,{aether:a,formula:f});}
// All category AI get the concept, retain the distinct parts/energy controller,
// and can finish a real circuit lap without synthetic spin injection.
const race=new RaceSim(track,{...options,count:3,gridClass:'category',laps:1});race.movePlayer=race.moveAI;
for(let i=0;i<60*240&&!race.vehicles.every(v=>v.finished);i++){race.finished=false;race.step(1/60);race.events.length=0;}
assert(race.vehicles.every(v=>v.finished&&!v.retired&&!v.spinActive));assert(race.vehicles.every(v=>v.aether?.energyKWh>=0));console.log('AETHER category lap',race.time.toFixed(2),'seconds; dimensions',size.toArray());
console.log('AETHER: concept specifications / unique category / 56 assemblies / capped energy and KERS / stable cornering / performance superiority / circuit lap passed');
