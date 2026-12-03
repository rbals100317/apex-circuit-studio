import assert from 'node:assert/strict';
import * as T from '../dist/three.module.js';
import {bodyStation,sculptedQuarter} from '../dist/renewal-surface.mjs';
import {loftGeometry,wingGeometry} from '../dist/renewal-loft.mjs';
import {modelDimensions} from '../dist/vehicle-types.mjs';
import {vehicleDesigns,designRows} from '../dist/vehicle-designs.mjs';
import {createLandscape,asphaltTexture} from '../dist/renewal-world.mjs';
import {preset,buildTrack} from '../dist/track.mjs';
for(const type of Object.keys(vehicleDesigns)){
 const d=modelDimensions[type];for(const row of designRows(type,d)){const actual=bodyStation(type,d,row[0]);for(let k=1;k<4;k++)assert(Math.abs(actual[k]-row[k])<1e-7,type+' interpolated station');}
 for(let z=-d.length/2;z<=d.length/2;z+=.025){const a=bodyStation(type,d,z);assert(a.every(Number.isFinite));assert(a[1]>.4&&a[1]<1.2);}
 const a=new T.Group(),paint=new T.MeshStandardMaterial(),carbon=new T.MeshStandardMaterial();const shell=sculptedQuarter(a,paint,carbon,1,d,type,.5,-.3,.3);
 const n=shell.geometry.attributes.normal,p=shell.geometry.attributes.position;let normalX=0,count=0;for(let i=0;i<n.count;i++){if(p.getY(i)<.6){normalX+=n.getX(i);count++;}}
 assert(count&&normalX/count>.25,type+' outward flank normals');
}
for(const g of [loftGeometry([[-2,.1,.3,.05],[0,.4,.5,.2],[2,.1,.4,.04]],32),wingGeometry({detail:1})]){for(const key of ['position','normal','uv'])assert([...g.attributes[key].array].every(Number.isFinite));g.computeBoundingBox();assert(g.boundingBox.max.length()<5);g.dispose();}
const track=buildTrack(preset('speed')),world={track,data:preset('speed'),root:new T.Group(),center:track.center,settings:{quality:'performance'}};
createLandscape(world,3500);let instances=0;world.root.traverse(o=>{if(o.isInstancedMesh){instances++;assert(o.count>0);assert(o.count<=o.instanceMatrix.count);}if(o.geometry)assert([...o.geometry.attributes.position.array].every(Number.isFinite));});assert.equal(instances,2);assert(Number.isFinite(world.ground(0,0)));
const texture=asphaltTexture({capabilities:{getMaxAnisotropy:()=>4}});assert.equal(texture.anisotropy,4);assert.equal(texture.colorSpace,T.SRGBColorSpace);
console.log('R1: 16 body station profiles, outward normals, surface kernels, terrain and instanced foliage passed.');
