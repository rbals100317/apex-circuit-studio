import * as T from './three.module.js';
import {part,box,oval,panel,tube,loft,surface,wing,honeycomb} from './vehicle-geometry.mjs';
import {sculptedQuarter,quarterSurfacePoint} from './renewal-surface.mjs';
import {openingSurface} from './body-openings.mjs';
import {ventedHood,curvedBodyPatch} from './body-refinement.mjs';
import {laminatedWindow} from './body-finishing.mjs';
import {designFor,sampleDesign,intakeOutline,pointInOutline} from './vehicle-designs.mjs';

// The same authored assemblies are used on track, in the garage and as debris.
// Cavity walls, panel returns and lenses are actual geometry rather than paint.
function recess(g,outline,depth,m,detail,{mesh=false,frame=true}={}){
 const center=outline.reduce((a,p)=>a.map((v,k)=>v+p[k]/outline.length),[0,0,0]);
 const inner=outline.map(p=>p.map((v,k)=>center[k]+(v-center[k])*.92+depth[k]*.18));
 const back=outline.map(p=>p.map((v,k)=>center[k]+(v-center[k])*.83+depth[k]));
 for(let i=0;i<outline.length;i++){const j=(i+1)%outline.length;panel(g,frame?m.paint:m.carbon,[outline[i],outline[j],inner[j],inner[i]]);panel(g,m.carbon,[inner[i],inner[j],back[j],back[i]]);}
 panel(g,m.black,back);if(detail===1&&frame)tube(g,m.carbon,[...inner,inner[0]],.004,.5);
 if(mesh&&detail===1){const xs=back.map(p=>p[0]),ys=back.map(p=>p[1]);honeycomb(g,m.alloy,[center[0],center[1],center[2]+depth[2]],[Math.max(...xs)-Math.min(...xs)-.05,Math.max(...ys)-Math.min(...ys)-.07,.006],detail);}
 return back;
}
function facePoly(g,xy,z,m,depth=.095,detail=1){(g.userData.frontOpenings??=[]).push(xy);return recess(g,xy.map(([x,y])=>[x,y,z-Math.abs(x)*.025]),[0,0,-depth],m,detail);}
function fascia(p,c,d,m,detail){
 const L=d.length/2,z=L+.008,b=p.frontBumper,k=c.face,{paint,carbon,black,lamp,brake,alloy}=m;
 b.userData.designFeature=k+' dedicated fascia';
 // Independent upper brow, side returns and bottom bumper: no solid block behind openings.
 const noseY=c.shoulder[5];part(b,loft([[L-.22,d.width*.88,noseY-.06,.065],[L-.035,d.width*c.nose,noseY-.075,.055],[L+.018,d.width*c.nose*.94,noseY-.105,.028]],detail===1?40:20),paint);
 for(const s of [-1,1]){
  part(b,loft([[L-.25,.065,.43,.19],[L-.05,.060,.40,.16],[L+.018,.035,.38,.10]],20),paint,[s*(d.width*c.nose-.04),0,0]);
  const l=p[s>0?'lightLeft':'lightRight'],pts=a=>a.map(([x,y,zz=0])=>[s*x,y-(k==='audi'?.085:k==='mclaren'?.08:0),z+zz]);
  const lens=(a)=>{const outline=pts(a),center=outline.reduce((v,p)=>v.map((q,k)=>q+p[k]/outline.length),[0,0,0]);recess(l,outline,[0,0,-.045],m,detail);const o=panel(l,black,outline.map(p=>p.map((q,k)=>center[k]+(q-center[k])*.955+(k===2?.004:0))));tube(l,carbon,[...outline,outline[0]],.005,detail);return o;};
  const led=(a,r=.011)=>tube(l,lamp,pts(a),r,detail);
  if(k==='porsche'){
   const assembly=new T.Group();l.add(assembly);assembly.position.set(s*.75,.80,L-.23);assembly.rotation.x=-.42;
   oval(assembly,carbon,[0,0,0],[.187,.215,.052]);oval(assembly,black,[0,0,.025],[.166,.191,.032]);
   part(assembly,new T.TorusGeometry(.154,.009,6,detail===1?48:20),lamp,[0,0,.052],[1,1.14,1]);
   for(const x of [-.058,.058])for(const y of [-.064,.064]){oval(assembly,alloy,[x,y,.045],[.038,.038,.018]);oval(assembly,lamp,[x,y,.060],[.024,.024,.012]);}
   facePoly(b,[[s*.58,.31],[s*.90,.33],[s*.87,.53],[s*.57,.52]],z,m,.11,detail);
  }else if(k==='mclaren'){
   const eye=[[.47,.64,-.010],[.54,.75,-.065],[.81,.83,-.19],[.93,.76,-.13],[.91,.60,-.025],[.73,.56,.008]];
   recess(l,pts(eye),[0,-.025,-.10],m,detail,{frame:false});panel(l,black,pts(eye).map(a=>[a[0],a[1],a[2]+.006]));
   led([[.52,.665,.010],[.63,.715,-.035],[.77,.758,-.105],[.88,.744,-.103]],.010);
   if(detail>=.5)for(let i=0;i<3;i++)oval(l,lamp,[s*(.64+i*.075),.584+i*.022,z-.025-i*.041],[.018,.015,.012]);
  }else if(k==='audi'){
   lens([[.50,.77,.005],[.59,.86,-.055],[.91,.82,-.06],[.91,.71,.005],[.69,.72,.02]]);
   led([[.53,.785,.020],[.66,.785,.020],[.70,.743,.025],[.89,.744,.020]],.010);
   for(let j=0;j<3;j++)box(l,lamp,[s*(.65+j*.07),.723,z-.002],[.041,.023,.021]);
   facePoly(b,[[s*.66,.29],[s*.91,.32],[s*.89,.60],[s*.66,.59]],z+.01,m,.13,detail);
   for(let j=0;j<3;j++)box(b,carbon,[s*.78,.36+j*.075,z-.006],[.23,.014,.040]);
  }else if(k==='mustang'){
   lens([[.57,.79,.018],[.60,.89,-.01],[.95,.87,-.04],[.93,.77,.02]]);
   for(let i=0;i<3;i++){box(l,lamp,[s*(.66+i*.103),.833,z+.017-i*.008],[.073,.025,.018]);box(l,alloy,[s*(.66+i*.103),.801,z+.017-i*.008],[.068,.013,.015]);}
   facePoly(b,[[s*.70,.28],[s*.94,.31],[s*.92,.58],[s*.73,.57]],z,m,.14,detail);
  }else if(k==='bmw'){
   lens([[.48,.86,.016],[.93,.88,-.03],[.94,.74,.01],[.49,.75,.026]]);
   for(const x of [.61,.80])led([[x-.045,.845,.036],[x,.768,.037],[x+.050,.84,.032]],.012);
   facePoly(b,[[s*.07,.30],[s*.30,.28],[s*.41,.70],[s*.33,.88],[s*.075,.87]],z+.02,m,.14,detail);
   if(detail>=.5)for(let i=0;i<6;i++)box(b,carbon,[s*.22,.35+i*.078,z-.012],[.20,.009,.025]);
   facePoly(b,[[s*.60,.29],[s*.92,.31],[s*.91,.59],[s*.60,.58]],z,m,.13,detail);
  }else if(k==='lambo'){
   lens([[.53,.66,.008],[.88,.82,-.31],[.94,.65,-.02],[.73,.58,.016]]);
   for(let j=0;j<2;j++){const x=.63+j*.13,y=.66+j*.045,zz=-j*.085;led([[x-.04,y-.025,zz+.02],[x,y+.02,zz-.035],[x+.08,y+.02,zz-.07]],.010);led([[x,y+.02,zz-.035],[x+.02,y+.085,zz-.14]],.008);}
   facePoly(b,[[s*.13,.27],[s*.88,.29],[s*.76,.52],[s*.33,.49]],z,m,.14,detail);
  }else if(k==='ferrari'){
   lens([[.55,.71,.01],[.88,.78,-.14],[.94,.67,-.04],[.63,.64,.02]]);led([[.57,.71,.025],[.76,.735,-.035],[.89,.72,-.07]],.010);
   facePoly(b,[[s*.56,.29],[s*.91,.32],[s*.88,.52],[s*.59,.49]],z,m,.13,detail);
  }else if(k==='amg'){
   lens([[.59,.78,.01],[.67,.88,-.06],[.91,.87,-.12],[.93,.73,-.015],[.76,.70,.015]]);led([[.64,.80,.025],[.71,.835,-.02],[.89,.81,-.06],[.87,.745,.005]],.011);
   for(let i=0;i<2;i++)oval(l,lamp,[s*(.72+i*.10),.79,z+.004-i*.025],[.034,.032,.015]);
  }else if(k==='aston'){
   lens([[.55,.76,.01],[.65,.87,-.11],[.86,.87,-.19],[.95,.75,-.065],[.86,.71,.014]]);led([[.60,.78,.025],[.70,.825,-.06],[.86,.805,-.10],[.92,.755,-.03]],.009);
  }else if(k==='apex'){
   lens([[.52,.70,.02],[.88,.80,-.16],[.95,.64,-.015],[.65,.60,.03]]);led([[.57,.71,.036],[.87,.75,-.084],[.88,.665,.01]],.012);
   facePoly(b,[[s*.59,.28],[s*.93,.30],[s*.82,.53],[s*.65,.51]],z,m,.15,detail);
  }else if(c.prototype){
   // Raised wheel pods and a low, narrow centre nose give the LMH/LMDh silhouette.
   if(k==='cadillac'){
    lens([[.79,.37,.035],[.78,.87,-.045],[.93,.87,-.08],[.94,.39,.02]]);
    for(const x of [.82,.89])led([[x,.40,.05],[x,.84,-.02]],.014);
   }else if(k==='mhybrid'){
    lens([[.69,.77,.025],[.93,.82,-.04],[.94,.68,.025],[.70,.66,.04]]);for(const x of [.76,.87])led([[x-.03,.77,.04],[x,.69,.05],[x+.03,.765,.02]],.011);
   }else if(k==='963'){
    lens([[.65,.79,-.015],[.92,.84,-.10],[.94,.65,.024],[.66,.64,.05]]);
    for(const x of [.72,.85])for(const y of [.70,.77])box(l,lamp,[s*x,y,z+.031-(y-.70)*.6],[.055,.026,.018]);
   }else if(k==='499p'){
    lens([[.62,.73,.02],[.92,.80,-.09],[.94,.64,.025],[.64,.61,.04]]);led([[.66,.724,.04],[.89,.737,-.02]],.010);for(const x of [.69,.76,.83,.90])box(l,lamp,[s*x,.67,z+.04],[.032,.027,.015]);
   }else{
    lens([[.64,.79,-.01],[.92,.85,-.11],[.94,.64,.035],[.66,.63,.045]]);for(let i=0;i<3;i++)led([[.68,.67+i*.052,.05-i*.026],[.89,.69+i*.052,.01-i*.026]],.008);
   }
   facePoly(b,[[s*.44,.24],[s*.89,.27],[s*.81,.56],[s*.49,.52]],z-.015,m,.22,detail);
  }
 }
 if(['audi','mustang','amg','aston','mclaren','porsche','ferrari','apex'].includes(k)){
  const shape={audi:[[-.56,.60],[-.43,.29],[.43,.29],[.56,.60],[.42,.73],[-.42,.73]],mustang:[[-.64,.78],[-.58,.65],[.58,.65],[.64,.78],[.49,.81],[-.49,.81]],amg:[[-.57,.71],[-.52,.38],[.52,.38],[.57,.71],[.35,.78],[-.35,.78]],aston:[[-.78,.68],[-.57,.30],[.57,.30],[.78,.68],[.43,.73],[-.43,.73]],mclaren:[[-.64,.52],[-.70,.25],[.70,.25],[.64,.52]],porsche:[[-.48,.52],[-.45,.29],[.45,.29],[.48,.52]],ferrari:[[-.46,.48],[-.34,.25],[.34,.25],[.46,.48]],apex:[[-.49,.51],[-.34,.27],[.34,.27],[.49,.51]]}[k];
  facePoly(b,shape,z+.025,m,.12,detail);
  if(detail>=.5&&k==='amg')for(let i=-6;i<=6;i++)box(b,alloy,[i*.075,.56,z-.004],[.012,.30,.018]);
  if(detail===1&&['audi','mustang','porsche'].includes(k))honeycomb(b,alloy,[0,k==='mustang'?.64:.46,z-.075],[k==='mustang'?1.0:.76,k==='mustang'?.20:.21,.006],detail);
  if(k==='audi')for(let i=0;i<4;i++)part(b,new T.TorusGeometry(.032,.005,4,18),alloy,[(i-1.5)*.048,.68,z+.04]);
 }
 if(k==='mustang'){facePoly(b,[[-.60,.53],[-.69,.27],[.69,.27],[.60,.53]],z+.01,m,.19,detail);for(const s of [-1,1])tube(b,paint,[[s*.66,.53,z+.018],[s*.80,.55,z-.01],[s*.94,.32,z-.03]],.028,detail);}
 if(k==='mhybrid')for(const s of [-1,1]){
  facePoly(b,[[s*.045,.28],[s*.29,.28],[s*.40,.66],[s*.31,.75],[s*.055,.73]],z+.02,m,.17,detail);
  tube(b,lamp,[[s*.07,.31,z+.03],[s*.28,.32,z+.03],[s*.36,.66,z+.025],[s*.10,.70,z+.02]],.005,detail);
 }
 // A connected bumper skin surrounds the independently modelled cooling cavities.
 const fw=d.width*c.nose,N=detail===1?72:32,M=detail===1?30:12,skin=[],tri=[];
 for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
  const x=(i/N*2-1)*fw,u=Math.abs(x/fw),top=c.hood[2]+(c.shoulder[5]-.03-c.hood[2])*u,y=.23+(top-.23)*j/M;
  skin.push([x,y,z-.018-.048*u**5]);
  if(i<N&&j<M){const cx=x+fw/N,cy=y+(top-.23)/M/2;const a=j*(N+1)+i;tri.push(a,a+1,a+N+1,a+1,a+N+2,a+N+1);}
 }openingSurface(b,paint,skin,tri,b.userData.frontOpenings||[]);
 // Splitter is an airfoil with bevelled edge and two actual dive planes on each corner.
 wing(p.frontWing,carbon,{span:d.width*2+.045,chord:.34,y:.19,z:L-.05,sweep:.11,angle:.008,detail});
 for(const s of [-1,1]){for(let i=0;i<2;i++)panel(p[s>0?'endplateLeft':'endplateRight'],carbon,[[s*(d.width-.09),.27+i*.105,L-.07],[s*(d.width+.045),.32+i*.105,L-.23],[s*(d.width+.015),.35+i*.105,L-.51],[s*(d.width-.12),.28+i*.105,L-.29]]);
  const bd=p['brakeDuct'+(s>0?'Left':'Right')];recess(bd,[[s*.72,.38,L-.09],[s*.84,.38,L-.09],[s*.84,.48,L-.09],[s*.72,.48,L-.09]],[0,0,-.23],m,detail,{frame:false});if(detail===1)tube(bd,black,[[s*.78,.43,L-.27],[s*.73,.38,d.front+.4],[s*.70,.36,d.front+.1]],.042,.5);
 }
}

