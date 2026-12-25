const T=THREE, $=s=>document.getElementById(s),tau=Math.PI*2,rad=v=>v*Math.PI/180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,f)=>a+(b-a)*f;
const vertex=`attribute vec3 tint;attribute float kind,illum;
varying vec3 wp,norm,base;
varying float materialID,ao;
varying vec2 st;
void main(){
wp=position;norm=normal;base=tint;ao=illum;st=uv;materialID=kind;
gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const fragment=`varying vec3 wp,norm,base;varying vec2 st;varying float materialID,ao;
uniform sampler2D visibilityMap;
uniform sampler2D map0,map1,map2,map3,map4,map5,map6,map7,map8;
uniform float strength;
uniform float isModel;
vec2 sphereUV(vec3 d,float a){
 return vec2(fract(.5+(atan(d.x,-d.z)-a)*.159154943),asin(clamp(d.y,-1.,1.))*.318309886+.5);
}
void accumulate(vec3 center,float angle,vec2 tile,sampler2D tex,vec3 n,vec3 eye,inout vec4 result){
 vec3 delta=wp-center;
 float dist=length(delta);vec3 d=delta/dist;
 float side=dot(n,-d);
 if(side<.035)return;
 vec2 uv=sphereUV(d,angle);
 float hit=exp2(11.*texture2D(visibilityMap,(tile+clamp(uv,.001,.999))/3.).r);
 float vis=1.-smoothstep(.016,.058,abs(dist-hit)/max(dist,55.));
 if(vis<=.001)return;
 float angleMatch=clamp(dot(eye,-d),.0,1.);
 float confidence=(.14+.86*pow(angleMatch,5.))*(.2+.80*side);
 float distanceMatch=1./(1.+.000025*dot(cameraPosition-center,cameraPosition-center));
 float w=vis*confidence*(.055+distanceMatch*distanceMatch);
 vec3 rgb=texture2D(tex,uv).rgb;
 result+=vec4(rgb*w,w);
}
vec3 photographic(vec3 raw,vec3 n,vec3 eye,float k){
 if(strength<.01||isModel>.5)return raw;
 vec4 sum=vec4(0.);
 if(wp.z<758.){
 accumulate(vec3(816.,94.,523.),-.14,vec2(0.,2.),map0,n,eye,sum);
 accumulate(vec3(777.,94.,336.),1.96,vec2(1.,2.),map1,n,eye,sum);
 accumulate(vec3(685.,94.,584.),1.04,vec2(2.,2.),map2,n,eye,sum);
 if(wp.z<523.)accumulate(vec3(630.,94.,344.),2.13,vec2(2.,0.),map8,n,eye,sum);
 }
 if(wp.z>431.&&wp.x>810.)accumulate(vec3(921.,94.,809.),3.14,vec2(0.,1.),map3,n,eye,sum);
 if(wp.z>700.&&wp.z<1123.){
 accumulate(vec3(733.,89.,908.),0.,vec2(1.,1.),map4,n,eye,sum);
 if(wp.z>853.)accumulate(vec3(689.,93.,1022.),2.95,vec2(1.,0.),map7,n,eye,sum);
 }
 if(wp.z>820.)accumulate(vec3(915.,94.,1162.),0.,vec2(0.,0.),map6,n,eye,sum);
 if(wp.z>1090.)accumulate(vec3(789.,91.,1194.),-1.57,vec2(2.,1.),map5,n,eye,sum);
 vec3 col=sum.rgb/max(sum.a,.000001);
 float level=min(1.,sum.a*15.);
 float opacity= .68;
 if(k==1.) opacity=.54;
 if(k==3.||k==7.)opacity=.68;
 if(k==6.)opacity=1.;
 if(k==4.)opacity=.60;if(k==8.)opacity=.14;if(k==0.&&wp.y<90.)opacity=.44;
 if(k>=10.)opacity=.72;
 float lum=dot(raw,vec3(.299,.587,.114));
 float physical=dot(col,vec3(.299,.587,.114));
 float check=1.-smoothstep(.14,.47,abs(physical-lum));
 if(k==6.||k>=10.)check=1.;
 col*=vec3(1.,1.014,1.04);
 return mix(raw,col,opacity*strength*level*(.025+.975*check));
}

