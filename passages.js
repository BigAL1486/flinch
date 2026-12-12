// Left & right bank surveys, read once from start to finish. Each digit is
// a different landform, not a tile. Each route is laid out over its full length.
// 0 lagoon, 1 forest shelf, 2 bluffs, 3 gorge, 4 pinnacles, 5 shallows.
// In port, 0 bay, 1 marinas, 2 downtown, 3 cargo terminals, 4 financial district.
// Next: vault entrance in thousandths, depth in metres, width, vertical scale.
// Last: signed waterfall/vent positions (negative on port) or bridge positions.
(()=>{
'use strict';
const routes=[
 ['2100423145','1223015040', [[86,21,76,.92],[614,77,65,.73]],[-146,453,-857]],
 ['14032115302','30531242310',[[306,38,66,1.08],[781,99,72,.64]],[58,-224,-252,661,-907]],
 ['401214203354','502351512043',[[154,96,71,.74],[528,42,85,1.05],[871,21,60,.94]],[-370,759,780]],
 ['11243500214','43152043200',[[93,44,71,.86],[586,119,67,.8]],[]],
 ['512423315204','144031235542',[[231,91,78,.68],[462,26,60,.97],[841,62,86,1.01]],[]],
 ['3410235124413','0324110033051',[[143,25,80,1.1],[687,125,70,.72]],[]],
 ['2042333012241','1402314033240',[[59,24,61,.82],[372,54,84,1.12],[831,38,70,.66]],[]],
 ['32415203342024','05240224313001',[[129,49,85,.9],[269,23,61,.74],[575,128,77,.64],[801,33,64,1.15]],[]],
 ['42153241331200','21335020143240',[[174,80,72,.78],[728,104,81,.88]],[]],
 ['31002134012240','03214320144010',[],[82,544,873]],
 ['412230014310142','230141302214400',[],[169,674]],
 ['0013244032214124','3130014200124030',[],[69,366,585,922]],
 ['240350314421500','301423035323041',[[128,31,77,1.04],[538,105,75,.7]],[-73,298,-634,810]],
 ['5123314040312435','2424501335310210',[[302,58,62,.96],[812,123,79,.75]],[127,-481,-512,719,-917]],
 ['40412330243415201','23104350423142433',[[79,98,74,.72],[438,31,84,1.06],[871,54,65,.9]],[-219,318,590,-695,-728]],
 ['04214033255104201','11350234110452340',[[103,27,77,.91],[383,112,67,.78],[777,52,85,.94]],[]],
 ['144503242113350104','525412430430022140',[[185,117,81,.68],[636,41,64,1.13]],[]],
 ['2305041430324234100','0124310021433043500',[[82,48,71,1.15],[491,94,67,.79],[841,126,82,.69]],[]]
];
const starts={islands:0,ice:3,canyon:6,harbour:9,caldera:12,polar:15};
const cache=new Map();
function passage(r){
 const key=(r.course||Rift.levels[r.sector]).theme;
 const s=r.mission,i=s?.i??starts[key]??0,from=s?.from??r.sector*3000,len=s?.len||3000;
 const code=[key,i,len,from].join('-');
 if(cache.has(code))return cache.get(code);
 const [a,b,v,e]=routes[i]||routes[starts[key]??0];
 const seed=10007+i*473891,rand=Rift.rng(seed);
 const point=t=>from+Math.abs(t)*len*.001;
 const banks=[a,b].map(str=>[...str].map((style,n)=>({style:+style,z:from+len*(n+(n?rand()*.54-.27:0))/str.length})));
 const vaults=v.map(([t,depth,width,squash],j)=>({z:point(t),depth,width,squash,flip:(i+j)%2?-1:1,seed:seed+7311*j}));
 const spans=e.map((t,j)=>({z:point(t),side:Math.sign(t),width:52+rand()*36,seed:seed+13391*j}));
 const map={code,key,i,seed,from,len,banks,vaults,spans,
   zone(z,side){
     const list=banks[side>0?1:0];let n=0;
     while(n<list.length-1&&list[n+1].z<=z)n++;
     const curr=list[n],next=list[n+1]||curr;
     const t=next===curr?0:Rift.soft((z-next.z+Math.min(157,(next.z-curr.z)*.82))/Math.min(157,(next.z-curr.z)*.82));
     return [curr.style,next.style,t]
   }};
 cache.set(code,map);return map
}
Rift.passage=passage;
})();