function greenhouse(g,p,c,m,detail,hidden){
 const {paint,carbon,glass,black,alloy}=m,[top,rw,rf,rr]=c.roof,[base,bw,wf,wr]=c.glass;
 const n=detail===1?24:10,rows=detail===1?18:8,points=[],ix=[];
 for(let j=0;j<=rows;j++){const t=j/rows,z=rr+(rf-rr)*t;for(let i=0;i<=n;i++){const u=i/n*2-1;points.push([u*rw*(.96+.04*Math.sin(t*Math.PI)),top+.045*Math.cos(u*Math.PI/2)+.015*Math.sin(t*Math.PI),z]);if(j<rows&&i<n){const a=j*(n+1)+i;ix.push(a,a+1,a+n+1,a+1,a+n+2,a+n+1);}}}surface(p.roof,paint,points,ix);
 laminatedWindow(p.windscreen,glass,[[-bw,base,wf],[bw,base,wf],[rw,top,rf],[-rw,top,rf]],.035,detail);hidden.push(p.windscreen);
 laminatedWindow(p.rearWindow,glass,[[bw,base,wr],[-bw,base,wr],[-rw,top,rr],[rw,top,rr]],-.018,detail);hidden.push(p.rearWindow);
 for(const s of [-1,1]){
  const door=p[s>0?'doorLeft':'doorRight'],win=new T.Group();door.add(win);
  const sidePts=[[s*bw,base,wf-.025],[s*bw,base,wr+.10],[s*rw,top-.008,rr+.035],[s*rw,top-.008,rf-.024]];
  laminatedWindow(win,glass,sidePts,s*.008,detail,0);hidden.push(win);
  tube(g,paint,[[s*bw,base,wf+.006],[s*(rw+.03),top-.02,rf],[s*rw,top,rr]],.026,detail);
  curvedBodyPatch(p.engineCover,paint,[[s*rw,top,rr],[s*bw,base,wr],[s*(bw+.075),base+.02,wr+.32],[s*(rw+.045),top-.02,rr+.19]],s,detail);
  tube(door,black,sidePts.concat([sidePts[0]]),.009,detail);
  if(detail>=.5){const quarterZ=rr+.16;tube(win,carbon,[[s*(rw+.018),top-.018,quarterZ],[s*bw,base,quarterZ-.29]],.014,detail);box(door,alloy,[s*(bw+.004),base+.025,rr+.12],[.016,.018,.08]);}
  const mir=p[s>0?'mirrorLeft':'mirrorRight'],my=base+.12,mz=wf-.11;
  tube(mir,carbon,[[s*(bw-.04),base+.025,mz-.10],[s*(bw+.19),my,mz]],.012,detail);
  part(mir,loft([[mz-.075,.09,my,.035],[mz+.02,.13,my,.05],[mz+.115,.09,my,.033]],detail===1?24:12),paint,[s*(bw+.27),0,0]);box(mir,alloy,[s*(bw+.27),my,mz-.078],[.18,.055,.006]);
 }
 tube(p.windscreen,carbon,[[.27,base+.015,wf+.018],[.12,base+.07,wf-.025],[-.33,base+.08,wf-.045]],.006,detail);
 tube(p.windscreen,black,[[-bw,base,wf],[0,base-.012,wf+.025],[bw,base,wf]],.011,detail);
 if(detail===1){for(const s of [-1,1])tube(p.roof,carbon,[[s*.29,top+.039,-.25],[s*.29,top+.15,-.28]],.004,.5);panel(p.roof,carbon,[[-.19,top+.071,rr+.07],[.19,top+.071,rr+.07],[.19,top+.072,rr+.38],[-.19,top+.072,rr+.38]]);}
}

