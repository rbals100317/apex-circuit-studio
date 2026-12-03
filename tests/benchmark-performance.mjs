// CPU microbenchmarks, not browser FPS. One warmup + median of five runs.
import {performance} from 'node:perf_hooks';
import {RaceSim} from '../dist/race.mjs';
import {preset,buildTrack} from '../dist/track.mjs';
import {RaceWeatherFX} from '../dist/weather-fx.mjs';
import * as T from '../dist/three.module.js';
const track=buildTrack(preset('speed'));const median=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)];
const fresh=()=>new RaceSim(track,{mode:'control',car:'formula',count:39,mixed:true,laps:30,difficulty:.9,weather:'clear',damage:false,seed:7391,aiMistakes:false});
const s=fresh(),root=new T.Group(),w={root,track,settings:{lighting:'night',quality:'high'},scene:{fog:{}},hemi:{},sun:{},asphalt:new T.Texture()},fx=new RaceWeatherFX(w),camera=new T.PerspectiveCamera();
function measure(fn){fn();return median(Array.from({length:5},()=>{const start=performance.now();fn();return performance.now()-start;}));}
const capture=measure(()=>{for(let i=0;i<1000;i++){s.time+=.1;s.control.capture(true);}});
const weather=measure(()=>{for(let i=0;i<3000;i++)fx.update(1/60,s.weather,s.vehicles,camera);});
const beforeStep=measure(()=>{for(let i=0;i<20000;i++)s.control.beforeStep(1/60);});
const simulation=measure(()=>{const race=fresh();for(let i=0;i<1800;i++){race.step(1/60);race.events.length=0;}});
console.log(JSON.stringify({capture1000ms:capture,dryNight3000framesMs:weather,greenBeforeStep20000ms:beforeStep,simulation40cars30secMs:simulation}));
