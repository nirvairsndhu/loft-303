const rooms=[
 ['Great room','Kitchen, dining & living',[1,3],[809,663,758,312]],
 ['Living room','17′4″ × 13′7″',[2,5,6],[754,249,983,307]],
 ['Flex space','10′3″ × 9′3″',[4],[632,425,544,359]],
 ['Dining room','7′10″ × 13′4″',[7,8],[795,467,936,560]],
 ['Kitchen','12′10″ × 14′1″',[10,11,9,12],[819,637,631,533]],
 ['Hallway','Sliding steel door',[13],[908,743,887,1029]],
 ['Primary room','9′10″ × 10′0″',[14,15],[819,912,742,787]],
 ['Open bath','Tub & double vanity',[16,17,18],[698,902,709,1018]],
 ['Foyer','8′7″ × 5′2″',[19],[925,1245,909,836]],
 ['Second room','13′6″ × 8′6″',[20,21],[850,1187,700,1212]],
 ['Second bath','Shower & vanity',[22,23,24],[678,1269,620,1255]],
 ['Koret Lofts','Street entrance',[25],null],
 ['Lobby','Building entrance',[26],null],
 ['Courtyard','Shared outdoor space',[27,28,29],null]
];
const pins={1:[[32,57,4],[66,46,1]],3:[[29,51,3],[78,51,2]],2:[[78,49,3]],4:[[76,64,1]],5:[[29,60,2]],6:[[21,53,2]],7:[[25,49,1]],8:[[74,48,5]],9:[[34,55,3]],10:[[74,49,2]],11:[[26,49,5]],12:[[23,50,5]],13:[[59,54,6],[34,49,8]],14:[[27,60,7]],15:[[17,57,7]],16:[[72,55,6]],17:[[52,50,6]],18:[[28,54,6]],19:[[60,49,9]],20:[[43,51,10]],21:[[56,48,8]],22:[[70,50,10,23]],23:[[31,50,9]],24:[[49,56,9]],25:[[47,57,12]],26:[[52,55,13]],27:[[49,46,8]],28:[[52,50,8]],29:[[56,52,8]]};
const isPrivate=!!media[1],reduce=matchMedia('(prefers-reduced-motion: reduce)').matches,touch=matchMedia('(pointer:coarse)').matches;
let mode='tour',room=0,photoID=1,sequence=rooms.flatMap(r=>r[2]),dirty=true,photoStarted=0,interacted=false;
let keys=new Set(),pointer=null,joy=[0,0],timer,tip,last=0,points=new Map(),stride=null,backFocus,photoMoving=false;
const available=init();
if(!available)mode=isPrivate?'photo':'model';
$('tour').hidden=!available;$('play').hidden=!available;
$('play').onclick=()=>film?stopFilm():beginFilm();
$('focus').onclick=()=>{document.body.classList.toggle('clear');$('focus').setAttribute('aria-pressed',document.body.classList.contains('clear'))};

