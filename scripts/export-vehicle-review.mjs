// Export the real game meshes, with world transforms baked, for offline geometry QA.
import fs from 'node:fs';
import * as T from '../dist/three.module.js';
import {makeCar} from '../dist/vehicles.mjs';
import {vehicleSpecs} from '../dist/vehicle-types.mjs';
const out=process.argv[2],types=process.argv.slice(3);
fs.mkdirSync(out,{recursive:true});
for(const type of types.length?types:Object.keys(vehicleSpecs)){
 const model=makeCar(type,vehicleSpecs[type].color,0,{preview:true});model.updateMatrixWorld(true);
 const meshes=[],textures={};model.userData.high.traverseVisible(o=>{
  if(!o.isMesh)return;const geo=o.geometry.clone().applyMatrix4(o.matrixWorld),p=Array.from(geo.attributes.position.array),indices=geo.index?Array.from(geo.index.array):Array.from({length:p.length/3},(_,i)=>i),m=o.material;
  const color=m.color.toArray(),em=m.emissive?.clone().multiplyScalar(m.emissiveIntensity??0).toArray()??[0,0,0];let owner=o;while(owner&&!owner.userData.partKey)owner=owner.parent;
  if(m.map?.image?.data&&!textures[m.map.uuid]){const im=m.map.image;textures[m.map.uuid]={width:im.width,height:im.height,data:Array.from(im.data),repeat:m.map.repeat.toArray()};}
  meshes.push({materialName:m.name,map:m.map?.image?.data?m.map.uuid:null,uv:geo.attributes.uv?Array.from(geo.attributes.uv.array):null,name:owner?.userData.partKey??o.name??'chassis',p,n:Array.from(geo.attributes.normal.array),indices,color,em,metalness:m.metalness??0,roughness:m.roughness??.5,alpha:m.transparent?m.opacity:1,paint:m===model.userData.paint});geo.dispose();
 });
 fs.writeFileSync(out+'/'+type+'.json',JSON.stringify({type,meshes,textures}));
 console.log(type,meshes.length,'meshes',meshes.reduce((n,m)=>n+m.indices.length/3,0),'triangles');
}
