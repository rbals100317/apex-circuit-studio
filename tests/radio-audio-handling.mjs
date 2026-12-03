import assert from 'node:assert/strict';
import {RaceSim} from '../dist/race.mjs';
import {buildTrack,preset,cars,mod} from '../dist/track.mjs';
import {stepPowertrain,engineProfiles} from '../dist/powertrain.mjs';
import {RaceAudio} from '../dist/race-audio.mjs';
import {RadioLogic,TeamRadio} from '../dist/team-radio.mjs';
import {rearSlip} from '../dist/steering.mjs';
import {World} from '../dist/world.mjs';
const track=buildTrack(preset('speed')),sim=new RaceSim(track,{car:'formula',count:3,difficulty:.9,laps:20,mixed:true,mode:'control'}),v=sim.player;
for(const type of Object.keys(cars)){
 const v={type,spec:cars[type],speed:0,throttle:1,pitState:'track'},p=engineProfiles[type];let shifts=0,previous=1;
 for(let i=0;i<1800;i++){v.speed=Math.min(v.spec.max,i/1800*v.spec.max*1.1);stepPowertrain(v,1/60);if(v.powertrain.gear!==previous){shifts++;previous=v.powertrain.gear;}assert(v.rpm>=p.idle-1&&v.rpm<=p.redline+1);}
 assert.equal(v.powertrain.gear,p.gears.length);assert.equal(shifts,p.gears.length-1);
 const serial=v.powertrain.serial;for(let i=0;i<300;i++)stepPowertrain(v,1/60);assert.equal(v.powertrain.serial,serial,'No top-speed gear hunting');
 for(let i=0;i<900;i++){v.throttle=0;v.brakeInput=1;v.speed=Math.max(0,v.spec.max*(1-i/750));stepPowertrain(v,1/60);}
 assert.equal(v.gear,'N');assert.equal(v.powertrain.gear,1);v.retired=true;for(let i=0;i<60;i++)stepPowertrain(v,1/60);assert(v.rpm<1);
 // Rear slip is nonzero, bounded, sign symmetric and quickly recoverable.
 const turn=(sign,dt)=>{const car={type,speed:35,throttle:.8,brakeInput:0};for(let i=0;i<Math.round(1/dt);i++)rearSlip(car,dt,.36*sign,18);return car;};
 const l=turn(1,1/60),r=turn(-1,1/60),hi=turn(1,1/120);if(type==='aether')assert(l.rearSlip>0&&l.rearSlip<.003,'Dedicated AWD controller keeps rear slip near zero');else assert(l.rearSlip>.015&&l.rearSlip<.06);assert(Math.abs(l.rearSlip+r.rearSlip)<1e-8);assert(Math.abs(l.rearSlip-hi.rearSlip)<1e-5);
 for(let i=0;i<30;i++)rearSlip(l,1/60,0,18);assert(Math.abs(l.rearSlip)<.001);
 console.log(type,'powertrain range, up/down shifts, no hunting, retirement silence, bounded oversteer passed');
}
const radio=new RadioLogic();radio.observe(sim,v);assert.equal(radio.next().key,'connected');v.repairRequested=true;radio.observe(sim,v);assert.equal(radio.next().key,'pit-request');radio.observe(sim,v);assert.equal(radio.queue.length,0);
for(const flag of ['yellow','vsc','sc','red','green']){sim.direction.flag=flag;radio.observe(sim,v);assert.equal(radio.next().key,'flag');}
v.pitState='service';radio.observe(sim,v);assert.equal(radio.next().key,'pit-service');v.pitState='lane';radio.observe(sim,v);assert.equal(radio.next().key,'pit-lane');
v.tyres.FL.puncture=true;radio.observe(sim,v);assert.equal(radio.next().key,'puncture');radio.observe(sim,v);assert.equal(radio.queue.length,0,'No repeated warnings each frame');v.tyres.FL.puncture=false;
v.penaltySeconds=5;radio.observe(sim,v);assert.equal(radio.next().key,'penalty');v.warnings=1;radio.observe(sim,v);assert.equal(radio.next().key,'warning');
radio.event({kind:'impact',vehicle:v.id,damageLoss:9},sim,v);assert.equal(radio.next().key,'damage');v.retired=true;radio.observe(sim,v);assert.equal(radio.next().key,'retired');v.retired=false;v.pitState='track';
radio.status(sim,v);assert.equal(radio.next().key,'status');radio.say('old','old','old',0,1);radio.clock+=19;assert.equal(radio.next(),undefined,'Stale queue entries expire');
radio.observe(sim,sim.vehicles[1]);assert.equal(radio.next().key,'connected');
console.log('Radio events, flags, penalties, puncture, retirement, deduplication, bounded queue, stale expiry and focus handoff passed');
// Strict WebAudio stubs check finite/ranged automation and bounded persistent voices.
let nodes=0,waves=0;class Param{constructor(value=0){this.value=value;}setValueAtTime(n,t){assert(Number.isFinite(n)&&Number.isFinite(t));this.value=n;}setTargetAtTime(n,t,c){assert(c>0);this.setValueAtTime(n,t);}exponentialRampToValueAtTime(n,t){assert(n>0);this.setValueAtTime(n,t);}}
class AudioNode{constructor(){nodes++;for(const k of ['gain','frequency','Q','pan','threshold','knee','ratio','attack','release'])this[k]=new Param();}connect(){return this;}disconnect(){}start(){}stop(){this.onended?.();}setPeriodicWave(){waves++;}}
const a={sampleRate:8000,currentTime:0,destination:{},createGain:()=>new AudioNode(),createOscillator:()=>new AudioNode(),createStereoPanner:()=>new AudioNode(),createBiquadFilter:()=>new AudioNode(),createBufferSource:()=>new AudioNode(),createDynamicsCompressor:()=>new AudioNode(),createBuffer:(c,n,s)=>({getChannelData:()=>new Float32Array(n)}),createPeriodicWave:(r,i)=>({r,i})};
const sound=new RaceAudio(a),count=nodes;for(const car of sim.vehicles){car.speed=20;car.throttle=.8;stepPowertrain(car,.1);}
for(let i=0;i<100;i++){a.currentTime+=1/60;sound.update(sim,v,1/60,{enabled:true,camera:{x:v.x,z:v.z}});}
assert.equal(sound.voices.length,4);assert.equal(nodes,count,'Audio update does not allocate more persistent sources');assert(waves>=3);assert(sound.master.gain.value>0);sound.update(sim,v,.1,{duck:true});assert.equal(sound.master.gain.value,.28);sound.update(sim,v,.1,{enabled:false});assert.equal(sound.master.gain.value,0);sound.update(sim,v,.1,{enabled:true});v.retired=true;sound.update(sim,v,.1);assert.equal(sound.voices[0].out.gain.value,0);v.retired=false;
console.log('WebAudio graph: four voices, class waves, finite parameters, radio ducking, mute and DNF source silence passed');
// Radio DOM/voice lifecycle and the real World update method, without a browser.
const dom=new Map();globalThis.document={createElement(){return {textContent:'',children:[],append(...n){this.children.push(...n);}};},getElementById(id){if(!dom.has(id))dom.set(id,{textContent:'',children:[],replaceChildren(){this.children=[];},append(...n){this.children.push(...n);},style:{},classList:{add(){},remove(){},toggle(){}},setAttribute(){}});return dom.get(id);}};let spoken=[],cancels=0;
globalThis.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};globalThis.speechSynthesis={getVoices:()=>[{lang:'ko-KR',localService:true}],cancel(){cancels++;},speak(u){spoken.push(u);}};
const w={sim,mode:'race',sound:true,paused:false,finished:false,countdown:0,cameraMode:1,camera:{position:{x:v.x,z:v.z}},engineAudio:sound};w.radio=new TeamRadio(w);w.radio.reset();World.prototype.updateAudio.call(w,.1);assert.equal(spoken.length,0,'No automatic radio');w.radio.request();assert.equal(spoken.length,0);w.radio.choose('1');World.prototype.updateAudio.call(w,.1);assert.equal(spoken.length,1);assert.equal(sound.master.gain.value,.28);assert(w.radio.duck);assert(dom.get('radioText').textContent.includes('차량'));w.radio.request();assert.equal(w.radio.active,null,'Q closes radio');w.radio.request();
w.sound=false;w.radio.cancelSpeech();World.prototype.updateAudio.call(w,.1);assert.equal(sound.master.gain.value,0);assert(!w.radio.duck);
w.sound=true;w.paused=true;const n=spoken.length;World.prototype.updateAudio.call(w,.1);assert.equal(spoken.length,n);assert.equal(sound.master.gain.value,0);
w.paused=false;World.prototype.updateAudio.call(w,.1,v,true);assert.equal(sound.master.gain.value,0,'Replay engine audio remains muted');sim.direction.flag='red';World.prototype.updateAudio.call(w,.1);assert.equal(sound.master.gain.value,0,'Red flag engine mute');
w.radio.stop();assert.equal(w.radio.active,null);assert(cancels>0);
// Some browsers initially enumerate no voices: still submit Korean speech.
sim.direction.flag='green';globalThis.speechSynthesis.getVoices=()=>[];w.radio.request();w.radio.choose('1');const utterance=spoken.at(-1);assert.equal(utterance.lang,'ko-KR');assert.equal(utterance.volume,1);assert(sound.carrierGain.gain.value>0);utterance.onend();assert.equal(sound.carrierGain.gain.value,0);assert(!w.radio.duck);w.radio.stop();
delete globalThis.SpeechSynthesisUtterance;delete globalThis.speechSynthesis;delete globalThis.document;
console.log('Radio captions, Korean speech, priority preemption, Q request, global mute, pause, review/red mute and exit cleanup passed (API stubs; not listening or browser QA)');