$('photo').hidden=!isPrivate;
$('scope').textContent=(isPrivate?'Photos come from the listing. Each uses an estimated depth surface for small changes of viewpoint. Edges can stretch. Switch to Walk for free movement. ':'')+'The 360° experience uses nine AI reconstructions based on the layout and photographs. These are illustrations. Surfaces, fittings, views, openings and furniture can vary from the home and from one view to the next. Walk and Model show a furnished interpretation of the published plan. Structure, finishes, furniture, lighting and views are approximate. No site scan or survey. For orientation only.';
if(!available){
 $('model').hidden=$('walk').hidden=true;
 if(!isPrivate){$('note').hidden=false;$('note').textContent='Enable WebGL to walk through the model.'}
}
function toast(t){clearTimeout(timer);$('note').textContent=t;$('note').hidden=false;timer=setTimeout(()=>$('note').hidden=true,2800)}
function help(){
 clearTimeout(tip);$('help').className='';
 $('help').textContent=mode==='tour'?(touch?'Drag to look around  ·  Tap room markers':'Drag to look  ·  W to walk  ·  Click the view to hide controls'):mode==='photo'?(available?'Drag to look around  ·  '+(touch?'Pinch':'Scroll')+' to move closer':'Use the controls to browse') :mode==='walk'?(touch?'Drag to look  ·  Use the pad to walk':'W A S D to move  ·  Drag to look  ·  Click a floor spot'):'Drag to rotate  ·  '+(touch?'Pinch':'Scroll')+' to zoom  ·  Tap a room';
 tip=setTimeout(()=>$('help').className='fade',7200)
}
function pin(label,r,id,x,y){
 let b=document.createElement('button');b.className='target';b.innerHTML='<i></i>'+label;b.style.left=x+'%';b.style.top=y+'%';b.onclick=()=>go(mode==='model'?'walk':mode,r,id);$('pins').append(b);return b
}
function pinPhoto(){
 $('pins').replaceChildren();
 let arr=pins[photoID]||[],a=view.clientWidth/view.clientHeight;
 if(a<1)arr=photoID===1?[arr[1]]:arr.slice(0,1);
 for(let [x,y,r,id] of arr){pin(id?'Shower':rooms[r][0],r,id,a<1?50:clamp(50+(x-50)*Math.max(1,1.5/a),12,88),y)}
}
function modelMarkers(){
 let boxes=[];for(let el of $('pins').children){
 let [x,z]=[[810,640],[855,265],[597,358],[909,574],[692,556],[912,869],[751,820],[692,993],[935,1205],[781,1220]][+el.dataset.r],p=new T.Vector3(x,119,z).project(modelCam);
 let l=(.5+p.x/2)*innerWidth,t=(.5-p.y/2)*innerHeight;
 el.style.left=l+'px';el.style.top=t+'px';
 el.hidden=l<75||l>innerWidth-75||t<94||t>innerHeight-(innerWidth<1051?185:120)||boxes.some(a=>Math.abs(a[0]-l)<141&&Math.abs(a[1]-t)<46);
 if(!el.hidden)boxes.push([l,t])
 }}