function tailAndAero(p,c,d,m,detail){
 const {paint,carbon,black,brake,alloy,trim}=m,L=d.length/2,z=-L-.016,[span,wingHeight,chord]=c.wing,wy=c.prototype?wingHeight:Math.min(wingHeight,c.roof[0]+.055);
 const rear=p.rearBumper;part(rear,loft([[-L-.02,d.width*c.tail*.92,c.rearDeck-.065,.04],[-L+.10,d.width*c.tail,c.rearDeck-.045,.065],[-L+.21,d.width*.95,c.rearDeck-.04,.055]],24),paint);part(rear,loft([[-L-.02,d.width*c.tail*.93,.39,.065],[-L+.15,d.width*.97,.40,.075],[-L+.32,d.width*.97,.42,.08]],detail===1?36:18),paint);
 // Wide open rear cooling panel; detailed ducting remains behind the detachable fascia.
 for(const s of [-1,1]){
  const pts=[[s*.12,.48,z-.009],[s*.86,.48,z+.02],[s*.85,.69,z+.008],[s*.15,.70,z-.009]];recess(rear,pts,[0,0,.12],m,detail,{frame:false});
  const lights=p['lightRear'+(s>0?'Left':'Right')],k=c.face,sz=x=>s*x;
  const path=(a,r=.013)=>{const points=a.map(([x,y,dz=0])=>[sz(x),y,z+dz]);tube(lights,black,points,r+.009,detail);return tube(lights,brake,points.map(p=>[p[0],p[1],p[2]-(r*.34+.015)]),r*.66,detail);};
  if(k==='mustang'){
   panel(lights,black,[[sz(.29),.73,z-.02],[sz(.88),.73,z+.005],[sz(.88),.88,z+.005],[sz(.29),.88,z-.02]]);
   for(let j=0;j<3;j++){const x=.40+j*.17;path([[x-.025,.76,-.028],[x,.86,-.027]],.022);}
  }else if(k==='audi'){path([[.28,.81,-.024],[.81,.81,-.015],[.88,.73,.012],[.69,.73,-.01]],.017);}
  else if(k==='mclaren'){path([[.21,.79,-.03],[.50,.80,-.032],[.82,.86,.00],[.91,.80,.03]],.011);}
  else if(k==='ferrari'){for(const x of [.57,.78]){box(lights,black,[sz(x),.79,z-.02],[.18,.13,.032]);tube(lights,brake,[[sz(x-.064),.76,z-.041],[sz(x-.064),.82,z-.041],[sz(x+.064),.82,z-.041],[sz(x+.064),.76,z-.041],[sz(x-.064),.76,z-.041]],.009,detail);}}
  else if(k==='lambo'){path([[.27,.76,-.025],[.55,.80,-.025],[.84,.76,.01]],.013);path([[.55,.80,-.025],[.63,.71,-.012]],.013);}
  else if(k==='bmw'){path([[.24,.88,-.028],[.77,.89,-.018],[.91,.80,.018],[.68,.78,-.01]],.014);}
  else if(k==='cadillac'){path([[.88,.39,-.01],[.91,.84,.015]],.018);}
  else {path([[.07,c.rearDeck-.015,-.03],[.62,c.rearDeck+.005,-.03],[.90,c.rearDeck-.035,.015]],.011);}
  // Swan-neck pylons connect the deck to the top of the aerofoil.
  const supportX=c.prototype?.47:.53;
  panel(p.rearWing,carbon,[[s*supportX,c.rearDeck-.08,-L+.39],[s*supportX,wy+.095,-L+.39],[s*supportX,wy+.11,-L+.12],[s*supportX,wy+.045,-L-.03],[s*supportX,wy-.005,-L+.015],[s*supportX,wy+.04,-L+.16],[s*supportX,c.rearDeck-.08,-L+.30]]);
  const ep=p[s>0?'rearEndplateLeft':'rearEndplateRight'];panel(ep,carbon,[[s*span/2,wy-.12,-L+.35],[s*span/2,wy+.12,-L+.23],[s*span/2,wy+.13,-L-.19],[s*span/2,wy-.13,-L-.20]]);tube(ep,trim,[[s*span/2,wy+.12,-L+.23],[s*span/2,wy+.13,-L-.19]],.004,detail);
 }
 wing(p.rearWing,carbon,{span,chord,y:wy,z:-L+.07,sweep:.028,angle:.045,detail});wing(p.rearFlap,paint,{span:span-.06,chord:.12,y:wy+.04,z:-L-.13,angle:.045,detail});
 panel(p.diffuser,carbon,[[-d.width+.07,.17,-L+.76],[d.width-.07,.17,-L+.76],[d.width-.08,.39,-L-.06],[-d.width+.08,.39,-L-.06]]);
 for(const x of [-.86,-.57,-.27,0,.27,.57,.86])panel(p.diffuser,carbon,[[x,.17,-L+.76],[x,.16,-L-.055],[x,.46,-L-.055],[x,.20,-L+.76]]);
 if(c.prototype){panel(p.engineCover,paint,[[0,.76,-L+.21],[0,wy+.065,-L+.23],[0,c.roof[0]+.08,c.roof[3]-.1],[0,.77,c.roof[3]-.1]]);if(c.face==='499p')wing(p.engineCover,paint,{span:1.89,chord:.13,y:.87,z:-L+.14,angle:.01,detail});}
}

