import assert from 'node:assert/strict';
import {PlayerStandings} from '../dist/timing-table.mjs';
import {drawMinimap} from '../dist/hud.mjs';
import {World} from '../dist/world.mjs';
import {RaceSim} from '../dist/race.mjs';
import {preset,buildTrack} from '../dist/track.mjs';
let created=0,staticStrokes=0;
const ctx=new Proxy({},{get:(o,k)=>o[k]??(o[k]=(...args)=>{if(k==='lineTo')staticStrokes++;})});
class Element{constructor(){created++;this.children=[];this.parts=new Map();this.style={};this.dataset={};this._text='';this.writes=0;this.innerHTML='';this.width=230;this.height=150;this.classList={toggle(){}};}set textContent(v){this.writes++;this._text=v;}get textContent(){return this._text;}querySelector(q){if(!this.parts.has(q))this.parts.set(q,new Element());return this.parts.get(q);}replaceChildren(...nodes){this.children=nodes;}insertBefore(node,before){this.children=this.children.filter(n=>n!==node);this.children.splice(before?this.children.indexOf(before):this.children.length,0,node);}getContext(){return ctx;}}
const nodes=new Map();globalThis.document={createElement:()=>new Element(),getElementById(id){if(!nodes.has(id))nodes.set(id,new Element());return nodes.get(id);}};
const track=buildTrack(preset('speed')),sim=new RaceSim(track,{car:'formula',count:39,mixed:true,laps:3,difficulty:.9,steering:'super'}),canvas=new Element();drawMinimap(canvas,sim);const strokes=staticStrokes;for(let i=0;i<100;i++){sim.player.x+=.1;drawMinimap(canvas,sim);}assert.equal(staticStrokes,strokes,'Map road/pit paths rasterize once');canvas.width++;drawMinimap(canvas,sim);assert(staticStrokes>strokes,'Canvas resize rebuilds correct background');
const container=new Element(),table=new PlayerStandings(container,sim.vehicles),rank=sim.ranking();table.update(rank);const original=container.children.slice(),count=created;for(let i=0;i<100;i++)table.update(rank);assert.equal(created,count);assert(container.children.some(r=>r.hidden));table.update(rank.slice().reverse());assert.equal(container.children[1],original.at(-1));
const world={sim,options:sim.options,clock:0,nextRankHUD:0,nextDetailHUD:0,playerStandings:table,minimap(){},conditionHUD(){}},ranking=sim.ranking.bind(sim);let ranks=0;sim.ranking=()=>{ranks++;return ranking();};
for(let i=0;i<120;i++){world.clock=sim.time=i/60;World.prototype.hud.call(world);}assert(ranks<=11);assert(nodes.get('pitStatus').writes<=9);const detailCalls=nodes.get('pitStatus').writes;sim.player.damageRevision++;World.prototype.hud.call(world);assert.equal(nodes.get('pitStatus').writes,detailCalls+1,'Damage revision refreshes immediately');sim.player.repairRequested=true;World.prototype.hud.call(world);assert.equal(nodes.get('pitStatus').writes,detailCalls+2,'Pit request refreshes immediately');delete globalThis.document;
console.log({staticMapCache:'one background per track/size',rankingCallsFor120HUDRefreshes:ranks,detailCallsFor120HUDRefreshes:detailCalls,stablePlayerRows:true});