function caption(){
 let r=rooms[room],isPhoto=mode==='photo',isModel=mode==='model';
 $('room').textContent=isModel?'Residence 303':r[0];
 $('sub').textContent=isModel?'2 bed  ·  2 bath  ·  1,227 ft²':r[1];
 $('kicker').textContent=isPhoto?(available?'Depth photo':'Listing photo'):isModel?'Cutaway  /  Approximate':'3D walk  /  Approximate';
 $('counter').textContent=isPhoto?String(sequence.indexOf(photoID)+1).padStart(2,'0')+' / '+sequence.length:'';
 $('directions').hidden=isModel;
 if(mode==='tour'){
 $('kicker').textContent='360°  /  AI reconstruction';
 $('counter').textContent='0'+(tourOrder.indexOf(station)+1)+' / 09'
 }else if(mode==='walk')$('kicker').textContent='Walk  /  AI visualization';

}
function go(m,r=room,id,keep=false){
 if(m!=='tour'){stopFilm();disableSensors()}
 let stepInto=mode==='tour'&&m==='walk'&&room===r;
 if(stepInto){captureFade();yaw=az;pitch=clamp(el,-1.24,1.24)}
 $('loading').hidden=true;if(!available&&m!=='photo'){panel(false);return;}
 if(m!=='photo'&&!rooms[r][3])r=0;
 mode=m;room=r;stride=null;keys.clear();joy=[0,0];interacted=false;document.body.dataset.mode=m;
 for(let name of ['tour','photo','walk','model']){$(name).classList.toggle('on',name===m);$(name).setAttribute('aria-pressed',name===m)}
 $('pins').replaceChildren();$('stick').hidden=!(m==='walk'&&touch);
 if(m==='tour'){$('still').hidden=true;openSphere(r,id);if(!probeMap[station].image)$('loading').hidden=false}
 else if(m==='photo'){
 photoID=id||rooms[r][2][0];photoLoad(photoID);pinPhoto()
 }else{
 $('still').hidden=true;setup();roof.visible=m==='walk';roof.material.uniforms.isModel.value=m==='model'?1:0;
 if(m==='walk'){if(!keep&&!stepInto)lookAtNode(rooms[r][3]);if(!stepInto&&[6,7,10].includes(r))pitch=r===10?-.39:-.22;walkCam()}
 else{orbit=innerWidth<750?.04:1.22;angle=innerWidth<750?1.40:1.15;zoom=1;modelCamSet();
 for(let j of [1,6,4,9,2,3,8,7]){let b=pin(rooms[j][0],j,null,0,0);b.dataset.r=j}}
 }
 resize();caption();help();dirty=true;
}
function advance(d){
 if(mode==='tour'){stopFilm();advanceTour(d);return}
 if(mode==='photo'){let id=sequence[(sequence.indexOf(photoID)+d+sequence.length)%sequence.length];go(mode,rooms.findIndex(r=>r[2].includes(id)),id)}
 else if(mode==='walk')go(mode,(room+d+11)%11)
}
function schematic(){
 let s='<g stroke="#1e3936" stroke-width="10" fill="#fffef8"><path d="M487 321L913 116H1034V400H991V1293H604V459H556Z"/><path fill="none" d="M604 729H848V900M848 967V1049H714V997H848M780 1049V1117M604 1117H724M765 1117H878V1158M878 1216V1293M604 1179H685V1244"/></g><path stroke="#c3c0b4" stroke-width="4" fill="#e3e1d8" d="M710 486h60v120h-60zM610 465h40v255h-40zM870 482h66v151h-66zM711 739h105v130h-105zM724 935h110v50h-110zM619 740h31v225h-31zM707 342l-53-83 40-20 54 83zM695 1232h142v47H695z"/>';
 if(mode==='walk'){s+='<g transform="translate('+px+' '+pz+') rotate('+yaw*180/Math.PI+')"><path d="M0 0L-46 -88H46Z" fill="#de7a36" opacity=".42"/><circle r="17" fill="#de7a36" stroke="white" stroke-width="4"/></g>'}
 for(let [x,z,r] of [[863,264,1],[593,359,2],[695,554,4],[876,559,3],[751,822,6],[684,985,7],[918,894,5],[930,1214,8],[787,1207,9],[640,1240,10]]){
 s+='<g data-room="'+r+'" style="cursor:pointer" transform="translate('+x+' '+z+')"><circle r="38" fill="'+(room===r?'#a65829':'#203e3b')+'"/><text y="14" style="font:44px Arial;fill:white;stroke:none;text-anchor:middle">'+r+'</text></g>'}
 $('map').innerHTML=s;$('map').querySelectorAll('[data-room]').forEach(b=>b.onclick=()=>choose(+b.dataset.room))
}
function choose(i){closePanel();stopFilm();
 if(mode==='tour'&&rooms[i][3]&&i!==10){captureFade();go('tour',i);if(i===3){room=3;az=panAim=1.51;tiltAim=-.24;caption()}return}
 go(mode==='photo'||!rooms[i][3]?'photo':'walk',i)}
