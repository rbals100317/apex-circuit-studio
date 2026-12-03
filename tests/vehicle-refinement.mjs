import assert from 'node:assert/strict';
import * as T from '../dist/three.module.js';
import {cars} from '../dist/track.mjs';
import {makeCar} from '../dist/vehicles.mjs';
import {singleSeaterFit} from '../dist/cockpit-fit.mjs';
import {panel} from '../dist/vehicle-geometry.mjs';
import {ventedHood} from '../dist/body-refinement.mjs';
import {gt3Types} from '../dist/vehicle-types.mjs';
const prior={formula:1.3604775667190552,indycar:1.2066214084625244,formula_e:1.2380345857143402};
for(const [type,fit] of Object.entries(singleSeaterFit)){
 const model=makeCar(type,cars[type].color);for(const node of model.userData.parts.halo){const box=new T.Box3().setFromObject(node);assert(box.max.y<prior[type]-.06,'Every protection LOD is lower');assert(box.max.y<=1.20);assert(box.min.y>.65,'Mounts remain on tub');}
 const top=new T.Box3().setFromObject(model.userData.parts.halo[0]).max.y,helmetTop=fit.eye-.02+.175;
 assert(top-helmetTop>.015&&top-helmetTop<.08,'Small positive helmet clearance');assert.equal(model.userData.cockpit.eye.y,fit.eye);assert.equal(model.userData.parts.halo[0].scale.y,1,'No origin-based whole-halo scaling');
 console.log(type,{before:prior[type],after:top,reductionCm:(prior[type]-top)*100,helmetClearanceCm:(top-helmetTop)*100});
}
// Pentagonal and hexagonal panels used to discard their last corners.
const group=new T.Group(),paint=new T.MeshStandardMaterial({side:T.DoubleSide}),carbon=paint.clone(),black=paint.clone();
for(const n of [3,5,6]){const points=Array.from({length:n},(_,i)=>[Math.cos(i/n*Math.PI*2),Math.sin(i/n*Math.PI*2),0]),mesh=panel(group,paint,points);assert.equal(mesh.geometry.index.count,(n-2)*3);assert.equal(new Set(mesh.geometry.index.array).size,n);}
const hood=new T.Group(),skin=ventedHood(hood,{paint,carbon,black},[[.8,.6,.8],[1.7,.6,.8]],[{u1:.25,u2:.70,z1:1,z2:1.5}],1);hood.updateMatrixWorld(true);
const ray=new T.Raycaster(new T.Vector3(.27,1.4,1.237),new T.Vector3(0,-1,0),0,2);assert.equal(ray.intersectObject(skin).length,0,'Actual opening in bonnet mesh');
const floor=hood.children.find(n=>n.userData.ventDepth);assert.equal(floor.userData.ventDepth,.065);const hit=ray.intersectObject(floor)[0];assert(hit&&hit.point.y<.78,'Recess floor is below outer skin');
ray.set(new T.Vector3(0,1.4,1.237),new T.Vector3(0,-1,0));assert(ray.intersectObject(skin).length>0,'Bonnet bridge stays solid');
for(const type of gt3Types){const model=makeCar(type,cars[type].color);const hood=model.userData.parts.hood[0],materialKinds=new Set();hood.traverse(o=>{if(o.isMesh)materialKinds.add(o.material)});assert(materialKinds.size>=3,type+' has paint, cavity and louvres');}
console.log('Lower fitted protection / complete polygons / true vent openings and recessed floors passed');
