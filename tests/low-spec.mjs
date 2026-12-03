import assert from 'node:assert/strict';
import * as T from '../dist/three.module.js';
import {renderQuality,canvasPixelRatio,applyCarQuality,FrameBudget} from '../dist/render-quality.mjs';
import {makeCar,applyVehicleDamage,updateTyreVisuals} from '../dist/vehicles.mjs';
import {partsFor,damageDetailedParts,partMissing} from '../dist/vehicle-parts.mjs';
import {RaceSim} from '../dist/race.mjs';
import {buildTrack,preset,cars} from '../dist/track.mjs';
import {PhotographicRenderer} from '../dist/photographic-renderer.mjs';
import {PlayerReflections} from '../dist/player-reflections.mjs';
import {RaceWeatherFX} from '../dist/weather-fx.mjs';
import {atmosphere,createLandscape} from '../dist/visuals.mjs';
import {MotorsportFX} from '../dist/motorsport.mjs';
import {roadsideVegetation} from '../dist/roadside-detail.mjs';
import {createRoadMaterial} from '../dist/racing-surfaces.mjs';
import {DebrisView} from '../dist/debris-view.mjs';
import {setCockpitView,cockpitPose} from '../dist/cockpit.mjs';
import {loadPreferences,savePreferences} from '../dist/race-storage.mjs';
const profile=renderQuality('low');assert(!profile.post&&!profile.reflections&&!profile.shadows&&!profile.staticEnvironment);
for(const [w,h,dpr] of [[1920,1080,1],[3840,2160,2],[800,600,1]])for(const scale of [1,.6]){const ratio=canvasPixelRatio('low',w,h,dpr,scale);assert(Math.max(w,h)*ratio<=1280);assert(ratio>0&&ratio<=.85);}
const frame=new FrameBudget('low');for(let i=0;i<2500;i++)frame.update(1/25);assert.equal(frame.scale,.6);
let calls=0;const renderer={extensions:{has:()=>true},capabilities:{maxSamples:4},getDrawingBufferSize:v=>v.set(1920,1080),setRenderTarget(){},render(){calls++;}};
const finish=new PhotographicRenderer(renderer),scene=new T.Scene(),camera=new T.PerspectiveCamera();finish.setQuality('high');finish.render(scene,camera);assert.equal(finish.target.width,1920);finish.setQuality('low');assert.equal(finish.target.width,1);assert.equal(finish.bloomA.width,1);calls=0;finish.render(scene,camera);assert.equal(calls,1);assert(!finish.enabled);finish.setQuality('ultra');finish.render(scene,camera);assert(finish.enabled&&finish.target.width===1920);finish.dispose();
const probe=new PlayerReflections({settings:{quality:'low'},renderer},{userData:{}});assert(!probe.enabled&&!probe.target);probe.update(2);probe.dispose();
const track=buildTrack(preset('speed'));let fullN=0,lowN=0;
function vertices(model){let n=0;model.traverse(o=>{if(o.isMesh)n+=o.geometry.attributes.position.count;});return n;}
for(const type of Object.keys(cars)){const model=makeCar(type,0xffffff,0,{lowSpec:true}),full=makeCar(type,0xffffff,0),sim=new RaceSim(track,{car:type,count:0,laps:3}),v=sim.player;lowN+=vertices(model);fullN+=vertices(full);assert(vertices(model)<vertices(full)*.55);assert.equal(model.levels.length,2);model.traverse(o=>{if(o.isMesh){assert(!o.material.isMeshPhysicalMaterial);for(const x of o.geometry.attributes.position.array)assert(Number.isFinite(x));}});assert.deepEqual(Object.keys(model.userData.parts).sort(),partsFor(type).map(d=>d.key).sort());assert(model.userData.cockpit);assert(cockpitPose(model).eye.toArray().every(Number.isFinite));applyCarQuality(model,'low',true);assert(!model.autoUpdate&&model.levels[0].object.visible);
 v.tyres.FL.puncture=true;updateTyreVisuals(model,v);assert.equal(model.userData.wheels.find(w=>w.userData.tyreKey==='FL').scale.y,.72);
 damageDetailedParts(v,.9,-1,true);v.damageRevision++;applyVehicleDamage(model,v);for(const d of partsFor(type))if(partMissing(v,d.key))assert(model.userData.parts[d.key].every(o=>!o.visible));v.detached.engineCover=true;v.damageRevision++;applyVehicleDamage(model,v);setCockpitView(model,true);setCockpitView(model,false);assert(!model.userData.parts.engineCover[0].visible);const debris=new DebrisView(new T.Group(),[model]);debris.sync([{id:1,owner:0,key:'rearWing',p:{x:0,y:0,z:0},r:{x:0,y:0,z:0}}]);assert(debris.objects.size===1);debris.sync([]);v.pitWork='repair';sim.beginService(v);sim.service(v,50);applyVehicleDamage(model,v);assert(Object.values(model.userData.parts).flat().every(o=>o.visible));
 const ai=makeCar(type,0xff0000,1,{lowSpec:true});applyCarQuality(ai,'low');assert(ai.autoUpdate&&!ai.userData.cockpit&&ai.levels[1].distance===45);}
