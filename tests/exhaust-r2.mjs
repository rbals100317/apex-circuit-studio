import assert from 'node:assert/strict';
import * as T from '../dist/three.module.js';
import {stepExhaust} from '../dist/exhaust-events-r2.mjs';
import {exhaustPorts} from '../dist/exhaust-layout-r2.mjs';
import {ExhaustFX} from '../dist/exhaust-fx-r2.mjs';
import {engineProfiles} from '../dist/powertrain.mjs';
import {vehicleSpecs} from '../dist/vehicle-types.mjs';
for(const fps of [30,60,120]){
 const v={id:0,type:'gt3_mclaren',speed:40,throttle:1,powertrain:{rpm:6500,load:1,serial:0}};
 const p=engineProfiles[v.type];for(let i=0;i<fps*6;i++)stepExhaust(v,p,1/fps);
 assert.equal(v.exhaustFX.serial,0,'Steady throttle does not constantly pop');v.throttle=0;
 stepExhaust(v,p,1/fps);assert(v.exhaustFX.flame>0);
 for(let i=0;i<fps;i++)stepExhaust(v,p,1/fps);assert.equal(v.exhaustFX.serial,3);assert.equal(v.exhaustFX.flame,0);
 const before=JSON.stringify(v.exhaustFX);stepExhaust(v,p,0);assert.equal(JSON.stringify(v.exhaustFX),before);
 v.throttle=1;for(let i=0;i<fps;i++)stepExhaust(v,p,1/fps);v.retired=true;v.throttle=0;stepExhaust(v,p,1/fps);assert.equal(v.exhaustFX.flame,0);assert.equal(v.exhaustFX.remaining,0);
}
for(const type of Object.keys(vehicleSpecs)){
 const v={type,speed:40,throttle:1,powertrain:{rpm:7000,load:1,serial:0}};for(let i=0;i<400;i++)stepExhaust(v,engineProfiles[type],1/60);v.throttle=0;stepExhaust(v,engineProfiles[type],1/60);
 if(type==='formula_e'){assert.equal(exhaustPorts(type).length,0);assert.equal(v.exhaustFX.serial,0);}else assert(exhaustPorts(type).length>0);
 for(const port of exhaustPorts(type))assert([...port.p,...port.direction].every(Number.isFinite));
}
const root=new T.Group(),fx=new ExhaustFX(root,true),model=new T.Group(),exhaust=new T.Group();model.add(exhaust);model.userData.parts={exhaust:[exhaust]};model.position.set(10,1,20);model.rotation.y=Math.PI/2;
const v={id:0,type:'gt3_amg',x:10,z:20,exhaustFX:{flame:.8,clock:1}},camera={position:new T.Vector3(10,2,25)};
fx.update([v],[model],camera);assert.equal(fx.outer.count,2);const matrix=new T.Matrix4(),point=new T.Vector3();fx.outer.getMatrixAt(0,matrix);point.setFromMatrixPosition(matrix);const expected=new T.Vector3(...exhaustPorts(v.type)[0].p).applyMatrix4(exhaust.matrixWorld);assert(point.distanceTo(expected)<.02,'Flame follows side exhaust and car rotation');
exhaust.userData.detached=true;fx.update([v],[model],camera);assert.equal(fx.outer.count,0);exhaust.userData.detached=false;v.type='formula_e';fx.update([v],[model],camera);assert.equal(fx.outer.count,0);fx.dispose();assert.equal(root.children.length,0);
console.log('Exhaust lift/shift events, frame-rate consistency, EV/pit/retirement exclusion and transformed side-exit anchors passed.');
