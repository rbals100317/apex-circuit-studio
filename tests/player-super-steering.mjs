import assert from 'node:assert/strict';
import {RaceSim} from '../dist/race.mjs';
import {buildTrack,preset,cars,cornerSpeed,mod} from '../dist/track.mjs';
import {steerPlayer,playerSteeringGrip} from '../dist/steering.mjs';
import {handling,freshDamage,condition} from '../dist/damage.mjs';
import {SampleIndex} from '../dist/sample-index.mjs';
const track=buildTrack(preset('alpine'));
for(const type of Object.keys(cars)){
 const v={type,spec:cars[type],speed:60,steering:0,damage:freshDamage()},spec=handling(v),normalGrip=spec.grip,grip=playerSteeringGrip(v,spec);
 let normal=0,superRate=0;for(let i=0;i<120;i++)normal=steerPlayer(v,1/120,{left:true},spec,normalGrip,'easy');v.steering=0;for(let i=0;i<120;i++)superRate=steerPlayer(v,1/120,{left:true},spec,grip,'super');assert(superRate>normal*3.4);
 for(let i=0;i<12;i++)steerPlayer(v,1/120,{right:true},spec,grip,'super');assert(v.steering<-.9,'Fast countersteer');for(let i=0;i<24;i++)steerPlayer(v,1/120,{},spec,grip,'super');assert(Math.abs(v.steering)<.001,'Release returns steering to centre');
 const damaged={...spec,grip:spec.grip*.15,steering:.3,pull:.03};assert(playerSteeringGrip(v,damaged)>=v.spec.grip*1.65);assert(playerSteeringGrip(v,damaged,true)<v.spec.grip,'Grass still has less grip');
 // The test driver explicitly chooses braking; production has no corner/crest auto-brake.
 const s=new RaceSim(track,{mode:'drive',car:type,count:0,laps:1,difficulty:.9,steering:'super',weather:'clear'});let off=0,peak=0;
 for(let i=0;i<60*240&&!s.finished;i++){const p=s.player,q=track.at(p.s+Math.max(10,p.speed*.48)),error=mod(Math.atan2(q.p.x-p.x,q.p.z-p.z)-p.heading+Math.PI,Math.PI*2)-Math.PI,base=handling(p,s.weather),target=cornerSpeed(track,p.s,{...base,...p.spec,grip:playerSteeringGrip(p,base)},(type==='aether'?.64:.88));s.step(1/60,{throttle:p.speed<target,brake:p.speed>target+1,left:error>.018,right:error<-.018});if(p.offroad)off++;peak=Math.max(peak,p.speed);}
 console.log(type,{yawMultiplier:superRate/normal,lap:s.player.lap,time:s.time.toFixed(2),offroadFrames:off,condition:condition(s.player),peakKmh:Math.round(peak*3.6)});assert.equal(s.player.lap,1);assert(!s.player.retired);assert(off<60,'Super steering remains controllable');
}
const options={mode:'control',car:'formula',count:9,laps:3,difficulty:.9,weather:'rain',mixed:true,damage:false,seed:7391},normal=new RaceSim(track,{...options,steering:'easy'}),boosted=new RaceSim(track,{...options,steering:'super'});for(let i=0;i<600;i++){normal.step(1/60);boosted.step(1/60);}assert.deepEqual(boosted.vehicles.slice(1),normal.vehicles.slice(1),'All AI get SUPER GRIP independently of the player steering selector');
const dn=new RaceSim(track,{car:'gt3',mode:'drive',steering:'super',count:0,laps:1,difficulty:.9});for(const k in dn.player.damage)dn.player.damage[k]=.7;dn.step(1/60,{throttle:true,left:true});assert(dn.player.retired);assert.equal(dn.player.speed,0);assert.equal(dn.recover(),false);
// Exact nearest index under ties, remote positions, seams and all track directions.
const tie=new SampleIndex([{p:{x:-1,z:0}},{p:{x:1,z:0}},{p:{x:0,z:1}}]);assert.equal(tie.nearest(0,0),0);
for(const name of ['alpine','speed','coastal','reversed']){const data=preset(name==='reversed'?'coastal':name);if(name==='reversed')data.points.reverse();const t=buildTrack(data),index=new SampleIndex(t.samples);for(let i=0;i<1200;i++){const x=Math.sin(i*1.17)*900,z=Math.cos(i*3.14)*700;let best=0,d=Infinity;for(let j=0;j<t.samples.length;j++){const p=t.samples[j].p,dd=(p.x-x)**2+(p.z-z)**2;if(dd<d){d=dd;best=j;}}assert.equal(index.nearest(x,z),best);}}
console.log('Shared boost, all-class player laps, AI selector independence, DNF preservation and exact spatial index passed');
