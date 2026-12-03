import assert from 'node:assert/strict';
import {RaceSim} from '../dist/race.mjs';
import {buildTrack,preset} from '../dist/track.mjs';
import {handling,stepMechanicalDamage} from '../dist/damage.mjs';
import {stepWheelLock} from '../dist/wheel-lock.mjs';
import {MECHANICAL_FAILURE_RATE,mechanicalPlan,applyMechanicalFault,stepReliability} from '../dist/mechanical-failures.mjs';
import {PIT_SPEED_LIMIT,motion} from '../dist/pit-stop.mjs';
import {radioAnswer} from '../dist/team-radio.mjs';
const track=buildTrack(preset('speed')),options={car:'formula',count:0,laps:30,difficulty:1,steering:'super',weather:'clear',aiMistakes:false,seed:7391};
const s=new RaceSim(track,options),v=s.player;Object.assign(v,{speed:35,steering:.8,pitState:'track',grounded:true});const spec=handling(v,s.weather),wear=v.tyres.FL.wear;
for(let i=0;i<60;i++)stepWheelLock(v,1/60,1,spec);assert(v.wheelLock.max>.15);assert(v.tyres.FL.wear>wear);assert(v.tyres.FL.flatspot>0);let effect=stepWheelLock(v,.01,1,spec);assert(effect.steering<1&&effect.brake<1);
for(let i=0;i<60;i++)stepWheelLock(v,1/60,0,spec);assert(v.wheelLock.max<.001,'Release pressure unlocks wheels');v.pitState='lane';for(let i=0;i<60;i++)stepWheelLock(v,1/60,1,spec);assert.equal(v.wheelLock.max,0,'No lock while pit auto controls car');
const gt=new RaceSim(track,{...options,car:'gt3'}).player;Object.assign(gt,{speed:35,steering:.8,pitState:'track',grounded:true});v.pitState='track';for(let i=0;i<60;i++){stepWheelLock(v,1/60,1,{...spec,brake:60});stepWheelLock(gt,1/60,1,{...handling(gt),brake:60});}assert(gt.wheelLock.max<v.wheelLock.max,'GT3 ABS approximation moderates lock');
let count=0;const trials=1000000;for(let i=0;i<trials;i++)count+=Number(mechanicalPlan(7391,2,i).selected);assert(Math.abs(count/trials-MECHANICAL_FAILURE_RATE)<.000025);console.log({partFailureDraws:trials,failures:count,ratePercent:count/trials*100});
for(let kind=0;kind<5;kind++){
 const sim=new RaceSim(track,options),p=sim.player;assert(applyMechanicalFault(p,kind,3,0));assert(p.mechanicalFault);assert(!applyMechanicalFault(p,kind,4,0));assert.match(radioAnswer(sim,p,'2').text,/부품 불량/);assert.equal(sim.strategy.advice().action,'repair');
 if(kind===1){p.throttle=1;const old=p.damage.engine;stepMechanicalDamage(p,30);assert(p.damage.engine>old,'Cooling leak gradually affects engine');}
 p.pitWork='tyres';assert(sim.enterPit(p));sim.completeService(p);assert(p.mechanicalFault,'Tyres only leaves faulty part');assert.equal(p.tyres.FL.flatspot,0);sim.releasePit(p);p.pitWork='repair';assert(sim.enterPit(p));sim.completeService(p);assert.equal(p.mechanicalFault,null);assert(Object.values(p.components).every(n=>n===0));assert.equal(p.wheelLock.max,0);
}
let seed=0;while(!mechanicalPlan(seed,0,0).selected)seed++;const rare=new RaceSim(track,{...options,seed}),car=rare.player;car.progress=track.length*.9;car.speed=40;stepReliability(rare,car);assert(car.mechanicalFault);const revision=car.damageRevision;for(let i=0;i<100;i++)stepReliability(rare,car);assert.equal(car.damageRevision,revision,'One trial per car/lap');
const disabled=new RaceSim(track,{...options,seed,mechanicalFailures:false});disabled.player.progress=track.length*.9;disabled.player.speed=40;stepReliability(disabled,disabled.player);assert(!disabled.player.mechanicalFault);
assert.equal(PIT_SPEED_LIMIT*3.6,100);const transit=motion(500,0,PIT_SPEED_LIMIT);let peak=0;for(let t=0;t<transit.duration;t+=.01)peak=Math.max(peak,transit.at(t).speed);assert(peak>90/3.6&&peak<=PIT_SPEED_LIMIT+1e-6);
console.log('Pressure-driven lock, release, wear/flatspots, GT3 moderation, rare repairable failures and 100 km/h pit motion passed');