const root=new T.Group(),asphalt=new T.Texture(),world={root,track,settings:{quality:'low',lighting:'night'},asphalt,roadMaps:{normal:new T.Texture()},scene:new T.Scene(),hemi:new T.HemisphereLight(),sun:new T.DirectionalLight()};world.scene.fog=new T.FogExp2();const road=createRoadMaterial(world);assert(!road.isMeshPhysicalMaterial&&!road.normalMap&&!road.userData.roadSSR);root.add(new T.Mesh(new T.PlaneGeometry(20,20),road));const weather=new RaceWeatherFX(world);assert.equal(weather.lights.length,2);assert.equal(weather.drops.length,160);assert.equal(weather.sprayN,80);const v=new RaceSim(track,{car:'formula',count:0,laps:3}).player;weather.update(.1,{kind:'rain',wetness:1,rain:1},[v],camera);assert(weather.rain.visible&&weather.rain.geometry.drawRange.count===320);
const vegetationWorld={root:new T.Group(),track,data:{...preset('speed'),environment:'alpine'},settings:{quality:'low'},center:track.center,ground:()=>0};roadsideVegetation(vegetationWorld,1900);assert(vegetationWorld.vegetationStats.trees<=140&&vegetationWorld.vegetationStats.grass<=450);
const storage={value:null,setItem(k,v){this.value=v;},getItem(){return this.value;}};savePreferences({quality:'low'},storage);assert.equal(loadPreferences(storage).quality,'low');
console.log({lowVertices:lowN,fullVertices:fullN,reduction:Math.round((1-lowN/fullN)*100)+'%',preserved:'14 classes / cockpit / parts / puncture / detachment / debris / repair',directRender:'one scene draw; no post/probe',qa:'CPU/API fixtures, not FPS'});

// LOW atmosphere skips the environment cube bake entirely.
world.renderer=new Proxy({},{get(){throw Error('Unexpected environment capture');}});atmosphere(world,{quality:'low',lighting:'night',weather:'rain'});assert.equal(world.scene.environment,null);assert.equal(world.sky.material.defines.CLOUD_OCTAVES,2);
createLandscape(vegetationWorld,1900);const land=vegetationWorld.root.children.find(o=>o.geometry?.type==='PlaneGeometry');assert.equal(land.geometry.parameters.widthSegments,64);
globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})};const effects=new MotorsportFX(new T.Group(),track,profile.effectsScale);assert.equal(effects.dust.n,220);assert.equal(effects.skidCount,154);for(let i=0;i<400;i++)effects.sparks.emit({x:0,y:0,z:0},{x:1,y:2,z:0},1);effects.event({kind:'impact',vehicle:0,strength:30,debrisIds:[1],p:{x:0,y:0,z:0}},[],[]);effects.update(.016,[],camera);for(const x of effects.sparks.pos)assert(Number.isFinite(x));delete globalThis.document;
console.log('LOW atmosphere skips cube capture; coarse terrain and bounded effect pools passed.');
