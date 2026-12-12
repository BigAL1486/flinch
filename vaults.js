// Arch coordinates in pixels, measured along 65 rays from the centre of each
// opening. Keep the longest contiguous span of rock on each ray, leaving a
// small inset for the overhanging needles, vines and edges in the photograph.
(()=>{
'use strict';
const atlas=[
 [3,8,615,584,
  [113,113,114,113,127,130,132,134,136,137,148,150,163,169,175,181,188,195,204,211,238,264,277,286,285,303,304,322,306,327,329,347,350,353,354,342,343,329,320,296,293,283,265,247,253,231,211,192,188,177,169,164,161,160,157,152,139,138,138,133,128,127,126,125,125],
  [293,292,290,290,295,298,303,308,316,319,323,333,338,345,359,379,389,398,417,418,426,435,453,478,505,511,508,544,532,495,503,475,473,493,481,521,498,550,555,507,544,541,499,479,464,443,432,423,382,367,362,351,340,330,327,327,321,315,311,308,306,303,301,301,301]],
 [636,3,617,586,
  [134,136,145,149,150,152,154,158,160,166,170,175,195,204,213,223,235,248,261,271,276,285,280,295,306,313,322,331,342,352,339,343,344,333,342,342,339,333,325,314,290,291,277,266,254,241,236,226,201,191,174,171,168,167,162,160,155,151,142,135,132,131,130,126,123],
  [298,301,298,301,305,307,310,307,316,324,331,339,349,359,373,394,408,410,415,412,425,428,436,448,476,493,505,518,536,521,510,509,503,498,488,484,494,528,521,517,514,493,474,463,453,436,426,414,400,387,371,358,344,333,325,318,312,305,299,299,299,298,298,297,297]],
 [0,630,620,575,
  [138,142,144,147,149,152,154,158,161,166,168,171,180,188,221,236,258,269,282,305,318,329,341,354,366,374,383,388,394,395,395,399,398,393,391,385,376,365,358,352,345,334,320,304,287,270,252,234,223,206,194,187,182,171,161,151,145,144,143,142,140,137,130,126,125],
  [294,294,294,294,293,298,298,303,312,325,334,341,347,351,370,392,414,440,453,474,492,513,537,535,534,537,492,490,491,507,502,496,486,477,484,496,505,512,529,558,555,550,537,530,510,492,468,434,394,375,362,351,343,334,328,323,321,316,310,304,298,297,297,300,298]],
 [631,625,622,586,
  [120,123,124,126,129,135,151,155,161,179,186,191,197,202,226,233,257,272,284,297,298,312,323,336,349,357,372,380,385,400,401,406,406,400,396,394,389,378,373,364,350,325,310,299,296,290,265,239,216,199,197,194,177,170,158,154,148,145,144,145,140,136,129,123,122],
  [298,298,300,302,302,308,315,320,327,336,344,354,365,378,392,403,430,455,462,473,488,498,501,522,568,541,539,523,500,487,496,501,480,488,499,509,529,544,537,531,523,509,501,511,501,470,460,448,422,398,385,371,359,348,338,330,323,316,312,308,303,300,298,298,298]],
];
const {sin,cos,PI,abs,min,max,ceil}=Math;
const bound=(x,hi=1)=>min(hi,max(0,x));
globalThis.Rift.vaultMesh=function(B,shape,z,width,squash,flip,depth,seed){
 const [u0,v0,w,h,inner,outer]=atlas[shape],k=width/w;
 const phase=(seed%10007)*2.319157,lean=sin(phase)*.135;
 const offsetU=7+(shape%2)*627,offsetV=7+(shape>>1)*627;
 // Four shared boundaries join the two sculpted faces to their intrados
 // and exposed roof. Edge detail extends just beyond each join.
 const cut=(i,f,far)=>{
  const a=i*PI/64,r=inner[i]+f*(outer[i]-inner[i]);
  const dx=-r*cos(a),dy=r*sin(a);
  const U=w*.5+dx,V=h*.945-dy,mark=phase+far*5.64;
  const ledge=.52*sin(i*.48+mark+f*3)+.23*cos(i*1.73-f*7+mark)+.25*sin(i*2.851+f*13);
  const warp=1+.064*sin(a*4+mark)+.037*cos(a*7-phase)+.013*ledge;
  const crest=dy/h;
  let y=(dy+h*.055)*k*squash*(1+.091*sin(phase+4*a)+far*.042*cos(a*8+mark))-5.5;
  let x=dx*k*warp+lean*crest*width;
  // Preserve a clear route even when the arch leans over the river.
  if(y<12&&abs(dx)>40)x=Math.sign(dx)*max(abs(x),10.8-.3*max(0,y-6));
  const lip=sin(PI*bound(f)),sun=cos(a*2.8+phase)*.5+.5;
  const dz=width*(.021*ledge+.039*sin(a*3+mark)+.028*cos(a+mark)*cos(a)-.046*lip);
  const d=z+depth*far+(far?-dz:dz);
  const light=(.83+.105*sun+.075*ledge+.1*lip+.026*crest)*(far?.79:1);
  return [x*flip,y,d,(u0+bound(U,w-1))/1254,(v0+bound(V,h-1))/1254,light,
   U<1||V<1||U>=w-1?0:1]
 };
 const edges=[[],[]];
 const quad=(material,a,b,c,d)=>{
  B.tri(material,a,b,c);B.tri(material,c,b,d)
 };
 for(let far=0;far<=1;far++){
  let prev;
  const bands=far?[-.14,0,.38,.73,1,1.17]:[-.16,0,.16,.33,.55,.78,1,1.22];
  for(let i=0;i<=64;i++){
   const row=bands.map(f=>cut(i,f,far));
   if(i)for(let j=1;j<row.length;j++)quad('causeway',prev[j-1],row[j-1],prev[j],row[j]);
   edges[far].push([row[1],row[row.length-2]]);prev=row
  }
 }
 // V changes with distance around the vault, U with depth. Keep rock
 // scale constant through long passages and dim the recesses between lips.
 for(let roof=0;roof<=1;roof++){
  const segments=roof?max(3,ceil(depth/7)):max(7,ceil(depth/2.95));
  const cycles=max(1,Math.round(depth/36)),stride=ceil(segments/cycles);
  let prev;
  for(let i=0;i<=64;i++){
   const a=i*PI/64,p=edges[0][i][roof],q=edges[1][i][roof],row=[];
   for(let j=0;j<=segments;j++){
    const t=j/segments,bell=j===segments?0:sin(PI*t);
    const grain=sin(i*1.64+j*1.224+phase)*.21+cos(i*.77-j*.6+phase)*.34+.45*sin(3*a+phase+j*.72);
    const bulge=bell*(grain*1.98+sin(phase+7*a+t*9)*1.47);
    const x=p[0]*(1-t)+q[0]*t-flip*bulge*cos(a);
    const y=p[1]*(1-t)+q[1]*t+bulge*sin(a);
    const d=p[2]*(1-t)+q[2]*t+grain*bell*.38;
    const u=abs(1-(j/stride)%2),v=abs(i-32)/32;
    const light=roof ? .93+.14*grain:(.75+.14*grain+.054*sin(a*5+phase))*
      (1-min(.53,depth*.013)*bell)*(shape===1?1.12:1);
    row.push([!roof&&y<6?Math.sign(x)*max(abs(x),10.4):x,y,d,
     (offsetU+u*612)/1254,(offsetV+v*613)/1254,light,1]);
    if(i&&j)quad('ledges',prev[j-1],row[j-1],prev[j],row[j])
   }
   prev=row
  }
 }
};
})();
