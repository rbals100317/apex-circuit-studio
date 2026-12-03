import assert from 'node:assert/strict';
import {AI_ERROR_RATES,lapIncidentPlan,RaceErrors} from '../dist/ai-error-model.mjs';
import {driverProfile,driverState,updateDriverError} from '../dist/ai-drivers.mjs';
import {RaceSim} from '../dist/race.mjs';
import {buildTrack,preset} from '../dist/track.mjs';
const trials=100000;let selected=0;
for(let lap=0;lap<trials;lap++)if(lapIncidentPlan(7391,lap).selected)selected++;
assert(Math.abs(selected/trials-AI_ERROR_RATES.lapIncident)<.002);
const fake={options:{},time:0,direction:{protected:()=>false}},v={id:1,pitState:'track',speed:45,progress:0,ai:driverState(driverProfile(1,7391))};
for(let i=0;i<trials;i++){
 fake.time=i*3;v.progress=i*100;updateDriverError(fake,v,true);const decisions=v.ai.brakingDecisions;
 for(let frame=0;frame<30;frame++){fake.time=i*3+frame/60;updateDriverError(fake,v,true);}
 assert.equal(v.ai.brakingDecisions,decisions,'Held brake never repeats the draw');
 fake.time=i*3+.6;updateDriverError(fake,v,false);fake.time=i*3+2;v.progress+=80;updateDriverError(fake,v,false);
}
assert.equal(v.ai.brakingDecisions,trials);assert(Math.abs(v.ai.mistakes/trials-.03)<.002);
console.log({independentLapDraws:trials,selectedLaps:selected,lapRate:selected/trials,brakingDecisions:v.ai.brakingDecisions,brakingMisses:v.ai.mistakes,brakingRate:v.ai.mistakes/trials});
const track=buildTrack(preset('monza')),opts={car:'formula',count:3,laps:3,difficulty:1,steering:'super',seed:0,autoSafety:false};
while(!lapIncidentPlan(opts.seed,0).selected)opts.seed++;
const sim=new RaceSim(track,opts);for(const c of sim.vehicles){const q=track.at(track.length*.9-c.id*12);Object.assign(c,{progress:q.s,s:q.s,x:q.p.x,y:q.p.y,z:q.p.z,speed:35});}
const before=JSON.stringify(sim.vehicles.map(c=>c.damage));sim.errors.tick();assert.equal(sim.errors.incidents,1);assert.equal(sim.vehicles.filter(c=>c.spinActive).length,1);assert(!sim.player.spinActive);assert.equal(JSON.stringify(sim.vehicles.map(c=>c.damage)),before,'No artificial damage before physical contact');
for(let i=0;i<60;i++)sim.errors.tick();assert.equal(sim.errors.incidents,1,'One field incident opportunity per lap');assert.equal(sim.events.filter(e=>e.kind==='driverError').length,1);
const affected=sim.vehicles.find(c=>c.spinActive),old=[affected.x,affected.z,affected.heading];sim.step(1/60);assert.notDeepEqual([affected.x,affected.z,affected.heading],old,'Scheduled error enters real spin integration');
for(let i=0;i<60*30&&!affected.retired;i++){sim.step(1/60);assert(Number.isFinite(affected.x)&&Number.isFinite(affected.heading));sim.events.length=0;}
assert(!affected.spinActive||affected.retired,'Existing recovery or collision path completes');
const neutral=new RaceSim(track,opts);for(const c of neutral.vehicles){c.progress=c.s=track.length*.9;c.speed=35;}neutral.direction.issue('sc');neutral.errors.tick();assert.equal(neutral.errors.incidents,0);neutral.direction.issue('green');neutral.errors.tick();assert.equal(neutral.errors.incidents,1,'Deferred until racing resumes');
const disabled=new RaceSim(track,{...opts,aiMistakes:false});for(const c of disabled.vehicles){c.progress=c.s=track.length*.9;c.speed=35;}disabled.errors.tick();assert.equal(disabled.errors.plans.size,0);
const solo=new RaceSim(track,{...opts,count:0});solo.player.progress=track.length*.9;solo.player.speed=35;solo.errors.tick();assert.equal(solo.errors.plans.size,0);
const player={...v,id:0,ai:driverState(driverProfile(0))};updateDriverError(fake,player,true);assert.equal(player.ai.brakingDecisions,0);
assert.deepEqual(lapIncidentPlan(32,4),lapIncidentPlan(32,4));assert.notDeepEqual(lapIncidentPlan(32,4),lapIncidentPlan(33,4));
console.log('Per-episode/frame-independent 3%, per-field-lap 8%, physical spin/recovery, player exclusion, neutralization, disabled and solo cases passed');
