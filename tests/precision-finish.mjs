import assert from 'node:assert/strict';
import * as T from '../dist/three.module.js';
import {precisionBox} from '../dist/precision-geometry.mjs';
import {box} from '../dist/vehicle-geometry.mjs';
import {PlayerReflections} from '../dist/player-reflections.mjs';
import {makeCar,updateTyreVisuals} from '../dist/vehicles.mjs';
import {RaceSim} from '../dist/race.mjs';
import {buildTrack,preset} from '../dist/track.mjs';
// Physical dimensions survive beveling. Coincident face seams share normals.
for(const dimensions of [[1,.4,.2],[.06,.1,.3],[2,.018,.5]]){
 const geometry=precisionBox(...dimensions);assert.equal(precisionBox(...dimensions),geometry);geometry.computeBoundingBox();const size=geometry.boundingBox.getSize(new T.Vector3());dimensions.forEach((d,i)=>assert(Math.abs(size.getComponent(i)-d)<1e-6));
 const p=geometry.attributes.position,n=geometry.attributes.normal,seams=new Map();for(let i=0;i<p.count;i++){const pos=new T.Vector3().fromBufferAttribute(p,i),normal=new T.Vector3().fromBufferAttribute(n,i);assert(Math.abs(normal.length()-1)<1e-6);assert(normal.dot(pos)>0);const key=pos.toArray().map(v=>v.toFixed(6)).join(':');if(seams.has(key))assert(normal.distanceTo(seams.get(key))<1e-6);else seams.set(key,normal);}
 const ix=geometry.index;for(let i=0;i<ix.count;i+=3){const a=new T.Vector3().fromBufferAttribute(p,ix.getX(i)),b=new T.Vector3().fromBufferAttribute(p,ix.getX(i+1)),c=new T.Vector3().fromBufferAttribute(p,ix.getX(i+2)),normal=new T.Vector3().fromBufferAttribute(n,ix.getX(i));assert(b.sub(a).cross(c.sub(a)).dot(normal)>0,'Outward triangle winding');}
}
const hi=new T.Group(),far=new T.Group(),mat=new T.MeshStandardMaterial();hi.userData.modelDetail=1;far.userData.modelDetail=.2;box(hi,mat,[0,0,0],[1,.1,.5]);box(far,mat,[0,0,0],[1,.1,.5]);assert(hi.children[0].geometry.userData.bevelRadius>0);assert(!far.children[0].geometry.userData.bevelRadius);assert(hi.children[0].geometry.attributes.position.count>far.children[0].geometry.attributes.position.count);
// One face per update, complete cycles only, state restored on success/error.
for(const quality of ['high','ultra','performance'])for(const supported of [true,false]){
 const oldTarget={},paint=new T.MeshPhysicalMaterial(),oldMap=new T.Texture();paint.envMap=oldMap;const model=new T.Group();model.position.set(8,2,4);model.userData.paint=paint;let captures=0,face=-1,fail=false,restores=0;
 const world={settings:{quality},scene:new T.Scene(),sky:new T.Group(),renderer:{coordinateSystem:T.WebGLCoordinateSystem,xr:{enabled:true},extensions:{has:()=>supported},shadowMap:{autoUpdate:true},getRenderTarget:()=>oldTarget,getActiveCubeFace:()=>3,getActiveMipmapLevel:()=>2,setRenderTarget(t,f,m){if(t===oldTarget){assert.equal(f,3);assert.equal(m,2);restores++;}else face=f;},render(){captures++;assert(!model.visible&&!world.renderer.shadowMap.autoUpdate&&!world.renderer.xr.enabled);assert.equal(world.sky.scale.x,.045);if(fail)throw Error('capture failure');}}};world.sky.position.set(2,3,4);world.sky.scale.setScalar(3);const probe=new PlayerReflections(world,model);
 if(!supported){assert(!probe.enabled&&!probe.target);probe.update(5);probe.dispose();continue;}
 assert.equal(probe.target.width,quality==='ultra'?256:128);probe.update(.2);assert.equal(captures,0);for(let i=0;i<6;i++){probe.update(i===0?.2:.016);assert.equal(captures,i+1);assert.equal(face,i);if(i<5)assert.equal(paint.envMap,oldMap);assert(model.visible&&world.renderer.shadowMap.autoUpdate&&world.renderer.xr.enabled);assert.deepEqual(world.sky.position.toArray(),[2,3,4]);assert.deepEqual(world.sky.scale.toArray(),[3,3,3]);}assert.equal(paint.envMap,probe.target.texture);assert.equal(restores,6);probe.update(.01);assert.equal(captures,6);
 fail=true;assert.throws(()=>probe.update(3),/capture failure/);assert(model.visible&&world.renderer.shadowMap.autoUpdate&&world.renderer.xr.enabled);assert.equal(probe.face,0);assert.deepEqual(world.sky.position.toArray(),[2,3,4]);let disposed=false;probe.target.addEventListener('dispose',()=>disposed=true);probe.dispose();assert(disposed&&!probe.enabled);assert.equal(paint.envMap,oldMap);
}
const model=makeCar('aether',0x11191d),other=makeCar('formula',0xffffff,1),sim=new RaceSim(buildTrack(preset('speed')),{car:'aether',count:0,laps:1}),v=sim.player,rotors=model.userData.animatedWheels.map(w=>w.userData.rotorMaterial).filter(Boolean);assert(rotors.every(m=>m.emissiveIntensity===0));assert.equal(new Set(rotors).size,4);
v.speed=90;v.brakeInput=1;for(let i=0;i<600;i++)updateTyreVisuals(model,v,1/60);assert(rotors.every(m=>m.emissiveIntensity>0));assert(other.userData.animatedWheels.filter(w=>w.userData.rotorMaterial).every(w=>w.userData.rotorMaterial.emissiveIntensity===0));v.speed=100;v.brakeInput=0;for(let i=0;i<36000;i++)updateTyreVisuals(model,v,1/60);assert(rotors.every(m=>m.emissiveIntensity===0));
console.log('Physical bevel dimensions/normals/winding and distance LODs; bounded reflection lifecycle/fallback; independent brake heat/glow/cooling passed (CPU fixtures, not a GPU render)');
