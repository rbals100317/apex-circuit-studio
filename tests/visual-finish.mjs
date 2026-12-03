import assert from 'node:assert/strict';
import * as T from '../dist/three.module.js';
import {buildTrack,preset,cars} from '../dist/track.mjs';
import {kerbGeometry,rubberLine} from '../dist/circuit-finish.mjs';
import {laminatedWindow,sweptSplitter} from '../dist/body-finishing.mjs';
import {PhotographicRenderer} from '../dist/photographic-renderer.mjs';
import {makeCar} from '../dist/vehicles.mjs';
import {pitScenery} from '../dist/motorsport.mjs';
// Shape, pit clearance and target lifecycle checks; not a WebGL/browser render test.
const track=buildTrack(preset('monza')),left=track.width/2,right=left+.9,geo=kerbGeometry(track,left,right,.07),p=geo.attributes.position,c=geo.attributes.color;
assert(p.count>100);for(const v of p.array)assert(Number.isFinite(v));
for(let i=0;i<p.count;i+=8){const edge=new T.Vector3().fromBufferAttribute(p,i),crest=new T.Vector3().fromBufferAttribute(p,i+1);assert(crest.y-edge.y>.03,'Crest is raised above the painted edge');for(let j=1;j<8;j++)assert.deepEqual([c.getX(i+j),c.getY(i+j),c.getZ(i+j)],[c.getX(i),c.getY(i),c.getZ(i)],'Each slab retains a hard paint boundary');}
const line=rubberLine(track);assert(line.material.transparent&&!line.material.depthWrite);assert(line.geometry.attributes.uv.count===line.geometry.attributes.position.count);
const window=new T.Group();laminatedWindow(window,new T.MeshPhysicalMaterial({transparent:true,opacity:.3}),[[-.7,.8,.8],[.7,.8,.8],[.5,1.3,.1],[-.5,1.3,.1]]);window.updateMatrixWorld(true);
const ray=new T.Raycaster(new T.Vector3(0,1.05,2),new T.Vector3(0,0,-1));const hit=ray.intersectObject(window)[0];assert(hit&&hit.object.material.transparent,'Glazing centre stays transparent');assert(window.children.some(m=>!m.material.transparent),'Window has an opaque ceramic edge');
const split=new T.Group();sweptSplitter(split,new T.MeshStandardMaterial(),{length:4.6},1);assert.equal(split.children.length,1);const points=split.children[0].geometry.attributes.position;assert(Math.abs(points.getY(0)-points.getY(1)-.026)<1e-6);assert(points.getZ(80)>points.getZ(0)+.25,'Centre projects smoothly beyond corners');
for(const type of Object.keys(cars)){const model=makeCar(type,0x7d6f51,7,{preview:true});if(type!=='aether')assert.equal(model.userData.paint.color.getHex(),0x7d6f51,'AI body colour is not lost in a generic UV livery');assert(model.userData.paint.bumpScale<.001);}
// Supported presets reuse capped HDR targets; unsupported devices render directly.
const calls=[],renderer={extensions:{has:()=>true},capabilities:{maxSamples:4},getDrawingBufferSize(v){v.set(3840,2160);},setRenderTarget(t){calls.push(t);},render(s,c){calls.push([s,c]);}};
const finish=new PhotographicRenderer(renderer),scene=new T.Scene(),camera=new T.PerspectiveCamera(60,16/9,.035,30000);finish.setQuality('high');finish.render(scene,camera);assert.equal(finish.target.width,2560);assert.equal(finish.target.height,1440);assert.equal(calls.length,10);assert.equal(calls[0],finish.target);assert.equal(calls[2],finish.bloomA);assert.equal(calls[4],finish.bloomB);assert.equal(calls[6],finish.bloomA);assert.equal(calls[8],null);assert.equal(finish.bloomA.width,640);assert.equal(finish.bloomA.height,360);assert.equal(finish.target.texture.colorSpace,T.NoColorSpace,'The HDR target stays linear until the final pass');const target=finish.target;finish.render(scene,camera);assert.equal(finish.target,target);calls.length=0;finish.setQuality('performance');finish.render(scene,camera);assert.equal(calls.length,10);assert.equal(finish.target.width,1920);assert.equal(finish.target.samples,0);finish.dispose();
const fallback=new PhotographicRenderer({...renderer,extensions:{has:()=>false}});fallback.setQuality('ultra');assert(!fallback.enabled);fallback.dispose();
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};const world={root:new T.Group(),track,pitCrew:[],asphalt:new T.Texture(),asphaltRoughness:new T.Texture()};pitScenery(world);world.root.updateMatrixWorld(true);
// A ray from each bay mouth goes into a real bay, rather than meeting the old solid facade.
for(const distance of track.pit.bays){const q=track.pit.atDistance(distance),origin=q.p.clone().addScaledVector(q.normal,track.pit.side*4.2);origin.y+=2;ray.set(origin,q.normal.clone().multiplyScalar(track.pit.side));ray.far=3;assert.equal(ray.intersectObject(world.root).filter(h=>h.object.isMesh).length,0,'Pit garage mouth remains open');}
console.log('Raised hard-painted kerbs, glazing, swept splitter, 13 finishes, open pit bays and bounded HDR/performance fallback passed');
