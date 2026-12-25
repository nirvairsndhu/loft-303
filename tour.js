let baked;const media=[],panoramas=[];
async function startPreview(){
 const keyText=location.hash.slice(1).replace(/-/g,'+').replace(/_/g,'/');
 try{
 const key=await crypto.subtle.importKey('raw',Uint8Array.from(atob(keyText),c=>c.charCodeAt(0)),{name:'AES-GCM'},false,['decrypt']);
 const asset=async(name,type)=>{
 const response=await fetch(name+'.bin');if(!response.ok)throw Error('Unavailable asset');
 const bytes=new Uint8Array(await response.arrayBuffer());
 const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12));
 if(!type){let binary='';const u=new Uint8Array(data);for(let i=0;i<u.length;i+=8192)binary+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(binary)}
 return URL.createObjectURL(new Blob([data],{type}))
 };
 const [lights,images]=await Promise.all([asset('light'),Promise.all(Array.from({length:9},(_,i)=>Promise.all([asset('room'+i,'image/jpeg'),asset('depth'+i,'image/png')])) )]);
 baked=lights;panoramas.push(...images);
 let script=document.createElement('script');script.src='app.js';document.body.append(script)
 }catch{$('fail').hidden=false}
}
startPreview()
