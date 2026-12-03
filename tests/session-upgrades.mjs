import {renderRaceReview} from '../dist/race-review.mjs';
import assert from 'node:assert/strict';
import {RaceSim} from '../dist/race.mjs';
import {RaceTiming,LapJournal,gapLabel} from '../dist/race-timing.mjs';
import {PersonalRecords,recordBucket,savePreferences,loadPreferences} from '../dist/race-storage.mjs';
import {PitStrategy} from '../dist/pit-strategy.mjs';
import {radioAnswer} from '../dist/team-radio.mjs';
import {preset,buildTrack} from '../dist/track.mjs';
const data=preset('monza'),track=buildTrack(data),options={car:'formula',count:1,laps:3,difficulty:.9,steering:'super',setup:'balance',weather:'clear',wearRate:1,aiMistakes:false};
const memory=new Map(),storage={getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v)};
assert(savePreferences({car:'gt3_bmw',weather:'rain',laps:'30',quality:'invalid',unknown:'bad'},storage));assert.deepEqual(loadPreferences(storage),{car:'gt3_bmw',weather:'rain',laps:'30'});
const blocked={getItem(){throw Error('disabled')},setItem(){throw Error('quota')}};assert.deepEqual(loadPreferences(blocked),{});assert.equal(savePreferences({car:'gt3'},blocked),false);
const record=new PersonalRecords(data,options,storage),lap={duration:90,valid:true,sectors:[20,23,22,25],compound:'soft'};
assert(record.consider(lap));assert(!record.consider({...lap,duration:85,valid:false}));assert(!record.consider({...lap,duration:91}));assert.equal(new PersonalRecords(data,options,storage).best.duration,90);
assert.notEqual(recordBucket(data,options),recordBucket({...data,width:data.width+1},options));assert.equal(recordBucket(data,options),recordBucket({...data,name:'renamed'},options));assert.notEqual(recordBucket(data,options),recordBucket(data,{...options,car:'gt3'}));assert.notEqual(recordBucket(data,options),recordBucket(data,{...options,steering:'easy'}));
const fallback=new PersonalRecords(data,options,blocked);assert(fallback.consider(lap));assert(!fallback.available);assert.equal(fallback.best.duration,90);
// A stopped leader keeps its measured crossing time, rather than exploding the gap.
const timingSim={time:0,track:{length:800},vehicles:[{id:0,progress:0},{id:1,progress:0}]},timing=new RaceTiming(timingSim),[a,b]=timingSim.vehicles;
timingSim.time=1;a.progress=20;b.progress=10;timing.update();assert.equal(timing.gap(a,b).seconds,.5);a.speed=0;b.speed=150;assert.equal(timing.gap(a,b).seconds,.5);assert.equal(gapLabel(timing.gap(a,b)),'+0.5s');
a.progress=1000;b.progress=100;assert.equal(timing.gap(a,b).laps,1);a.finished=b.finished=true;a.finishTime=90;b.finishTime=95;b.penaltySeconds=5;assert.equal(timing.gap(a,b).seconds,10);
const sim=new RaceSim(track,options),v=sim.player;v.lapSplits[7]=20;v.lapSplits[15]=40;v.lapSplits[23]=65;v.lapSplits[31]=90;sim.time=90;sim.checkLap(v,1);assert(sim.journal.laps[0].valid);assert.deepEqual(sim.journal.laps[0].sectors,[20,20,25,25]);
sim.recover();sim.time=180;sim.checkLap(v,2);assert(!sim.journal.laps[1].valid);assert(sim.journal.laps[1].reasons.includes('recovery'));assert.equal(v.lap,2,'Invalid PB lap still counts toward race distance');
sim.direction.issue('sc');sim.journal.observe();assert(sim.journal.reasons.has('neutral'));sim.direction.issue('green');v.offroad=true;sim.journal.observe();assert(sim.journal.reasons.has('track'));v.offroad=false;sim.journal.reasons.clear();sim.hit(v,8,0,true);assert(sim.journal.reasons.has('contact'));
const strategySim=new RaceSim(track,{...options,laps:10}),p=strategySim.player,strategy=strategySim.strategy;
strategy.update();assert(strategy.advice().collecting);for(let i=1;i<=30;i++){p.progress=i*10;p.speed=60;for(const t of Object.values(p.tyres))t.wear=i*.001;strategy.update();}
assert(strategy.advice().lifeLaps!==null);assert(!strategy.advice().collecting);for(const t of Object.values(p.tyres))t.wear=.76;assert.equal(strategy.advice().action,'box');for(const t of Object.values(p.tyres))t.wear=0;strategy.update();assert(strategy.advice().collecting,'Fresh same-compound tyres reset wear history');
p.tyres.FL.puncture=true;assert.equal(strategy.advice().action,'box');p.tyres.FL.puncture=false;strategySim.weather.wetness=.9;assert.equal(strategy.advice().recommended,'wet');assert.equal(strategy.advice().action,'box');
assert.match(radioAnswer(strategySim,p,'5').text,/예상 진입/);assert.match(radioAnswer(strategySim,p,'6').text,/앞차/);
console.log('Measured gaps, laps/finish penalties, persistent preferences/PB, invalid lap reasons, tyre trends/reset/weather and Q strategy passed');

class Element{constructor(tag){this.tag=tag;this.children=[];this.textContent='';}append(...nodes){this.children.push(...nodes);}replaceChildren(...nodes){this.children=nodes;}}
globalThis.document={createElement:tag=>new Element(tag)};sim.personalRecords=record;const root=new Element('section');renderRaceReview(sim,root);assert.equal(root.children[1].tag,'table');const body=root.children[1].children.find(n=>n.tag==='tbody');assert.equal(body.children.length,2);assert.equal(body.children[0].children[2].textContent,'CLEAN');assert.match(body.children[1].children[2].textContent,/복귀/);delete globalThis.document;console.log('Finish review table, clean/invalid reasons and stored PB rendering passed');
