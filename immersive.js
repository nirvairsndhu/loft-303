// x, z, compass heading, height, room, initial bearing, pitch, connected views
const places=[
 [816,523,-.14,94,0,-.16,-.113,[1,2,3]],
 [777,336,1.96,94,1,2.18,-.16,[0,8,2]],
 [685,584,1.04,94,4,1.04,-.185,[0,1]],
 [921,809,3.14,94,5,3.54,-.092,[0,4,6]],
 [733,908,0,89,6,-.083,-.161,[3,7]],
 [789,1194,-1.57,91,9,-2.54,-.073,[6]],
 [915,1162,0,94,8,-.22,-.116,[3,5]],
 [689,1022,2.95,93,7,4.378,-.154,[4]],
 [630,344,2.13,94,2,4.50,-.14,[1,0]]
];
let tourOrder=[0,1,8,2,3,4,7,6,5],station=0,baseHeading=0,panAim=0,tiltAim=0,fovAim=69,sphFov=69,az=0,el=0,parX=0,parY=0,headX=0,headY=0,enter=0,glide=0,panScene,panCamera,shell,film=false,filmStart=0,slow=0,orbitTip=0,probeMap=[],radialMap,probesReady=0,depthCanvas,travelPhase=0,oldPixel,panShake=0;
let sensorState=null;
function disableSensors(){window.removeEventListener('deviceorientation',trackDevice);sensorState=null;$('sensor').setAttribute('aria-pressed','false')}
function trackDevice(e){
 if(!sensorState||e.alpha==null||e.beta==null||e.gamma==null)return;
 const dir=V3(0,0,-1).applyEuler(new T.Euler(rad(e.beta),rad(e.gamma),rad(e.alpha),'ZXY')).applyAxisAngle(V3(1,0,0),-Math.PI/2);
 let a=Math.atan2(dir.x,-dir.z),b=Math.asin(clamp(dir.y,-1,1));
 if(sensorState.a!=null){
 panAim+=fractAngle(a-sensorState.a);tiltAim=clamp(tiltAim+b-sensorState.b,-1.42,1.42);dirty=true}
 sensorState={a,b}
}
if('DeviceOrientationEvent' in window&&window.isSecureContext&&navigator.maxTouchPoints){
 $('sensor').hidden=false;
 $('sensor').onclick=async()=>{
 if(sensorState){disableSensors();return}
 try{
 if(DeviceOrientationEvent.requestPermission&&await DeviceOrientationEvent.requestPermission()!=='granted')return toast('Motion access is off. Drag to look around.');
 stopFilm();sensorState={};window.addEventListener('deviceorientation',trackDevice);$('sensor').setAttribute('aria-pressed','true');
 setTimeout(()=>{if(sensorState&&sensorState.a==null){disableSensors();toast('No motion sensor detected. Drag to look around.')}},3000)
 }catch{toast('Motion access unavailable. Drag to look around.')}
 }
}
const tourPlace=r=>[0,1,8,0,2,3,4,7,6,5,5][r]??0;
const fractAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const V3=(x,y,z)=>new T.Vector3(x,y,z);
let probeSetup=false;
function prepareProbes(){
 if(probeSetup)return;probeSetup=true;
 depthCanvas=document.createElement('canvas');depthCanvas.width=3072;depthCanvas.height=1536;
 let ctx=depthCanvas.getContext('2d');ctx.fillStyle='#aaa';ctx.fillRect(0,0,3072,1536);
 radialMap=new T.CanvasTexture(depthCanvas);radialMap.generateMipmaps=false;radialMap.minFilter=T.LinearFilter;
 for(let [i,[url,r]] of panoramas.entries()){
 let tex=new T.TextureLoader().load(url,()=>{dirty=true;probesReady++;if(station===i)$('loading').hidden=true},undefined,()=>toast('A room view could not load. Try Walk.'));
 tex.wrapS=T.RepeatWrapping;tex.anisotropy=4;probeMap.push(tex);
 let d=new Image();d.onload=()=>{ctx.drawImage(d,i%3*1024,Math.floor(i/3)*512,1024,512);radialMap.needsUpdate=true;dirty=true};d.src=r
 }
 panScene=new T.Scene();panCamera=new T.PerspectiveCamera(68,1,.1,2500);panCamera.rotation.order='YXZ';
 const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{uMap:{value:probeMap[0]},distances:{value:radialMap},offset:{value:new T.Vector2(0,2)},bearing:{value:0},stepUV:{value:new T.Vector2(1/1774,1/887)}},vertexShader:`
 varying vec2 st;uniform sampler2D distances;uniform vec2 offset;uniform float bearing;
 void main(){st=uv;float a=(st.x-.5)*6.2831853+bearing,b=(st.y-.5)*3.14159265;
 vec3 dir=vec3(sin(a)*cos(b),sin(b),-cos(a)*cos(b));
 float dist=exp2(11.*texture2D(distances,(clamp(st,.002,.998)+offset)/3.).r);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(dir*clamp(dist,45.,920.),1.);}`,
 fragmentShader:`varying vec2 st;uniform sampler2D uMap;uniform vec2 stepUV;
 void main(){
 vec2 uv=st;vec3 c=texture2D(uMap,uv).rgb;
 vec3 n=texture2D(uMap,uv+vec2(stepUV.x,0.)).rgb+texture2D(uMap,uv-vec2(stepUV.x,0.)).rgb+texture2D(uMap,uv+vec2(0.,stepUV.y)).rgb+texture2D(uMap,uv-vec2(0.,stepUV.y)).rgb;
 c=clamp(c+(4.*c-n)*.134,0.,1.);
 float seam=abs(fract(st.x+.5)-.5);
 if(seam<.011)c=mix(c,texture2D(uMap,vec2(1.-st.x,st.y)).rgb,.5*(1.-smoothstep(.0,.01,seam)));
 c=pow(c,vec3(.976,.958,.941))*vec3(.995,1.,1.024);
 gl_FragColor=vec4(c,1.);
 }`});
 shell=new T.Mesh(new T.PlaneGeometry(2,2,384,192),mat);shell.frustumCulled=false;panScene.add(shell);
}
function openSphere(r,id){
 prepareProbes();
 let i=id??tourPlace(r);station=i;let s=places[i];room=s[4];px=s[0];pz=s[1];enter=performance.now();
 let un=shell.material.uniforms;un.uMap.value=probeMap[i];un.offset.value.set(i%3,2-Math.floor(i/3));un.bearing.value=s[2];
 $('loading').hidden=!!probeMap[i].image;
 if(probeMap[i].image){$('loading').hidden=true;un.stepUV.value.set(1/probeMap[i].image.width,1/probeMap[i].image.height)}
 baseHeading=s[5];panAim=baseHeading;az=panAim-(reduce?0:.065);el=tiltAim=s[6];sphFov=fovAim=innerWidth>innerHeight?68:81;
 headX=headY=parX=parY=0;
 for(let j of s[7]){
 let q=places[j],b=pin(rooms[q[4]][0],q[4],null,0,0);
 b.classList.add('beacon');b.dataset.to=j;b.onclick=()=>{stopFilm();flyTo(j)};
 }
}
function captureFade(){
 if(!renderer||reduce||mode!=='tour'||!shell)return;
 renderer.render(panScene,panCamera);let layer=$('fade');layer.width=view.width;layer.height=view.height;
 layer.getContext('2d').drawImage(view,0,0);layer.getAnimations().forEach(a=>a.cancel());
 layer.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(1.12)'}],{duration:530,easing:'ease-in-out'})
}
function flyTo(i){captureFade();go('tour',places[i][4],i);filmStart=performance.now();dirty=true}
function stopFilm(){film=false;$('play').setAttribute('aria-pressed','false');$('playText').textContent='Play tour';document.body.classList.remove('playing');$('play').setAttribute('aria-label','Play guided tour');dirty=true}
function beginFilm(){disableSensors();if(mode!=='tour')go('tour',0);film=true;filmStart=performance.now();$('play').setAttribute('aria-pressed','true');$('playText').textContent='Pause';$('play').setAttribute('aria-label','Pause guided tour');document.body.classList.add('playing');dirty=true}
function markPlaces(){
 let active=[];let src=places[station];
 for(let b of $('pins').children){
 let j=+b.dataset.to,s=places[j],x=s[0]-src[0],z=s[1]-src[1],d=Math.hypot(x,z);
 let theta=Math.atan2(x,-z);
 if(station===3&&j===4)theta=3.60;
 if(station===4&&j===3)theta=1.73;
 if(station===4&&j===7)theta=3.72;
 if(station===6&&j===5)theta=-1.78;
 if(station===5&&j===6)theta=1.34;
 if(station===0&&j===2)theta=-1.56;
 if(station===1&&j===8)theta=-1.11;
 if(station===2&&j===0)theta=1.28;
 if(station===7&&j===4)theta=.22;
 let p=V3(Math.sin(theta)*200,-52,-Math.cos(theta)*200).project(panCamera);
 let l=(.5+p.x*.5)*innerWidth,t=(.5-p.y*.5)*innerHeight;
 b.hidden=p.z>1||p.z<0||l<62||l>innerWidth-62||t<101||t>innerHeight-(innerWidth<1051?193:123)||active.some(a=>Math.abs(a[0]-l)<140&&Math.abs(a[1]-t)<48);
 if(!b.hidden){active.push([l,t]);b.style.left=l+'px';b.style.top=t+'px'}
 }
}
function advanceTour(d){let ix=tourOrder.indexOf(station);flyTo(tourOrder[(ix+tourOrder.length+d)%tourOrder.length])}
function faceStep(back=false){
 let src=places[station],j=src[7].slice().sort((a,b)=>Math.cos(az-Math.atan2(places[b][0]-src[0],src[1]-places[b][1]))-Math.cos(az-Math.atan2(places[a][0]-src[0],src[1]-places[a][1])));
 flyTo(back?j.at(-1):j[0])
}
function tourFrame(t,dt){
 let f=1-Math.exp(-dt*12),s=places[station];
 if(film){
 let u=clamp((t-filmStart)/6900,0,1),sweep=[1.49,1.62,1.83,1.34,1.31,1.71,1.19,1.4,1.6][station];
 if(u>=1){if(station===tourOrder.at(-1)){stopFilm();help()}else advanceTour(1);return}
 panAim=s[5]+sweep*(.5-.5*Math.cos(u*Math.PI))*(station===2||station===8?-1:1);
 tiltAim=s[6]-.043*Math.sin(u*Math.PI);fovAim=(innerWidth>innerHeight?68:81)-6*Math.sin(u*Math.PI);
 }
 let k=a=>keys.has(a)?1:0;
 panAim+=dt*1.24*(k('arrowright')+k('d')-k('arrowleft')-k('a'));
 tiltAim=clamp(tiltAim+dt*.96*(k('arrowup')-k('arrowdown')),-1.48,1.48);
 az=lerp(az,panAim,f);el=lerp(el,tiltAim,f);sphFov=lerp(sphFov,fovAim,f);parX=lerp(parX,headX,f*.54);parY=lerp(parY,headY,f*.54);
 let dolly=reduce?0:-4*Math.exp(-Math.max(t-enter,0)/355);
 panCamera.position.set(Math.cos(az)*parX+Math.sin(az)*dolly,parY,Math.sin(az)*parX-Math.cos(az)*dolly);
 panCamera.rotation.set(el,-az,0);panCamera.fov=sphFov;panCamera.aspect=innerWidth/innerHeight;
 panCamera.updateProjectionMatrix();panCamera.updateMatrixWorld();renderer.render(panScene,panCamera);markPlaces();
 dirty=film||keys.size>0||Math.abs(dolly)>.01||Math.abs(panAim-az)+Math.abs(tiltAim-el)+Math.abs(fovAim-sphFov)+Math.abs(parX-headX)+Math.abs(parY-headY)>.00022;
}
