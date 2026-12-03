import assert from 'node:assert/strict';
import * as T from '../dist/three.module.js';
import {vehicleDesigns} from '../dist/vehicle-designs.mjs';
import {roofPoint} from '../dist/model-refinement-r2.mjs';
import {makeCar,dimensions} from '../dist/vehicles.mjs';
import {roadDetailMaps,addCircuitDetail} from '../dist/circuit-detail-r2.mjs';
import {carbonFinish,glazingFinish} from '../dist/surface-finish.mjs';
import {buildTrack,preset} from '../dist/track.mjs';
import {terrainHeight} from '../dist/terrain.mjs';

for(const type of Object.keys(vehicleDesigns)){
 for(const v of [0,.25,.5,.75,1]){
  const left=roofPoint(type,-1,v),right=roofPoint(type,1,v),mid=roofPoint(type,0,v);
  assert(left.every(Number.isFinite)&&right.every(Number.isFinite));
  assert.equal(left[0],-right[0]);assert.equal(left[1],right[1]);assert(mid[1]>left[1],'roof crown stays above side glass');
 }
}
const car=makeCar('gt3_mclaren',0xffffff,0),roof=car.userData.parts.roof[0];
let upward=0,total=0;roof.traverse(o=>{if(o.isMesh&&o.material===car.userData.paint){const n=o.geometry.attributes.normal;for(let i=0;i<n.count;i++){upward+=n.getY(i);total++;}}});assert(upward/total>.8,'outward roof normals');
assert.equal(car.userData.high.userData.greenhouseRevision,3);
assert.equal(car.userData.high.userData.finishRevision,2);
const medium=car.userData.parts.wheelFL[1].userData.spin;
let spokes=0;medium.traverse(o=>{if(o.isMesh){const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){const r=Math.hypot(p.getY(i),p.getZ(i));if(r>.07&&r<.20)spokes++;}}});assert(spokes>40,'medium wheel retains open spoke geometry');
const carbon=carbonFinish(),glass=glazingFinish();assert(carbon.map.image.data.length>0);assert.equal(carbon.map.colorSpace,T.SRGBColorSpace);assert(glass.transparent&&!glass.depthWrite);
const maps=roadDetailMaps({capabilities:{getMaxAnisotropy:()=>4}});assert.notEqual(maps.height,maps.roughness);for(const map of Object.values(maps)){assert.equal(map.colorSpace,T.NoColorSpace);assert.equal(map.anisotropy,4);assert(map.generateMipmaps);}
for(const key of ['spa','yas','singapore']){
 const data=preset(key),track=buildTrack(data),root=new T.Group(),world={data,track,root,settings:{quality:'performance'},ground:(x,z)=>terrainHeight(track,x,z)};
 const detail=addCircuitDetail(world),n=detail.userData.counts;assert(n.marbles>0&&n.marbles<=900);assert(n.grass<=2200);if(key==='singapore')assert.equal(n.grass,0);
 detail.traverse(o=>{if(o.isInstancedMesh){assert(o.count<=o.instanceMatrix.count);assert([...o.instanceMatrix.array].every(Number.isFinite));}});
}
console.log('R2 roof orientation, glazing, LOD spokes, linear road maps and bounded circuit instances passed.');

// Bonnet/fender edges must coincide, including the curved arch station peaks.
const {bodySkinPoint,deckPoint}=await import('../dist/renewal-surface.mjs');
for(const type of Object.keys(vehicleDesigns)){const d=dimensions[type],c=vehicleDesigns[type];for(const rear of [false,true])for(let i=0;i<=35;i++){const start=rear?-d.length/2:c.glass[2]+.08,end=rear?c.glass[3]-.08:d.length/2,z=start+(end-start)*i/35;for(const side of [-1,1]){const a=bodySkinPoint(type,d,side,z,1),b=deckPoint(type,d,side,z,rear);assert(Math.hypot(...a.map((v,k)=>v-b[k]))<1e-8,`${type} closed deck edge`);}}}
