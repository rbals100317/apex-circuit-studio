import assert from 'node:assert/strict';
import * as T from '../dist/three.module.js';
import {preset,buildTrack} from '../dist/track.mjs';
import {createLandscape,trackFurniture,batchScenery,DustFX} from '../dist/visuals.mjs';
import {makeCar} from '../dist/vehicles.mjs';
// Canvas methods are stubbed for geometry-only tests; this is not a browser/render test.
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>({fillRect(){},fillText(){},clearRect(){},beginPath(){},moveTo(){},bezierCurveTo(){},stroke(){},createRadialGradient:()=>({addColorStop(){}})})})};
const data=preset('alpine'),track=buildTrack(data),world={root:new T.Group(),track,data,center:track.center.clone(),settings:{quality:'high'}};
createLandscape(world,1900);trackFurniture(world);const before=[];world.root.traverse(o=>{if(o.isMesh)before.push(o);});batchScenery(world.root);let after=0,vertices=0;world.root.traverse(o=>{if(o.isMesh){after++;for(const v of o.geometry.attributes.position.array)assert(Number.isFinite(v));vertices+=o.geometry.attributes.position.count;}});assert(after<before.length/2,'Scenery batching should reduce draw calls');assert(world.gantryLights.length===5);new DustFX(world.root).update(1/60,{x:0,y:0,z:0,heading:0,offroad:true,speed:30});for(const type of ['formula','hypercar','gt3']){const car=makeCar(type,0xe5f892,39);const bounds=new T.Box3().setFromObject(car);assert(bounds.max.z-bounds.min.z>4);assert(bounds.max.x-bounds.min.x<3);assert(bounds.max.y<2);}console.log('Scene geometry checks passed',{meshesBefore:before.length,meshesAfter:after,vertices});
