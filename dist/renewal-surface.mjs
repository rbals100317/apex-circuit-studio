import * as T from './three.module.js';
import {designRows,intakeOutline} from './vehicle-designs.mjs';
import {openingSurface} from './body-openings.mjs';
import {surface} from './vehicle-geometry.mjs';

// R1 body foundation: shape-preserving Hermite longitudinal stations + analytic
// shoulder cross-sections. Millimetre panel gaps share identical boundary normals.
const cache=new Map();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function stations(type,d){
 if(cache.has(type))return cache.get(type);
 const raw=designRows(type,d).sort((a,b)=>a[0]-b[0]);
 const rows=raw.filter((p,i)=>!i||p[0]-raw[i-1][0]>1e-5);
 const slopes=rows.map((r,i)=>r.map((_,k)=>{
  if(k===0)return 1;
  const a=rows[Math.max(0,i-1)],b=rows[Math.min(rows.length-1,i+1)];
  const left=i?(r[k]-a[k])/(r[0]-a[0]):(b[k]-r[k])/(b[0]-r[0]);
  const right=i<rows.length-1?(b[k]-r[k])/(b[0]-r[0]):left;
  return left*right<=0?0:2*left*right/(left+right);
 }));
 const out={rows,slopes};cache.set(type,out);return out;
}
export function bodyStation(type,d,z){
 const {rows,slopes}=stations(type,d);z=clamp(z,rows[0][0],rows.at(-1)[0]);let i=0;
 while(i<rows.length-2&&rows[i+1][0]<z)i++;
 const a=rows[i],b=rows[i+1],h=b[0]-a[0],t=(z-a[0])/h,t2=t*t,t3=t2*t;
 return a.map((v,k)=>k===0?z:(2*t3-3*t2+1)*v+(t3-2*t2+t)*h*slopes[i][k]+(-2*t3+3*t2)*b[k]+(t3-t2)*h*slopes[i+1][k]);
}
function skin(type,d,side,z,t){
 const [,w,top,inner]=bodyStation(type,d,z);
 const cut=Math.max(.225,...[d.front,d.rear].map(ax=>{const dz=z-ax;return Math.abs(dz)<.468?.37+Math.sqrt(Math.max(0,.468**2-dz*dz)):.225;}));
 const shoulder=Math.max(top-.085,cut+.045),knee=.63;
 let x,y;
 if(t<=knee){const u=t/knee;y=cut+(shoulder-cut)*u;x=w-.035+.041*Math.sin(u*Math.PI*.92)-.009*u;}
 else {const u=(t-knee)/(1-knee),ease=u*u*(3-2*u);x=(w-.024)*(1-ease)+inner*ease;y=shoulder+(top+.016-shoulder)*Math.sin(u*Math.PI*.85)-.065*u*u;}
 return [side*x,y,z];
}
export function quarterSurfacePoint(type,d,side,z,y,lift=.004){
 let lo=0,hi=.70;for(let i=0;i<20;i++){const t=(lo+hi)/2;if(skin(type,d,side,z,t)[1]<y)lo=t;else hi=t;}
 const p=skin(type,d,side,z,(lo+hi)/2);return [p[0]+side*lift,y,z];
}
export function sculptedQuarter(group,paint,carbon,side,d,type,detail,start=-d.length/2,end=d.length/2){
 const steps=Math.max(8,Math.round((detail===1?140:detail===.5?64:28)*(end-start)/d.length)),cross=detail===1?28:detail===.5?14:7;
 // Add explicit wheel opening extrema to keep even distant silhouettes clear.
 const zs=Array.from({length:steps+1},(_,i)=>start+(end-start)*i/steps);
 for(const ax of [d.front,d.rear])for(const v of [ax-.468,ax,ax+.468])if(v>start&&v<end)zs.push(v);
 zs.sort((a,b)=>a-b);const verts=[],ix=[];
 for(let i=0;i<zs.length;i++)for(let j=0;j<=cross;j++){
  verts.push(skin(type,d,side,zs[i],j/cross));
  if(i<zs.length-1&&j<cross){const a=i*(cross+1)+j;const tri=[a,a+cross+1,a+1,a+1,a+cross+1,a+cross+2];if(side>0)for(let k=0;k<tri.length;k+=3)[tri[k+1],tri[k+2]]=[tri[k+2],tri[k+1]];ix.push(...tri);}
 }
 const shell=openingSurface(group,paint,verts,ix,[intakeOutline(type)],[2,1]);shell.name='R1 continuous body skin';
 // Deep wheel wells are separate from the reflective exterior.
 for(const ax of [d.front,d.rear])if(ax>=start&&ax<=end){const points=[],indices=[],N=detail===1?48:20;
  for(let i=0;i<=N;i++){const a=i/N*Math.PI;for(const x of [d.width-.31,d.width-.008])points.push([side*x,.37+Math.sin(a)*.465,ax+Math.cos(a)*.465]);if(i<N){const k=i*2;indices.push(k,k+2,k+1,k+1,k+2,k+3);}}
  surface(group,carbon,points,indices).name='R1 recessed wheelhouse';
 }
 return shell;
}