export function closedRaceCar(g,p,m,type,d,detail,hidden){
 const c=designFor(type),{paint,carbon,black,alloy}=m,L=d.length/2,[base,bw,wf,wr]=c.glass;
 g.userData.designId=type+':r1:'+c.face;
 // A low tub has no full-height fill across the cockpit or cooling cavities.
 box(g,carbon,[0,.19,0],[1.37,.075,d.length-.3]);
 for(const s of [-1,1]){
  const S=s>0?'Left':'Right',a=s>0?'L':'R',door=p['door'+S];
  sculptedQuarter(p['fenderR'+a],paint,carbon,s,d,type,detail,-L,c.door[0]-.003);
  sculptedQuarter(door,paint,carbon,s,d,type,detail,c.door[0]+.003,c.door[1]-.003);
  sculptedQuarter(p['fenderF'+a],paint,carbon,s,d,type,detail,c.door[1]+.003,L);
  part(p['panel'+S],loft([[c.door[0]-.15,.075,.25,.06],[c.door[0],.105,.24,.075],[c.door[1],.09,.24,.065],[c.door[1]+.16,.04,.28,.035]],16),carbon,[s*(d.width-.075),0,0]);
  panel(door,carbon,[[s*bw,base,c.door[1]],[s*bw,base,c.door[0]],[s*(bw+.04),.28,c.door[0]],[s*(bw+.04),.28,c.door[1]]]);
  const dz=c.door[0]+.19;box(door,carbon,[s*(d.width-.055-c.waist*.6),base-.055,dz],[.014,.025,.12]);
  for(const [axle,z] of [['F',d.front],['R',d.rear]]){
   const f=p['fender'+axle+a],arch=[];for(let i=0;i<=24;i++){const t=i/24*Math.PI;arch.push([s*(d.width+.007),.37+Math.sin(t)*.471,z+Math.cos(t)*.471]);}tube(f,carbon,arch,.006,detail);
   if(detail===1){for(let j=0;j<6;j++){const zz=z-.24+j*.065,y=(axle==='F'?c.shoulder[4]:c.shoulder[1])+.013;panel(f,black,[[s*(d.width-.25),y,zz],[s*(d.width-.07),y-.01,zz],[s*(d.width-.075),y-.008,zz+.024],[s*(d.width-.25),y+.002,zz+.024]]);}for(const zz of [z-.50,z+.50])part(f,new T.SphereGeometry(.010,6,4),alloy,[s*(d.width-.04),.53,zz]);}
  }
  // True scooped side intakes, with each car's characteristic outline.
  const intake=p['intake'+S],k=c.face;const shape=intakeOutline(type);
  const x=d.width-.025,outline=[];for(let j=0;j<shape.length;j++){const a=shape[j],b=shape[(j+1)%shape.length];for(let i=0;i<(detail===1?8:3);i++){const t=i/(detail===1?8:3);outline.push(quarterSurfacePoint(type,d,s,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t));}}recess(intake,outline,[-s*.17,0,-.015],m,detail,{frame:k!=='audi'});
  if(k==='audi')panel(intake,carbon,[[-1.02,.34],[-1.02,.83],[-.89,.82],[-.86,.34]].map(([z,y])=>quarterSurfacePoint(type,d,s,z,y,.008)));
  if(k==='mclaren')tube(intake,paint,[[-1.01,.40],[-.94,.62],[-.75,.76],[-.37,.70]].map(([z,y])=>quarterSurfacePoint(type,d,s,z,y,.009)),.017,detail);
 }
 greenhouse(g,p,c,m,detail,hidden);
 const hoodStart=wf+.025,hoodEnd=L-.06,mid=(hoodStart+hoodEnd)/2,[hy,hw,ny]=c.hood;
 let vents=[];if(c.vents!=='none'){const z1=hoodStart+(hoodEnd-hoodStart)*.24,z2=hoodStart+(hoodEnd-hoodStart)*.66;vents=c.vents==='center'?[{u1:-.43,u2:.43,z1,z2}]:[-1,1].map(s=>({u1:s>0?.24:-.81,u2:s>0?.81:-.24,z1,z2:c.vents==='long'?z2+.12:z2}));}
 const hoodRows=[];for(let i=0;i<=12;i++){const t=i/12,z=hoodStart+(L-hoodStart)*t,[,,top,inner]=sampleDesign(type,d,z);hoodRows.push([z,inner+.006,top-.065,hy+(ny-hy)*t+.025*Math.sin(t*Math.PI)]);}ventedHood(p.hood,m,hoodRows,vents,detail);
 // Rear deck meets the C-pillars; louvres have a recessed backing and individual blades.
 const deckRows=[];for(let i=0;i<=10;i++){const t=i/10,z=-L+(wr+.02+L)*t,[,,top,inner]=sampleDesign(type,d,z);deckRows.push([z,inner+.006,top-.065,c.rearDeck-.045+(base-c.rearDeck+.01)*t]);}ventedHood(p.engineCover,m,deckRows,[],detail);
 if(['audi','mclaren','lambo','ferrari','apex'].includes(c.face)||c.prototype){
  const z0=-L+.46,z1=wr-.07,n=detail===1?9:4;
  panel(p.engineCover,black,[[-.46,c.rearDeck+.018,z0],[.46,c.rearDeck+.018,z0],[.42,base-.015,z1],[-.42,base-.015,z1]]);
  for(let j=0;j<n;j++){const t=j/(n-1),z=z0+(z1-z0)*t,y=c.rearDeck+.035+(base-c.rearDeck-.03)*t;box(p.engineCover,carbon,[0,y,z],[.87-.06*t,.013,.025],[-.18,0,0]);}
 }
 if(c.face==='lambo'||c.prototype){const [top]=c.roof;part(p.roof,loft([[c.roof[3]-.35,.10,top-.04,.07],[c.roof[3]+.10,.16,top+.04,.07],[c.roof[3]+.40,.13,top+.05,.075]],16),paint);recess(p.roof,[[-.12,top+.01,c.roof[3]+.415],[.12,top+.01,c.roof[3]+.415],[.12,top+.115,c.roof[3]+.415],[-.12,top+.115,c.roof[3]+.415]],[0,0,-.10],m,detail,{frame:false});}
 fascia(p,c,d,m,detail);tailAndAero(p,c,d,m,detail);
 if(detail===1){for(const s of [-1,1]){const x=s*hw*.77,z=hoodStart+.15;part(p.hood,new T.CylinderGeometry(.019,.019,.005,12),alloy,[x,hy+.015,z]);tube(p.hood,carbon,[[x-.014,hy+.019,z],[x+.014,hy+.019,z]],.003,.5);}
  const tow=new T.MeshStandardMaterial({color:0xb72a22,roughness:.7});for(const [node,z,y] of [[p.frontBumper,L+.047,.37],[p.rearBumper,-L-.065,.44]])part(node,new T.TorusGeometry(.040,.009,6,20),tow,[.25,y,z]);}
}
