import * as T from './three.module.js';
// Deterministic, shared data maps. Linear height/roughness stay out of the sRGB path.
export function grainMap(kind,size=128){
 const data=new Uint8Array(size*size*4);let state=kind.length*1973;
 const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const n=random(),fine=random(),i=(y*size+x)*4;let v;
  if(kind==='paint')v=126+n*5;
  else if(kind==='rubber')v=116+n*19+Math.sin(y*.8)*2;
  else if(kind==='roughness')v=229+n*25;
  else if(kind==='concrete')v=155+n*34+(fine>.985?26:0);
  else if(kind==='grass')v=185+n*45+Math.sin(x*.13)*Math.cos(y*.17)*10;
  else v=69+n*24+(fine>.97?22:0);
  data[i]=data[i+1]=data[i+2]=v;data[i+3]=255;
 }
 const texture=new T.DataTexture(data,size,size);texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.needsUpdate=true;return texture;
}
let paintGrain,rubberGrain;
export function paintFinish(type,color){
 paintGrain??=grainMap('paint');paintGrain.repeat.set(44,96);
 return new T.MeshPhysicalMaterial({name:'Lacquered competition bodywork',color,metalness:type==='gt3_amg'?.58:.12,roughness:.24,clearcoat:1,clearcoatRoughness:.12,envMapIntensity:.92,bumpMap:paintGrain,bumpScale:.000045,side:T.DoubleSide});
}
export function rubberFinish(){rubberGrain??=grainMap('rubber');rubberGrain.repeat.set(5,2);return new T.MeshStandardMaterial({name:'Moulded racing rubber',color:0x202123,roughness:.96,bumpMap:rubberGrain,bumpScale:.0012});}
