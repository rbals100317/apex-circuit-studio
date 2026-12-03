import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {RaceAudio} from '../dist/race-audio.mjs';
import {RaceSim} from '../dist/race.mjs';
import {buildTrack,preset} from '../dist/track.mjs';
let nodes=0,requests=0,decodes=0;
class Param{constructor(v=0){this.value=v;}setValueAtTime(n,t){assert(Number.isFinite(n)&&Number.isFinite(t));this.value=n;}setTargetAtTime(n,t,c){assert(c>0);this.setValueAtTime(n,t);}exponentialRampToValueAtTime(n,t){assert(n>0);this.setValueAtTime(n,t);}}
class Node{constructor(){nodes++;for(const k of ['gain','frequency','Q','pan','threshold','knee','ratio','attack','release','playbackRate'])this[k]=new Param();}connect(){return this;}disconnect(){}start(t=0,offset=0){assert(Number.isFinite(t)&&Number.isFinite(offset));}stop(){this.onended?.();}setPeriodicWave(){}}
function wav(bytes){const data=new DataView(bytes);assert.equal(data.getUint32(0,false),0x52494646);let p=12,rate,channels,bits,pcm;while(p+8<=data.byteLength){const kind=String.fromCharCode(...new Uint8Array(bytes,p,4)),n=data.getUint32(p+4,true);if(kind==='fmt '){assert.equal(data.getUint16(p+8,true),1);channels=data.getUint16(p+10,true);rate=data.getUint32(p+12,true);bits=data.getUint16(p+22,true);}if(kind==='data')pcm=new Int16Array(bytes,p+8,n/2);p+=8+n+(n%2);}assert.equal(channels,1);assert.equal(bits,16);assert.equal(rate,44100);assert(pcm.length>4000);assert(Math.max(...pcm.subarray(0,30000))>1000);return {duration:pcm.length/rate};}
const context={sampleRate:8000,currentTime:0,destination:{},createGain:()=>new Node(),createOscillator:()=>new Node(),createStereoPanner:()=>new Node(),createBiquadFilter:()=>new Node(),createBufferSource:()=>new Node(),createDynamicsCompressor:()=>new Node(),createBuffer:(c,n,s)=>({duration:n/s,getChannelData:()=>new Float32Array(n)}),createPeriodicWave:()=>({}),decodeAudioData:async b=>{decodes++;return wav(b);}};
const fetcher=async url=>{requests++;const b=await readFile(url);return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length)};};
const sound=new RaceAudio(context,{fetcher}),sim=new RaceSim(buildTrack(preset('speed')),{car:'formula',count:5,mixed:true,difficulty:.9,laps:20}),v=sim.player;
await sound.samples.ready;assert.equal(sound.samples.status,'ready');assert.equal(requests,13);assert.equal(decodes,13);
for(const car of sim.vehicles){car.speed=25;car.throttle=.8;car.powertrain={rpm:6000,load:.8,boost:.5,shift:0,serial:0};}
sound.update(sim,v,1/60);assert(sound.voices.every(x=>x.type==='formula_e'||x.samples?.length===2));const count=nodes,voice=sound.voices[0],loaded=voice.samples[1];const pitch=loaded.o.playbackRate.value,gain=loaded.g.gain.value;
v.powertrain.rpm=10000;sound.update(sim,v,1/60);assert(loaded.o.playbackRate.value>pitch);v.powertrain.load=.1;sound.update(sim,v,1/60);assert(loaded.g.gain.value<gain);
for(let i=0;i<500;i++){context.currentTime+=1/60;sim.time+=1/60;sound.update(sim,v,1/60);}assert.equal(nodes,count,'No per-frame source allocation');assert.equal(requests,13,'No repeated fetch');
sound.update(sim,v,.1,{cockpit:true});const openCut=voice.filter.frequency.value;v.type='gt3';sound.update(sim,v,.1,{cockpit:false});const external=voice.filter.frequency.value;sound.update(sim,v,.1,{cockpit:true});assert(voice.filter.frequency.value<external);
for(const type of ['gt3_lambo','gt3_bmw']){v.type=type;v.powertrain.rpm=6000;sound.update(sim,v,.1);assert(voice.samples[1].o.playbackRate.value>0);assert(voice.out.gain.value>0);}
v.type='formula_e';v.powertrain.rpm=12000;v.powertrain.regen=.6;sound.update(sim,v,.1);assert.equal(voice.exhaust.g.gain.value,0);assert(voice.whine.g.gain.value>0);assert(voice.samples.every(s=>s.g.gain.value===0),'EV does not play combustion samples');v.type='formula';sound.update(sim,v,.1);
v.exhaustFX={serial:1,age:0,strength:.8};sound.update(sim,v,.1);const beforePop=nodes;v.exhaustFX.serial++;sound.update(sim,v,.1);assert(nodes>beforePop,'New shared exhaust event plays transient');const afterPop=nodes;sound.update(sim,v,.1);assert.equal(nodes,afterPop,'Same exhaust event is not replayed');
v.exhaustFX.age=3;v.exhaustFX.serial++;sound.update(sim,v,.1);assert.equal(nodes,afterPop,'Stale exhaust event is not played');
v.pitState='service';v.pitTime=.54;v.serviceDuration=3;sound.update(sim,v,.1);assert.equal(voice.out.gain.value,0);assert(sound.pitGain.gain.value>.5);sound.update(sim,v,.1,{enabled:false});assert.equal(sound.master.gain.value,0);
v.pitState='track';v.retired=true;sound.update(sim,v,.1);assert.equal(voice.out.gain.value,0);assert.equal(sound.pitGain.gain.value,0);
const fallback=new RaceAudio(context,{fetcher:async()=>{throw Error('offline');}});await fallback.samples.ready;assert.equal(fallback.samples.status,'fallback');v.retired=false;fallback.update(sim,v,.1);assert(fallback.voices[0].out.gain.value>0);
const manifest=[...JSON.parse(await readFile(new URL('../dist/audio/manifest.json',import.meta.url))),...JSON.parse(await readFile(new URL('../dist/audio/manifest-r2.json',import.meta.url)))];for(const asset of manifest){const b=await readFile(new URL('../dist/audio/'+asset.file,import.meta.url));assert.equal(createHash('sha256').update(b).digest('hex'),asset.sha256);assert(asset.peak<.9&&asset.rms>(asset.loop===false?.02:.15));}
console.log({recordings:13,requests,decoded:decodes,voices:sound.voices.length,sampleSources:sound.voices.reduce((n,v)=>n+(v.samples?.length||0),0),pitchLoadCockpitMutePitAndFallback:'passed',qa:'WAV parsing + WebAudio API assertions, not browser listening'});
