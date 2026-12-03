// Reference-informed artistic profiles, NOT survey samples. Anchor positions are
// landmarks on the user's maps; intermediate heights are estimates. CIRCUITS.md.
const profiles={
 singapore:[[650,195,10],[628,42,11],[559,51,10.5],[583,188,10],[369,186,10.3],[228,111,10],[107,137,10],[5,304,10.2],[44,364,12],[118,441,15],[181,205,12],[274,272,10],[500,289,10],[637,328,10]],
 silverstone:[[246,51,14],[366,140,15],[368,197,14],[420,291,11],[378,313,10],[438,329,10.5],[582,152,17],[539,107,21.3],[638,136,19],[663,299,16],[503,355,14],[458,374,12],[403,362,13],[363,381,14],[312,334,15],[116,234,19],[73,194,20],[118,144,18],[184,80,13],[215,32,14]],
 yas:[[451,215,10],[463,446,11],[590,426,16],[661,350,20.7],[762,383,15],[960,374,10],[400,76,10],[273,143,10],[42,454,10],[254,263,10],[321,323,10],[349,166,10],[452,149,10]],
 monza:[[650,375,13],[341,370,19],[208,365,20],[136,163,21],[88,71,22.8],[186,35,22],[263,145,10],[401,274,20],[440,284,19],[766,320,11]],
 nordschleife:[[376,725,610],[277,730,580],[222,682,560],[160,621,570],[164,547,585],[138,471,580],[98,440,555],[177,380,455],[197,327,515],[246,262,490],[225,187,440],[313,165,355],[374,159,320],[396,122,345],[479,94,390],[580,193,475],[651,225,540],[705,197,575],[711,235,590],[799,156,620],[841,164,605],[881,201,580],[875,232,565],[900,259,550],[868,275,555],[846,308,565],[838,352,550],[787,406,535],[722,436,510],[667,442,505],[714,491,515],[636,548,530],[540,607,570],[478,643,600],[432,696,610],[411,728,610]]
};
export function elevations(id,pixels){
 const distances=[0];for(let i=1;i<=pixels.length;i++){const a=pixels[i-1],b=pixels[i%pixels.length];distances.push(distances.at(-1)+Math.hypot(a[0]-b[0],a[1]-b[1]));}
 const L=distances.at(-1),anchors=profiles[id].map(([x,z,h])=>{let best=0,d=Infinity;pixels.forEach((p,i)=>{const q=(p[0]-x)**2+(p[1]-z)**2;if(q<d){d=q;best=i;}});return {s:distances[best],h};}).sort((a,b)=>a.s-b.s);
 // Periodic monotone cubic Hermite: continuous slopes at the lap seam and no
 // overshoot between anchors, unlike assigning a new sine wave to every hill.
 const n=anchors.length,at=i=>({...anchors[(i+n)%n],s:anchors[(i+n)%n].s+(i<0?-L:i>=n?L:0)});
 const slopes=anchors.map((a,i)=>{const p=at(i-1),b=at(i+1),d0=(a.h-p.h)/(a.s-p.s),d1=(b.h-a.h)/(b.s-a.s);return d0*d1<=0?0:2*d0*d1/(d0+d1);});
 return pixels.map((_,i)=>{let s=distances[i],j=n-1;for(let k=0;k<n-1;k++)if(s>=anchors[k].s&&s<anchors[k+1].s){j=k;break;}if(s<anchors[0].s)s+=L;const a=at(j),b=at(j+1),d=b.s-a.s,t=(s-a.s)/d;return (2*t**3-3*t*t+1)*a.h+(t**3-2*t*t+t)*d*slopes[j]+(-2*t**3+3*t*t)*b.h+(t**3-t*t)*d*slopes[(j+1)%n];});
}