float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float lamp(vec3 light,float fall){vec3 l=light-wp;return max(dot(normalize(l),normalize(norm)),0.)*fall/(fall+dot(l,l));}
float line(float v,float w){return 1.-smoothstep(0.,max(w,fwidth(v)*.8),abs(fract(v+.5)-.5));}
void main(){
float k=floor(materialID+.5);vec3 n=normalize(norm),v=normalize(cameraPosition-wp),c=base;
vec2 p=abs(n.y)>.65?wp.xz:vec2(abs(n.x)>.7?wp.z:wp.x,wp.y);
float grain=hash(floor(p*3.)),shine=.012;
if(k==1.){
 float u=noise(p*.033)*.105+noise(p*.18)*.047+grain*.034+noise(p*.003)*.14;
 c*=.85+u;shine=.13+u*.25;
}else if(k==2.){
 vec2 wood=p*vec2(.6,.032);wood.x+=noise(p*.06)*1.1;
 c*=.87+noise(wood)*.23+grain*.08-.09*line(p.x*.098,.009);shine=.17;
}else if(k==3.){
 vec2 q=p/vec2(14.2,4.7);q.x+=.5*mod(floor(q.y),2.);q+=.022*noise(p*1.1);
 c*=.95+.065*hash(floor(q))+.048*grain-.1*max(line(q.x,.033),line(q.y,.1));
}else if(k==4.){c*=.91+.14*grain+.055*noise(p*.24);
}else if(k==5.){gl_FragColor=vec4(1.,.968,.864,1.);return;
}else if(k==6.){
 vec2 q=vec2(wp.x*.13,wp.y*.07);float b=54.+58.*noise(vec2(floor(q.x/4.),2.));
 c=mix(vec3(.31,.50,.74),vec3(.86,.91,.99),smoothstep(50.,166.,wp.y));
 if(wp.y<b){c=mix(vec3(.19,.27,.39),vec3(.4,.52,.64),hash(floor(q/4.)));if(fract(q.x)>.19&&fract(q.y)>.26)c*=hash(floor(q))>.83?vec3(2.2,1.55,1.15):vec3(.51,.68,.93);}
 gl_FragColor=vec4(photographic(c,n,v,k),1.);return;
}else if(k==7.){c*=.98+.04*grain-.13*line(p.x/10.,.04);
}else if(k==8.){float f=fract(st.y*19.);
 c=f<.16?vec3(.26,.32,.34):f<.34?vec3(.70,.33,.27):f<.5?vec3(.78,.71,.53):f<.67?vec3(.27,.48,.54):c;c=mix(c,vec3(.68,.616,.541),smoothstep(.08,.46,fwidth(st.y)*19.));c*=.94+.12*grain;
}else if(k==9.){shine=.58;c+=.086*sin((wp.y+wp.z+wp.x)*.03);
}else if(k>=10.){
 vec2 q=st*vec2(8,5);float f=hash(floor(q+noise(q)*1.5));
 if(k==10.)c=f<.16?vec3(.14,.21,.24):f<.29?vec3(.95,.24,.16):f<.57?vec3(.11,.59,.63):f<.71?vec3(.93,.68,.24):base;
 if(k==11.&&f>.9)c=vec3(1.2-f,f*.57,.6);
 if(k==12.)c=f<.33?vec3(.27,.09,.08):f<.67?vec3(.72,.22,.12):vec3(.88,.73,.57);
 if(k==13.)c*=.65+.5*noise(q);
 c*=.91+.12*grain;
}else c*=.98+grain*.035;
vec3 refl=reflect(-v,n);
float day=lamp(vec3(572.,126.,276.),58000.)+lamp(vec3(860.,120.,140.),52000.);
float warm=lamp(vec3(902.,137.,555.),14830.)+.9*lamp(vec3(682.,135.,585.),12000.)+.78*lamp(vec3(817.,147.,364.),11400.)+lamp(vec3(710.,148.,817.),11000.)+.7*lamp(vec3(909.,156.,917.),25000.)+.65*lamp(vec3(701.,145.,1047.),21000.)+.95*lamp(vec3(812.,147.,1202.),20000.);
vec3 light=(.71+.09*n.y+.024*n.x)*vec3(1.02,1.,.97)+day*vec3(.24,.32,.47)+warm*vec3(.36,.305,.235);
float r=pow(max(dot(refl,normalize(vec3(902.,137.,555.)-wp)),0.),22.)+pow(max(dot(refl,normalize(vec3(862.,120.,140.)-wp)),0.),12.)+pow(max(dot(refl,normalize(vec3(570.,117.,276.)-wp)),0.),14.);
vec3 col=c*light+shine*(.078+min(1.,r)*vec3(.84,.85,.92));
col*=.32+.68*pow(max(ao,0.),1.28);
col=mix(col,vec3(.90,.85,.74),.07*smoothstep(200.,1020.,length(cameraPosition-wp)));
if(isModel<.5){
 if(k==1.||k==9.||k==2.){
 vec2 puv=sphereUV(refl,-.14);
 vec3 bounce=texture2D(map0,puv,3.5).rgb;
 if(wp.z>735.)bounce=texture2D(map4,sphereUV(refl,.0),3.8).rgb;
 float glaze=k==9.?.27:k==1.?.105:.085;
 col=mix(col,bounce,glaze*(.57+.86*pow(1.-abs(dot(v,n)),2.)));
 }
 col=col*vec3(1.,.968,.932);
 col=photographic(col,n,v,k);
 col=clamp((col-.48)*1.07+.47,0.,1.);
 }
 gl_FragColor=vec4(col,1.);
}`;
let view=$('view'),renderer,world,roof,camera,modelCam,photoScene,photoCam,loft,collisions,ready=false;
let px=808,pz=650,yaw=0,pitch=-.10,orbit=.67,angle=1.08,zoom=1,walkFov=70;
let pos=[0,0],goal=[0,0],slip=[0,0],push=0,targetPush=0,photoMesh,tex,frameId=0;
function init(){
 try{renderer=new T.WebGLRenderer({canvas:view,antialias:true,alpha:false,powerPreference:'high-performance'})}catch(e){return false}
 camera=new T.PerspectiveCamera(69,1,.75,2900);camera.rotation.order='YXZ';
 modelCam=new T.OrthographicCamera(-1,1,1,-1,1,4800);
 photoScene=new T.Scene();photoCam=new T.PerspectiveCamera(57,1,.05,80);
 world=new T.Scene();world.background=new T.Color(0x303c40);resize();return true
}
function setup(){
 if(ready||!renderer)return;
 loft=buildLoft(T);collisions=loft.obstacles;
 let ambient=Uint8Array.from(atob(baked),c=>c.charCodeAt(0)),j=0;
 prepareProbes();
 let uniforms={visibilityMap:{value:radialMap},strength:{value:1},isModel:{value:0}};
 probeMap.forEach((p,i)=>uniforms['map'+i]={value:p});
 let mat=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms});
 for(let g of loft.layers){
 let m=g.attributes.position.count;
 g.setAttribute('illum',new T.Uint8BufferAttribute(ambient.slice(j,j+m),1,true));j+=m;
 let mesh=new T.Mesh(g,mat);world.add(mesh);roof=mesh;
 }
 ready=true;
}
function resize(){
 if(!renderer)return;
 let w=view.clientWidth,h=view.clientHeight,a=w/h;
 renderer.setPixelRatio(Math.min(devicePixelRatio,Math.sqrt(2080000/(w*h)),2));renderer.setSize(w,h,false);
 camera.aspect=photoCam.aspect=a;camera.fov=clamp(walkFov+(a<.85?13:0),45,92);camera.updateProjectionMatrix();
 photoCam.fov=2*Math.atan(.598/Math.max(1,a/1.5))*180/Math.PI;photoCam.updateProjectionMatrix();
 let width=(1290*Math.abs(Math.sin(orbit))+626*Math.abs(Math.cos(orbit)))*1.13;
 let height=(1290*Math.abs(Math.cos(orbit))+626*Math.abs(Math.sin(orbit)))*Math.sin(angle)+214*Math.cos(angle);
 let v=Math.max(height*1.19,width/a)/zoom*(innerWidth<750?1.12:1);
 let offset=innerWidth<750?.058:0;modelCam.top=v*(.5-offset);modelCam.bottom=-v*(.5+offset);modelCam.left=-v*a*.5;modelCam.right=v*a*.5;modelCam.updateProjectionMatrix();dirty=true
}
function photoLoad(id){
 const sceneID=++frameId;
 goal=[0,0];pos=[0,0];push=targetPush=0;
 let orig=new Image(),depth=new Image();
 orig.src=media[id][0];depth.src=media[id][1];
 Promise.all([orig.decode(),depth.decode()]).then(()=>{
 if(sceneID!==frameId||mode!=='photo')return;
 if(!renderer){$('still').src=orig.src;$('still').hidden=false;return}
 let buf=document.createElement('canvas');buf.width=241;buf.height=161;let ctx=buf.getContext('2d');ctx.drawImage(depth,0,0);
 let data=ctx.getImageData(0,0,241,161).data;
 const g=new T.PlaneGeometry(2,2,240,160),p=g.attributes.position;
 for(let i=0;i<p.count;i++){
 let z=1/(.103+.725*data[i*4]/255);
 p.setXYZ(i,p.getX(i)*.996*z,p.getY(i)*.664*z,-z)}
 if(photoMesh){photoScene.remove(photoMesh);photoMesh.geometry.dispose();photoMesh.material.dispose();tex.dispose()}
 tex=new T.Texture(orig);tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;tex.anisotropy=4;
 photoMesh=new T.Mesh(g,new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));photoScene.add(photoMesh);
 dirty=true;photoStarted=performance.now();$('still').hidden=true
 }).catch(()=>{$('still').src=orig.src;$('still').hidden=false})
}
function pass(x,z,margin=11){
 if(x<498||z<129||z>1279||x>1023||z<321-(x-487)*.48+14||z>=465&&x<615||z>405&&x>980)return false;
 for(let [x1,z1,x2,z2,r] of collisions){
 let a=x2-x1,b=z2-z1,f=clamp(((x-x1)*a+(z-z1)*b)/(a*a+b*b||1),0,1);
 if((x-x1-a*f)**2+(z-z1-b*f)**2<(margin+r)**2)return false}
 return true
}
function move(dx,dz){
 if(pass(px+dx,pz))px+=dx;
 if(pass(px,pz+dz))pz+=dz
}
function lookAtNode(s){
 let [x,z,X,Z]=s;px=x;pz=z;yaw=Math.atan2(X-x,z-Z);pitch=-.125;
}
function walkCam(){
 camera.position.set(px,94+(reduce?0:Math.sin(travelPhase)*.88),pz);camera.rotation.set(pitch,-yaw,reduce?0:.003*Math.sin(travelPhase*.5));camera.updateMatrixWorld()
}
function modelCamSet(){
 modelCam.position.set(765+2010*Math.cos(angle)*Math.sin(orbit),80+2010*Math.sin(angle),711+2010*Math.cos(angle)*Math.cos(orbit));
 modelCam.lookAt(765,80,711);modelCam.updateMatrixWorld()
}
function paintPhoto(t,dt){
 if(!photoMesh)return;
 const a=photoCam.aspect,f=1-Math.exp(-dt*10),b=clamp((t-photoStarted)/4500,0,1);
 let intro=reduce||interacted?0:Math.sin(b*3.14159);
 for(let i=0;i<2;i++)pos[i]=lerp(pos[i],goal[i],f);
 push=lerp(push,targetPush,f);
 let mixPan=clamp(1-.081/Math.max(.09,.995-.598*Math.min(a,1.5)),.16,.89),panX=Math.max(0,.995-.598*Math.min(a,1.5)),panY=.663-.598/Math.max(1,a/1.5);
 photoCam.position.set(pos[0]*.060+intro*.049,-pos[1]*.038,push+.035*intro);
 photoCam.setViewOffset(1000*a,1000,pos[0]*panX*mixPan/(1.196/Math.max(1,a/1.5))*1000,pos[1]*panY*.24/(1.196/Math.max(1,a/1.5))*1000,1000*a,1000);
 renderer.render(photoScene,photoCam);
 if(intro>.000001||b<1||Math.abs(pos[0]-goal[0])+Math.abs(pos[1]-goal[1])+Math.abs(push-targetPush)>.0004)dirty=true
}