function panel(details){stopFilm();
 backFocus=document.activeElement;keys.clear();stride=null;$('veil').hidden=false;$('directory').hidden=details;$('info').hidden=!details;
 $('panelTitle').textContent=details?'The residence':'Explore rooms';$('close').focus();document.querySelector('aside').scrollTop=0;
 if(details)return;schematic();$('roomList').replaceChildren();
 rooms.forEach(([title,sub,ids,node],i)=>{
 if(!isPrivate&&!node)return;
 let b=document.createElement('button');b.className='roomline'+(i===room?' current':'');b.innerHTML=(isPrivate?'<img alt="" src="'+media[ids[0]][0]+'">':'')+(i&&node?i+' &nbsp; ':'')+title+'<small>'+(node&&i&&i!==5&&i!==7&&i!==10?sub:!node?'Photo':'')+'</small>';
 b.onclick=()=>choose(i);$('roomList').append(b)
 })
}
function closePanel(){$('veil').hidden=true;backFocus?.focus()}
$('roomsBtn').onclick=()=>panel(false);$('detailsBtn').onclick=()=>panel(true);$('close').onclick=closePanel;$('veil').onclick=e=>{if(e.target===$('veil'))closePanel()};
$('prev').onclick=()=>advance(-1);$('next').onclick=()=>advance(1);
for(let name of ['tour','photo','walk','model'])$(name).onclick=()=>{stopFilm();if(name!==mode)go(name);else if(name==='photo')go(mode,room,photoID);else go(name,room)};
if(!document.fullscreenEnabled)$('full').hidden=true;
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Fullscreen unavailable in this browser')}};
function field(x,z){
 if(z>1117)return x>878?8:x<688?10:9;if(z>729)return x>848?5:z>935||z>890&&x<713?7:6;
 if(z>443)return x<797?4:x<835?0:3;
 return x<639?2:1
}
function scrollZoom(d){if(mode==='tour'){stopFilm();fovAim=clamp(fovAim-d*.04,38,95);dirty=true;return}
 if(mode==='photo'){targetPush=clamp(targetPush+d*.00088,0,.56);interacted=true}
 if(mode==='model')zoom=clamp(zoom*Math.exp(d*.0013),.62,2.7);
 if(mode==='walk')walkFov=clamp(walkFov-d*.036,45,81);
 resize()
}
view.onwheel=e=>{e.preventDefault();scrollZoom(-e.deltaY)};
function pointDist(){let a=[...points.values()];return Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)}
view.onpointerdown=e=>{
 stopFilm();view.setPointerCapture(e.pointerId);
 points.set(e.pointerId,{x:e.clientX,y:e.clientY});stride=null;
 pointer={x:e.clientX,y:e.clientY,moved:false,dist:points.size>1?pointDist():0};interacted=true
};
view.onpointermove=e=>{
 if(mode==='tour'&&!pointer&&!reduce&&!film&&e.pointerType==='mouse'){headX=(e.clientX/innerWidth-.5)*4.2;headY=(.5-e.clientY/innerHeight)*2.4;dirty=true}
 if(!pointer||!points.has(e.pointerId))return;
 points.set(e.pointerId,{x:e.clientX,y:e.clientY});
 let dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
 if(points.size>1){let d=pointDist();scrollZoom((d-pointer.dist)*3);pointer.dist=d;pointer.moved=true;return}
 if(!pointer.moved&&Math.hypot(dx,dy)<3)return;pointer.x=e.clientX;pointer.y=e.clientY;pointer.moved=true;
 if(mode==='photo'){
 goal[0]=clamp(goal[0]-dx*3/innerWidth,-1,1);goal[1]=clamp(goal[1]-dy*3/innerHeight,-1,1)
 }else if(mode==='tour'){let speed=sphFov*.019/innerHeight;panAim-=dx*speed;tiltAim=clamp(tiltAim+dy*speed,-1.48,1.48)}else if(mode==='walk'){yaw-=dx*.0044;pitch=clamp(pitch+dy*.0044,-1.32,1.27)}
 else {orbit-=dx*.006;angle=clamp(angle+dy*.005,.52,1.56);resize()}
 dirty=true;
};
view.onpointerup=e=>{
 points.delete(e.pointerId);
 if(pointer&&!pointer.moved&&mode==='tour'){document.body.classList.toggle('clear');$('focus').setAttribute('aria-pressed',document.body.classList.contains('clear'))}

 if(pointer&&!pointer.moved&&mode==='walk'){
 let ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),camera);
 let dir=ray.ray.direction;if(dir.y<-.025){
 let length=Math.min(240,-98/dir.y);stride=[px+dir.x*length,pz+dir.z*length]
 }else toast('Tap the floor to move, or drag to look')
 }
 pointer=null
};
view.onpointercancel=()=>{points.clear();pointer=null};
let pad=$('stick');
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);pad.onpointermove(e)};
pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId)){
 let r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
 let f=Math.max(31,Math.hypot(x,y));joy=[x/f,-y/f];pad.firstChild.style.transform='translate('+x/f*30+'px,'+y/f*30+'px)';stride=null
}};
pad.onlostpointercapture=()=>{joy=[0,0];pad.firstChild.style.transform='none'};
window.onkeydown=e=>{
 if(!$('veil').hidden){if(e.key==='Escape')closePanel();if(e.key==='Tab'){
 let a=[...document.querySelectorAll('aside button,aside a')].filter(x=>x.offsetWidth);if(e.shiftKey&&document.activeElement===a[0]){e.preventDefault();a.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===a.at(-1)){e.preventDefault();a[0].focus()}}
 return}
 let k=e.key.toLowerCase();if(k==='?'||k==='h')help();
 if(k==='escape'){disableSensors();stopFilm();document.body.classList.remove('clear');$('focus').setAttribute('aria-pressed','false')}
 if(k==='p'&&available){film?stopFilm():beginFilm();return}
 if(mode==='tour'){stopFilm();if(k==='w'||k==='s'){go('walk',room)}else{keys.add(k);dirty=true}}
 if(k==='r')panel(false);if(k==='m'&&available)go('model');
 if(mode==='photo'&&['arrowright','arrowleft'].includes(k))advance(k==='arrowright'?1:-1);
 if(mode==='photo'&&k==='w'&&available)go('walk');
 if(mode==='model'){if(k==='arrowleft'||k==='arrowright')orbit+=k==='arrowright'?.11:-.11;resize()}
 if(mode==='walk'){stride=null;keys.add(k)}
 if(['+','=','-'].includes(k))scrollZoom(k==='-'?-135:135);
};
window.onkeyup=e=>keys.delete(e.key.toLowerCase());window.onblur=()=>{keys.clear();joy=[0,0];stride=null};
function tick(t){
 requestAnimationFrame(tick);if(!renderer||document.hidden)return;
 let dt=clamp((t-last)/1000,0,.06);last=t;
 if(mode==='walk'&&(stride||keys.size||joy[0]||joy[1])){let prevX=px,prevZ=pz;
 let k=a=>keys.has(a)?1:0; yaw+=(k('arrowright')-k('arrowleft'))*dt*1.54;
 pitch=clamp(pitch+(k('q')-k('e'))*dt,-1.25,1.25);
 let x=k('d')-k('a')+joy[0],z=k('w')+k('arrowup')-k('s')-k('arrowdown')+joy[1];
 let v=dt*(k('shift')?157:94)/Math.max(1,Math.hypot(x,z));
 if(stride){
 let dx=stride[0]-px,dz=stride[1]-pz,d=Math.hypot(dx,dz);
 if(d<v+.25)stride=null;else{let ox=px,oz=pz;move(v*dx/d,v*dz/d);if(px===ox&&oz===pz)stride=null}
 }else move(v*(x*Math.cos(yaw)+z*Math.sin(yaw)),v*(x*Math.sin(yaw)-z*Math.cos(yaw)));
 travelPhase+=Math.hypot(px-prevX,pz-prevZ)*.121;let newRoom=field(px,pz);if(room!==newRoom){room=newRoom;caption()}dirty=true
 }
 if(!dirty)return;dirty=false;
 if(mode==='tour')tourFrame(t,dt);else if(mode==='photo')paintPhoto(t,dt);
 else if(ready){
 if(mode==='walk'){walkCam();renderer.render(world,camera)}
 else {modelCamSet();renderer.render(world,modelCam);modelMarkers()}
 }
}
window.onresize=()=>{resize();if(mode==='photo')pinPhoto()};
if(!available&&!isPrivate){$('loading').hidden=true;$('room').textContent='Residence 303';$('sub').textContent='Use Rooms to view the floor plan';$('directions').hidden=true;panel(false)}else go(mode);requestAnimationFrame(tick);

