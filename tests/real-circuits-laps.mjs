import assert from 'node:assert/strict';
import {buildTrack,preset,sanitize,mod} from '../dist/track.mjs';
import {RaceSim} from '../dist/race.mjs';
import {handling} from '../dist/damage.mjs';
import {driverTargetSpeed} from '../dist/ai-drivers.mjs';
import {playerSteeringGrip} from '../dist/steering.mjs';
const tracks={yas:5281,monza:5793,nordschleife:20832};
const opts={mode:'drive',count:0,car:'formula',difficulty:.9,laps:30,weather:'clear',damage:false,wearRate:1,steering:'super',aiMistakes:false};
for(const [key,length] of Object.entries(tracks)){
 const data=sanitize(JSON.parse(JSON.stringify(preset(key)))),t=buildTrack(data);assert(Math.abs(t.length-length)<.01);assert(!t.crosses);assert(t.samples.every(q=>q.p.toArray().every(Number.isFinite)&&Number.isFinite(q.curvature)));assert(Math.max(...t.samples.map(q=>q.curvature))*t.width/2<1,'Road edges do not fold across their centre');assert(t.samples.every((q,i)=>q.p.distanceTo(t.samples[(i+1)%t.samples.length].p)<3.1));assert(t.at(0).p.distanceTo(t.at(t.length).p)<1e-8);assert(t.pit.length<245);
 // Full first, second and subsequent laps count on the exact start line,
 // including a runoff pass across EVERY checkpoint and pit-lane passes.
 const sim=new RaceSim(t,opts),v=sim.player;v.speed=60;let distance=-12,completed=0;
 while(distance<length*3+3){const before=distance;distance+=2;sim.time+=1/30;v.s=mod(distance,length);sim.playerTiming(v,{dist:t.width/2+5},1/30);const expected=Math.max(0,Math.floor((distance+1e-6)/length));assert.equal(v.lap,expected,key+' first-pass lap at '+distance);if(v.lap>completed)completed=v.lap;}
 assert.equal(v.gates,96);assert(v.started);
 for(let i=0;i<10;i++){v.s=mod(length-i*.5,length);sim.playerTiming(v,{dist:0},1/30);}assert.equal(v.lap,3,'Reverse over the line cannot earn a lap');
 const cut=new RaceSim(t,opts);cut.player.speed=60;cut.player.s=t.length*.75;cut.playerTiming(cut.player,{dist:0},1/60);cut.player.s=1;cut.playerTiming(cut.player,{dist:0},1/60);assert.equal(cut.player.gates,0,'Teleports do not collect sectors');
 // Actual AI move uses boosted grip for its target/overload/slip, not only a label.
 const ai=new RaceSim(t,{...opts,mode:'control'}),a=ai.player;ai.time=100;const corner=t.samples.find(q=>q.curvature>.012&&q.curvature<.025);a.s=a.progress=corner.s;a.lane=0;a.speed=20;a.aiTimer=0;const base=handling(a,ai.weather),old=driverTargetSpeed(ai,a,base),boost=driverTargetSpeed(ai,a,{...base,grip:playerSteeringGrip(a,base)});ai.moveAI(a,1/60);assert(Math.abs(a.targetSpeed-boost)<1e-8);assert(boost>old*1.2);ai.control.issue('vsc');a.aiTimer=0;ai.moveAI(a,1/60);assert(a.speed<=80/3.6);
 console.log(key,{length:t.length,samples:t.samples.length,threeLaps:completed,baseTarget:old,superTarget:boost});
}
// Tiny editor tracks: dt can cross several gates; arithmetic seam is exact.
const t=buildTrack({...preset('speed'),scale:.5}),s=new RaceSim(t,opts),v=s.player;v.speed=250;const step=t.length/20;for(let i=0;i<620;i++){v.s=mod(-12+(i+1)*step,t.length);s.time+=step/v.speed;s.playerTiming(v,{dist:0},step/v.speed);}assert.equal(v.lap,30);assert(v.finished);
console.log('Real distances, geometry, runoff lap regression, seam/reverse/teleport checks, 30-lap completion and AI SUPER grip passed');
