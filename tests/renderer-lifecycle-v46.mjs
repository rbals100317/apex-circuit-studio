import assert from 'node:assert/strict';
import * as T from '../dist/three.module.js';
import {PhotographicRenderer} from '../dist/photographic-renderer.mjs';
import {PlayerReflections} from '../dist/player-reflections.mjs';
import {RaceWeatherFX} from '../dist/weather-fx.mjs';
import {renderQuality} from '../dist/render-quality.mjs';
import {buildTrack,preset} from '../dist/track.mjs';
let draws=0;
const renderer={extensions:{has:()=>true},capabilities:{maxSamples:4},getDrawingBufferSize:v=>v.set(1920,1080),setRenderTarget(){},render(){draws++;}},scene=new T.Scene(),camera=new T.PerspectiveCamera(),finish=new PhotographicRenderer(renderer);
for(const quality of ['high','low','ultra','performance','cinema']){
 finish.setQuality(quality);draws=0;finish.render(scene,camera);
 if(['low','performance'].includes(quality)){assert.equal(draws,1);assert.equal(finish.target.width,1);assert.equal(finish.bloomA.width,1);const probe=new PlayerReflections({settings:{quality},renderer},{userData:{}});assert(!probe.enabled&&!probe.target);probe.update(1);probe.dispose();}
 else {assert.equal(draws,5);assert.equal(finish.target.width,1920);}
}
finish.dispose();
const track=buildTrack(preset('speed'));
for(const quality of ['low','performance','high']){const fx=new RaceWeatherFX({root:new T.Group(),track,settings:{quality,lighting:'night'}}),budget=renderQuality(quality);assert.equal(fx.lights.length,budget.nightLights);assert.equal(fx.drops.length,budget.rain);assert.equal(fx.sprayN,budget.spray);}
console.log('Direct rendering frees HDR buffers; quality restoration, reflection guards and weather pools passed (CPU API fixtures).');
