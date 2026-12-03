import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PartsInspector} from '../dist/parts-inspector.mjs';
import {RaceSim} from '../dist/race.mjs';
import {buildTrack,preset} from '../dist/track.mjs';
let created=0;
class Element{
 constructor(tag='div'){created++;this.tag=tag;this.children=[];this.attrs={};this.dataset={};this.textContent='';this.style={};const set=new Set();this.classList={add:k=>set.add(k),remove:k=>set.delete(k),contains:k=>set.has(k),toggle:(k,v)=>{v??=!set.has(k);v?set.add(k):set.delete(k);}};}
 setAttribute(k,v){this.attrs[k]=String(v);}getAttribute(k){return this.attrs[k];}append(...nodes){this.children.push(...nodes);}replaceChildren(){this.children=[];}focus(){document.activeElement=this;}
}
const elements=new Map();globalThis.document={getElementById:id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);},createElement:tag=>new Element(tag),createElementNS:(ns,tag)=>new Element(tag)};
const sim=new RaceSim(buildTrack(preset('speed')),{car:'formula',count:1,mixed:true,difficulty:.9,laps:20}),world={sim,cameraMode:0,clock:0,countdown:0,finished:false},v=sim.player,ui=new PartsInspector(world);
ui.update(v,0);assert(ui.open,'Car diagram visible by default');assert.equal(ui.marks.size,38);assert.equal(elements.get('openParts').getAttribute('aria-expanded'),'true');const mark=ui.marks.get('frontWing'),count=created;for(let i=1;i<120;i++)ui.update(v,i/120);assert.equal(created,count);assert.equal(ui.marks.get('frontWing'),mark,'No per-frame DOM rebuilding');
v.detached.frontWing=true;v.damageRevision++;ui.update(v,2);ui.select('frontFlapLeft');assert.match(elements.get('selectedPartState').textContent,/탈락 0%/);assert.equal(ui.marks.get('frontFlapLeft').shape.getAttribute('fill'),'none');assert.equal(ui.marks.get('frontWing').shape.getAttribute('stroke-dasharray'),'3 2');
v.tyres.FL.puncture=true;v.damageRevision++;ui.update(v,3);assert.match(ui.marks.get('wheelFL').node.getAttribute('aria-label'),/펑크/);
// Historical diagram uses replay snapshots, not the live car's damaged state.
const snap={...v,components:{...v.components},detached:{},tyres:{...v.tyres,FL:{...v.tyres.FL,puncture:false}},damageRevision:0};ui.update(snap,4,true);assert.match(elements.get('partsDriver').textContent,/VEHICLE/);assert.match(elements.get('selectedPartState').textContent,/정상/);assert(v.detached.frontWing);
const other={...sim.vehicles[1],type:'gt3'};ui.update(other,5);assert.equal(ui.marks.size,53);assert.equal(ui.selected,null);ui.select('roof');assert.match(elements.get('selectedPartName').textContent,/루프/);
const outlines=new Set();for(const type of ['gt3_audi','gt3_mclaren','gt3_mustang']){ui.update({...other,type},6);outlines.add(elements.get('partsMap').children[1].getAttribute('d'));for(const part of ['frontBumper','intakeLeft','lightRearLeft','brakeDuctLeft'])assert(ui.marks.has(part));}assert.equal(outlines.size,3,'inspection diagram follows distinct body footprints');
ui.toggle(false);assert(elements.get('vehicleInspector').classList.contains('hidden'));ui.toggle(true);assert(!elements.get('vehicleInspector').classList.contains('hidden'));ui.dispose();assert.equal(elements.get('vehicleInspector').getAttribute('aria-hidden'),'true');delete globalThis.document;
const html=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');for(const id of ['vehicleInspector','partsMap','openParts','radioMenu'])assert.equal([...html.matchAll(new RegExp('id="'+id+'"','g'))].length,1);assert(!html.includes('class="damage-car"'));assert(!html.includes('class="tyre-panel"'));assert(!html.includes('id="partsList"'));
console.log('Default 38/53-part car diagram, stable markers, inherited detachment, puncture, historical replay, class switching and I toggle passed (DOM stubs)');
