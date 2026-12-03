import assert from 'node:assert/strict';
import {RaceSim} from '../dist/race.mjs';
import {buildTrack,preset,cars} from '../dist/track.mjs';
import {setups,tuneVehicle,downforceAcceleration} from '../dist/vehicle-setup.mjs';
import {stepPowertrain} from '../dist/powertrain.mjs';
const track=buildTrack(preset('monza'));
// Severe corner plus crest make every former assisted-braking branch eligible.
// Only the circuit/contact fixture is replaced; production input, steering,
// wheel lock, acceleration and energy code run normally.
for(const type of Object.keys(cars))for(const steering of ['super','easy','direct'])for(const setup of Object.keys(setups)){
 const sim=new RaceSim(track,{car:type,count:0,laps:3,steering,setup,aiMistakes:false}),v=sim.player,q=track.at(0);q.tangent.set(0,0,1);q.normal.set(-1,0,0);q.p.y=0;Object.assign(q,{dist:0,offset:0,width:10000,pit:false,curvature:.2,verticalCurvature:-.01});sim.track={...track,at:()=>q,surfaceAt:()=>q,scalarAt:(s,key)=>key==='curvature'?.2:key==='verticalCurvature'?-.01:0};sim.pitBarriers=sim.railContact=sim.playerTiming=()=>{};
 Object.assign(v,{x:0,z:0,y:0,speed:75,heading:0,velocityHeading:0,pitState:'track'});sim.movePlayer(v,1/60,{throttle:true,left:true});assert.equal(v.assistBrake,0);assert.equal(v.brakeInput,0,`${type}/${steering}/${setup}: no corner/crest auto brake`);assert.equal(v.throttle,1,'Steering must not cut requested throttle');assert(v.speed>75,'No hidden corner/crest speed reduction');
 v.steering=v.wheelAngle=0;sim.movePlayer(v,1/60,{});assert.equal(v.brakeInput,0,'Coasting does not apply the brakes');
 const speed=v.speed;sim.movePlayer(v,1/60,{throttle:true,brake:true});assert.equal(v.brakeInput,1);assert.equal(v.throttle,0);assert(v.speed<speed,'Manual brake still decelerates');
 const tuned=tuneVehicle(cars[type],setup),base={...v,spec:{...tuned,downforce:setups[setup].downforce},speed:75},boost={...base,spec:tuned};assert(Math.abs(downforceAcceleration(boost)/downforceAcceleration(base)-1.25)<1e-9);assert.equal(tuned.max,cars[type].max*setups[setup].max,'No speed-cap change');
}
const sim=new RaceSim(track,{car:'aether',count:0,laps:3,steering:'super'}),v=sim.player;Object.assign(v,{pitState:'track',speed:80,throttle:1,brakeInput:0,yawRate:0});stepPowertrain(v,1/60);v.attack.charge=50;stepPowertrain(v,1);assert.equal(v.aether.regenKW,0);assert.equal(v.attack.charge,50,'No brake input means no fake brake recovery');
console.log('14 cars × 3 steering modes × 3 setups: manual-only braking/throttle/coasting, 25% aero increase and unchanged speed caps passed');
