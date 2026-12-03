import assert from 'node:assert/strict';
import * as T from '../dist/three.module.js';
import {preset,buildTrack} from '../dist/track.mjs';
import {circuitScenery} from '../dist/circuit-scenery.mjs';
for(const [key,length] of [['redbull',4326],['spa',7004]]){const t=buildTrack(preset(key));assert(!t.crosses,key);assert(Math.abs(t.length-length)<5,key);assert(t.pit.length>100&&t.pit.points.every(p=>Number.isFinite(p.p.x)&&Number.isFinite(p.p.y)));assert(t.maxH-t.minH>50);}
for(const key of ['yas','monza','nordschleife','singapore','silverstone','redbull','spa']){const track=buildTrack(preset(key)),root=new T.Group(),group=circuitScenery({track,root,ground:(x,z)=>track.surfaceAt(x,z).p.y-2,settings:{lighting:'day'}});let count=0;group.traverse(o=>{if(o.isMesh){count++;assert(Number.isFinite(o.position.y));}});assert(count>0,key);}
console.log('Seven circuit scenery profiles and two non-crossing tracks with usable pit geometry passed');
