// Coordinate frame follows the measured sheet. One metre is about 64 sheet units.
function buildLoft(T){
let seed=37;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
let parts=[[],[],[]],current=0,obstacles=[],origin;
const white=0xf6f3ed,ash=0xccc5bb,ink=0x272930,iron=0x454441,chrome=0xa6a6a3,walnut=0x96522c,honey=0xbc7841,linen=0xeee6db,plant=0x40603d,sea=0x086e89;
const div=x=>Math.max(1,Math.ceil(x/(current===1?14:6)));
function put(geo,x,y,z,c,k=0,a=0,tilt=0,roll=0){
 geo.rotateX(tilt).rotateZ(roll).rotateY(a).translate(x,y,z);
 if(origin)geo.rotateY(origin[2]).translate(origin[0],0,origin[1]);
 parts[current].push([geo,c,k]);
}
function box(x,y,z,w,h,d,c=white,k=0,a=0,t=0,r=0,round=0){
 let g=new T.BoxGeometry(w,h,d,div(w)+(round?4:0),div(h)+(round?4:0),div(d)+(round?4:0));
 if(round){
 let p=g.attributes.position,n=g.attributes.normal,v=new T.Vector3(),q=v.clone(),l=new T.Vector3(w/2-round,h/2-round,d/2-round);
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);q.copy(v).clamp(l.clone().negate(),l);v.sub(q).normalize();n.setXYZ(i,v.x,v.y,v.z);v.multiplyScalar(round).add(q);p.setXYZ(i,v.x,v.y,v.z)}
 }
 put(g,x,y,z,c,k,a,t,r)
}
function rod(x,y,z,R,h,c=ink,k=0,r=R,a=0,t=0,b=0){put(new T.CylinderGeometry(r,R,h,R<2?6:20,Math.ceil(h/14)),x,y,z,c,k,a,t,b)}
function ball(x,y,z,w,h,d,c,k=0,a=0,t=0,r=0){put(new T.SphereGeometry(1,12,8).scale(w,h,d),x,y,z,c,k,a,t,r)}
function wall(x,z,X,Z,w=8,b=0,h=202,c=white,k=0){
 let a=Math.atan2(z-Z,X-x),l=Math.hypot(X-x,Z-z);
 box((x+X)/2,b+h/2,(z+Z)/2,l,h,w,c,k,a);
 if(!b&&h>48)obstacles.push([x,z,X,Z,w/2]);
}
function block(x,z,w,d){obstacles.push(w>d?[x-(w-d)/2,z,x+(w-d)/2,z,d/2]:[x,z-(d-w)/2,x,z+(d-w)/2,w/2])}
function frame(x,z,a,w,h,c,k=0,y=116){origin=[x,z,a];box(0,y,0,w+2,h+2,2,iron);box(0,y,1.1,w,h,.5,c,k);origin=null}
function pot(x,z,s){
 rod(x,s*.31,z,s*.16,s*.62,iron,0,s*.21);rod(x,s*.62,z,s*.19,1,0x342b26)
 for(let j=0;j<19;j++){let a=j*2.4,sz=s*(.17+rnd()*.14),y=s*(.66+rnd()*.34);
 ball(x+Math.sin(a)*sz*.55,y,z+Math.cos(a)*sz*.55,s*.055,sz*.62,s*.02,[plant,0x315537,0x587541][j%3],0,a,.2+rnd())}
}
function lamp(x,z,y,r){
 rod(x,(y+203)/2,z,.38,203-y,iron);rod(x,y,z,r,1.45*r,0xfff4db,5);rod(x,y+.8*r,z,r*.39,3,white)
}
function stool(x,z,a,clr=white){
 origin=[x,z,a];for(let i of [-1,1])for(let j of [-1,1])rod(10*i,14,9*j,1.1,29,walnut,2,.85,0,-.18*j,.18*i);
 box(0,29,0,28,4,27,clr,0,0,0,0,1.9);box(0,39,-12,28,22,4,clr,0,0,.19,0,1.85);
 origin=null
}
function couch(x,z,a,w,c,p){
 origin=[x,z,a];for(let i of [-1,1])for(let j of [-1,1])rod(i*(w/2-7),6,j*20,1.3,12,walnut,2);
 box(0,11,0,w,4,53,walnut,2);box(0,21,0,w,17,53,c,4,0,0,0,5);
 for(let i of [-1,1]){box(i*(w/2-4),26,0,8,29,55,c,4,0,0,0,3);box(i*(w/4-2),40,-21,w/2-8,33,15,c,4,0,.15,0,5);
 box(i*(w/2-26),42,-6,28,29,11,i===1?p:linen,4,0,.2,i*.28,5)}
 origin=null
}
function books(x,y,z,w,num,rot){
 origin=[x,z,rot];for(let i=0;i<num;i++){let h=9+rnd()*9;
 box((i-(num-1)*.5)*w/num,y+h/2,0,w/num-.24,h,10,[0xeaded5,0x964537,iron,ash,0x455a66,0xcda05f][Math.floor(rnd()*6)])}
 origin=null
}
// Exterior and the two deep-set windows on the raked brick facade
wall(604,460,604,1294,10);wall(604,1293,992,1293,10);wall(991,398,991,1294,10);
wall(991,400,1035,400);wall(1034,400,1034,116,10,0,202,0xe8e5e0,3);wall(1034,117,913,117,10,0,202,0xe8e5e0,3);
wall(487,321,556,460,10);wall(556,459,605,459,10)
for(let [x,X] of [[487,531],[608,821],[898,917]])wall(x,321-(x-487)*.48,X,321-(X-487)*.48,19,0,202,0xe8e5e0,3);
for(let x of [531,821]){
 let z=321-(x-487)*.48,X=x+77,Z=z-77*.48;
 wall(x,z,X,Z,19,0,39,white,3);wall(x,z,X,Z,19,168,34,white,3);
 origin=[x,z,.44752];box(42.6,103,-2,86,130,1,0x78a2cd,6);
 for(let i=0;i<=4;i++)box(i*21.3,103,0,2.4,131,4,ink);
 for(let h of [39,100,167])box(42.5,h,0,86,3,4,ink);
 box(42.5,39,4,92,3,20,ash);box(42.5,171,10,100,6,7,iron);origin=null
}
for(let z of [392,805,1039]){box(977,101,z,33,202,27,0xf4f1ea);block(977,z,33,27)}
for(let [x,z,X,Z] of [[604,729,848,729],[848,729,848,900],[848,967,848,1050],[714,997,848,997],[714,1049,848,1049],[714,1049,714,1061],[780,1049,780,1117],[604,1117,724,1117],[765,1117,853,1117],[878,1137,878,1158],[878,1216,878,1293],[604,1179,685,1179],[685,1179,685,1244],[853,1117,878,1137]])wall(x,z,X,Z)
wall(848,900,848,967,7,154,48);wall(878,1158,878,1216,7,148,54);wall(724,1117,765,1117,7,145,57)
for(let z of [864,1096]){box(974,95,z,25,190,88);block(974,z,25,88);box(960,91,z,2,42,2,iron)}
// slab and painted plank ceiling
for(let row=0;row<2;row++){
 current=row;let shape=new T.Shape();[[487,321],[913,116],[1035,116],[1035,400],[991,400],[991,1293],[604,1293],[604,459],[556,459]].forEach(([x,z],i)=>shape[i?'lineTo':'moveTo'](x,-z));
 let base=new T.ShapeGeometry(shape);base.rotateX(-Math.PI/2);let g=new T.PlaneGeometry(570,1200,114,240);g.rotateX(-Math.PI/2).translate(765,0,703);
 let idx=[],pos=g.attributes.position;
 for(let i=0;i<g.index.count;i+=3){
 let v=g.index.array[i],x=pos.getX(v),z=pos.getZ(v);
 if(z<112||z<318-(x-487)*.48||x<484+(Math.min(z,460)-320)*.49||z>462&&x<601||z>404&&x>993||x>1037||z>1295)continue;
 idx.push(...g.index.array.subarray(i,i+3))}
 if(row){idx.reverse();for(let j=0;j<pos.count;j++)g.attributes.normal.setXYZ(j,0,-1,0)}
 g.setIndex(idx);put(g,0,row?202:0,0,row?white:0xb5a99b,row?7:1);
}
for(let z=149;z<1291;z+=44){
 let lo=z<321?487+(321-z)/.48:z<459?487+(z-321)*.49:604,hi=z<400?1034:991;
 box((hi+lo)/2,191,z,hi-lo,22,8);if(z%3===0)for(let x=lo+44;x<hi-10;x+=119){rod(x,178,z,2.2,6,white);rod(x,174.8,z,2,.5,0xffefcf,5)}
}
for(let x of [656,803,944]){let z=321-(x-487)*.48;box(x,177,(z+1292)/2,2,2,1292-z)}
current=0;
// Living area, flex desk and dining
box(824,.6,281,164,1,213,linen,8, .4475)
couch(687,348,1.99,139,0x423c42,0xc33758);block(687,348,57,125);
origin=[810,291,.4475];box(0,23,0,52,1.2,76,0x879498,9);for(let i of [-1,1])for(let j of [-1,1])rod(17*i,12,26*j,.65,32,chrome,9,.6,0,.65*j,.44*i);
box(0,25,5,20,3,26,white,0,.19);box(0,27,5,18,1,23,0x22252a,0,.25);origin=null;block(810,291,48,71)
for(let x of [684,755])stool(x,345-(x-487)*.48,.448,honey);
rod(719,15,238,1.7,29,white);rod(719,29,238,14,2,white)
for(let z of [365,416]){rod(866,10,z,2,20,iron);box(866,21,z,42,8,39,walnut,2,-.74,0,0,3);box(866,26,z,42,10,39,ink,4,-.74,0,0,4.9)}
box(881,48,431,42,43,10,ink,4,-.74,-.32,0,4.8);block(866,391,40,83)
box(1010,20,248,30,30,119,walnut,2);box(994,27,248,2,12,113,ink);box(1012,67,248,4,56,98,0x181a20,9);box(1013,37,248,3,11,15,ink);block(1011,248,33,119)
for(let i=0;i<6;i++){box(979,5+i*21,140,91,2,15,ink);books(979,6+i*21,140,85,28,0)}
for(let x of [934,978,1023])box(x,58,140,2,116,15,ink);block(979,140,90,17)
for(let y of [5,121])box(1005,y,348,32,4,39,iron);for(let z of [333,361])box(1005,63,z,6,119,5,iron)
pot(924,154,58);pot(961,433,62);pot(961,697,64);
frame(721,222,.4475,96,65,0xece8dc,11,116)
box(555,48,389,100,4,41,white,0,-1.11);for(let z of [358,423])box(555+(z-389)*.49,24,z,21,48,21,white)
for(let z of [371,405])box(546+(z-389)*.49,66,z,2,24,34,ink,9,.455)
stool(592,380,1.98,ink);block(552,390,42,84)
frame(526,384,1.11,71,46,0x9a502d,12);
box(902,48,555,72,6,155,honey,2);
for(let i of [-1,1]){
 for(let j of [-1,1])box(902+i*31,23,555+j*71,7,47,7,honey,2);
 for(let j=-1;j<=1;j++)stool(902+i*44,555+j*42,-i*Math.PI/2);
 stool(902,555+i*85,i>0?Math.PI:0)
}
rod(902,54,555,9,5,0xb4bf45,0,14);for(let i=0;i<8;i++)ball(902+8*Math.cos(i*2.4),57,555+8*Math.sin(i*2.4),4,4,4,i%2?0xdb6221:0xf5ae35)
lamp(902,555,128,17);frame(985,555,-Math.PI/2,97,65,linen,10);
block(902,555,99,169)
// Kitchen, appliances and millwork
for(let z=483;z<710;z+=40){
 let tall=z===483||z===683,c=z===683||z===523?chrome:white
 box(628,tall?76:29,z,40,tall?152:58,39.6,c,c===chrome?9:0);
 box(649,tall?89:53,z,2,1.4,29,iron)
 if(!tall&&z!==523){box(622,131,z,27,42,39.4);box(636,112,z,2,1,31,iron)}
}
box(629,60,583,45,3,160,ash,9)
box(649,79,483,2,27,33,ink,9);box(650,88,483,2,1.3,31,chrome)
box(626,59,523,44,6,49,chrome,9);box(648,33,523,3,35,42,ink,9);
for(let j=0;j<6;j++)rod(652,53,504+j*7,1.7,3,ink,0,1.7,0,0,1.57)
for(let x of [619,638])for(let z of [511,533])rod(x,63,z,7,2,ink);
rod(635,69,531,8,11,0x258583);rod(635,75,531,8,2,iron)
box(619,138,523,17,59,15,chrome,9);box(625,108,523,38,3,51,chrome,9);rod(624,117,523,24,17,chrome,9,9)
box(632,62,624,27,2,35,iron,9);rod(617,74,624,1,24,chrome,9);box(624,86,624,15,2,2,chrome,9)
for(let z of [585,574]){rod(624,70,z,4,18,iron);rod(624,82,z,3,6,chrome)}
block(628,591,42,263)
for(let x of [732,778,824]){
 box(x,75,704,45,150,40);box(x,86,682,1,26,2,chrome)
}
box(732,70,683,40,131,3,ink,9);
for(let y=16;y<130;y+=12){box(732,y,681,36,1,1,chrome);for(let x=718;x<=748;x+=6)rod(x,y+3,681,2.4,3,0x51432e,0,1.7,0,1.57)}
box(778,91,683,44,63,3,0xffe7c4,5);for(let x of [770,776,782])rod(x,68,680,2,17,iron)
block(778,704,136,39)
box(740,60,547,63,3,122,chrome,9);box(733,30,547,39,56,61)
for(let z of [489,605])for(let x of [712,757])box(x,30,z,3,57,3)
for(let z of [503,591])for(let y of [6,32]){
 box(734,y,z,46,2,31)
 for(let j=0;j<4;j++)rod(735,y+3+j*2,z,8+j*.3,2,y===6?white:sea,0,10+j*.3)
}
for(let z of [516,573]){rod(780,40,z,11,3,iron,9);for(let a of [0,2.1,4.2])rod(780+7*Math.sin(a),20,z+7*Math.cos(a),.8,40,chrome,9,.8,a,-.25)}
block(742,547,62,120)
// Sliding steel door, sleeping area and baths
box(855,79,849,5,155,100,0x643d2d,2);box(856,159,896,7,4,204,iron)
for(let z of [802,849,896])box(858,79,z,1,153,1.7,iron)
for(let y of [6,51,101,150]){box(858,y,849,1,2,100,iron);for(let z=807;z<895;z+=12)ball(859,y,z,1,1,1,chrome)}
box(862,79,891,2,23,2,iron)
for(let i=0;i<6;i++){box(630,80,753+i*41,41,160,40,0x93a09f,9);box(651,80,733+i*41,2,160,2,white)}
block(631,854,41,244);
box(757,10,802,111,15,130,walnut,2);box(757,30,802,111,25,130,0xe4d7cd,4,0,0,0,8)
box(757,34,740,111,53,6,walnut,2)
for(let x of [732,782])box(x,52,759,45,29,17,0x856e68,4,0,.56,0,8)
box(757,56,770,26,25,12,linen,4,0,.35,0,5.9)
rod(679,20,758,13,39,white);lamp(679,758,79,8);frame(757,735,0,84,39,0xb29559,13,108);
block(757,802,108,131)
box(779,18,960,113,36,49,0xe1efeb);box(779,36,960,103,2,40,0xa9c6c6,0,0,0,0,.9)
box(779,37,960,98,2,35,0xdce6e1);box(777,57,989,3,3,16,chrome,9);block(779,960,115,51)
box(627,29,1046,36,54,128,honey,2);box(627,57,1046,38,3,128);box(611,109,1046,3,79,128,0xb5c5c6,9)
for(let z of [1022,1074]){box(629,59,z,22,1,27,ash);box(617,69,z,14,2,2,chrome,9)}
block(627,1046,37,127);box(771,17,1083,14,34,29);ball(751,12,1083,19,12,13,white)
box(817,52,1113,65,104,2,white)
for(let z of [966,1006])stool(964,z,-Math.PI/2,sea)
frame(985,986,-Math.PI/2,37,44,0x875a35,12,114);
box(924,75,1286,58,150,3,white);box(944,66,1283,4,4,4,iron);lamp(922,1191,147,9)
couch(797,1256,Math.PI,133,0x91808a,sea);block(797,1256,133,55)
frame(788,1286,Math.PI,67,43,0x706457,13);
box(795,27,1139,63,4,30,walnut,2);box(795,68,1124,57,36,3,ink,9)
for(let x of [768,821])box(x,13,1139,2,26,28,iron);block(795,1139,63,30)
box(644,76,1150,69,151,51);block(644,1150,69,51);
box(625,29,1264,31,54,42,honey,2);box(625,57,1264,31,3,42);box(625,62,1264,24,8,31,white,0,0,0,0,1.9);box(626,66,1264,19,1,26,0xc1d1cf,0,0,0,0,.49);
rod(625,66.7,1264,1.5,.5,iron,9);rod(614,66,1264,1,19,chrome,9);box(619,75,1264,12,2,2,chrome,9);box(624,74,1264,2,3,2,chrome,9);
box(611,111,1264,4,69,40,0xb5c7c7,9);box(611,110,1264,2,71,42,0xb7c6c6,9)
rod(620,136,1215,4,3,chrome,9);box(615,134,1215,11,3,3,chrome,9)
lamp(812,431,155,5);
// Merge once per layer. The vertex order is also the lighting bake order.
let layers=parts.slice(0,2).map(layer=>{
 let xyz=[],normal=[],color=[],idx=[],uv=[],typ=[];
 for(let [g,c,k] of layer){
 let n=xyz.length/3;
 for(let i of g.index.array)idx.push(n+i);
 for(let [key,array] of [['position',xyz],['normal',normal],['uv',uv]])for(let i of g.attributes[key].array)array.push(i);
 for(let i=0;i<g.attributes.position.count;i++){color.push((c>>16)/255,((c>>8)&255)/255,(c&255)/255);typ.push(k)}
 g.dispose()
 }
 let g=new T.BufferGeometry();for(let [key,arr,size] of [['position',xyz,3],['normal',normal,3],['uv',uv,2],['tint',color,3],['kind',typ,1]])g.setAttribute(key,new T.Float32BufferAttribute(arr,size));g.setIndex(idx);return g
});return {layers,obstacles}
}
if(typeof window==='undefined'){
let fs=require('fs'),T=require('./three.js'),{layers,obstacles}=buildLoft(T)
let verts=[],ids=[];
for(let g of layers){
let n=verts.length/6;
for(let i of g.index.array)ids.push(n+i);
let a=g.attributes;for(let i=0;i<a.kind.count;i++)for(let j of [a.position,a.normal])verts.push(j.getX(i),j.getY(i),j.getZ(i))
}
console.log(verts.length/6,ids.length/3);
fs.writeFileSync('geo.bin',Buffer.concat([Buffer.from(new Uint32Array([verts.length/6,ids.length/3]).buffer),Buffer.from(new Float32Array(verts).buffer),Buffer.from(new Uint32Array(ids).buffer)]))
fs.writeFileSync('obstacles.json',JSON.stringify(obstacles))
}
