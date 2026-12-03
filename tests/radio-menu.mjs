import assert from 'node:assert/strict';
import {TeamRadio,radioAnswer} from '../dist/team-radio.mjs';
import {RaceSim} from '../dist/race.mjs';
import {preset,buildTrack} from '../dist/track.mjs';
import {partsFor,partGroups} from '../dist/vehicle-parts.mjs';
class Element{constructor(){this.children=[];this.textContent='';this.style={};this.classes=new Set();this.classList={add:c=>this.classes.add(c),remove:c=>this.classes.delete(c),toggle:(c,b)=>{b?this.classes.add(c):this.classes.delete(c)}};}setAttribute(){}append(...n){this.children.push(...n)}replaceChildren(){this.children=[]}}
const nodes=new Map();globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,new Element());return nodes.get(id)},createElement:()=>new Element()};let speech=[],cancels=0;globalThis.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};globalThis.speechSynthesis={getVoices:()=>[{lang:'ko-KR',localService:true}],cancel(){cancels++},speak(u){speech.push(u)}};
const sim=new RaceSim(buildTrack(preset('yas')),{car:'gt3',count:1,difficulty:.9,laps:20,steering:'super'}),w={sim,mode:'race',paused:false,sound:true,finished:false,countdown:0,inspector:{selected:'doorLeft'}},r=new TeamRadio(w);w.radio=r;
for(let i=0;i<200;i++)r.tick(.1);assert.equal(speech.length,0);assert.equal(r.key('Digit1'),false,'Numbers do nothing without Q');r.request();assert.equal(r.menu,'main');assert.equal(speech.length,0,'Opening menu alone does not speak');assert.equal(nodes.get('radioMenu').children.length,9);
r.key('Digit1');assert.equal(speech.length,1);assert.equal(r.active.key,'request-1');assert(r.duck);assert.match(nodes.get('radioText').textContent,/차량/);r.request();assert(!r.active&&!r.menu,'Q closes without another response');
for(const topic of ['2','3','4','5','6','7']){r.request();r.choose(topic);assert(r.active.text.length>20);assert(r.active.en);r.stop()}
for(let i=0;i<partGroups.length;i++){r.request();r.choose('8');r.choose(String(i+1));for(const d of partsFor('gt3').filter(d=>d.group===partGroups[i]))assert(r.active.text.includes(d.name),'All parts accessible via radio');r.stop()}
r.request();r.choose('2');assert.match(r.active.text,/도어/);assert.match(r.active.text,/부품 포함/);r.stop();sim.player.tyres.FL.puncture=true;r.request();r.choose('3');assert.match(r.active.text,/펑크/);r.stop();
r.request();r.choose('9');r.choose('2');assert(sim.player.repairRequested);assert.equal(sim.player.pitWork,'tyres');r.choose('0');r.choose('9');r.choose('3');assert(sim.player.repairRequested,'Repeated reservation never cancels');assert.equal(sim.player.pitWork,'repair');r.choose('0');r.choose('9');r.choose('4');assert.equal(sim.player.nextCompound,'hard');r.choose('0');r.choose('9');r.choose('5');assert(!sim.player.repairRequested);
r.stop();w.countdown=4;r.request();r.choose('9');r.choose('2');assert(!sim.player.repairRequested);w.countdown=0;r.stop();
r.request();r.choose('1');r.key('Escape');assert(!r.active&&!r.menu,'Escape consumed by radio before pause');w.paused=true;r.request();assert(!r.active&&!r.menu);w.paused=false;r.request();w.paused=true;r.tick(.01);assert(!r.menu);w.paused=false;
r.request();r.choose('1');r.tick(100);assert(!r.active);assert(cancels>0);delete globalThis.document;delete globalThis.SpeechSynthesisUtterance;delete globalThis.speechSynthesis;
console.log('Q → digits and clickable menus, all nine topics/all parts, Korean speech, no auto-popup, pit commands/locks, escape/pause/expiry passed (DOM/speech stubs)');
