const $=id=>document.getElementById(id),video=document.querySelector('video'),screenFrame=document.querySelector('iframe');
const keyText=location.hash.slice(1).replace(/-/g,'+').replace(/_/g,'/');
async function openAsset(path,mime,key){
 const res=await fetch(path+'.bin?v=3');if(!res.ok)throw Error('Asset unavailable');
 const bytes=new Uint8Array(await res.arrayBuffer());
 const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12));
 return URL.createObjectURL(new Blob([data],{type:mime}))
}
function returnToFilm(){
 $('showcase').hidden=true;$('home').hidden=false;screenFrame.removeAttribute('src');$('enter').focus()
}
async function init(){
 if(!keyText){$('msg').textContent='Use the complete preview link to open this project.';return}
 try{
 const key=await crypto.subtle.importKey('raw',Uint8Array.from(atob(keyText),c=>c.charCodeAt(0)),{name:'AES-GCM'},false,['decrypt']);
 const poster=await openAsset('cover','image/jpeg',key);
 video.poster=poster;$('msg').hidden=true;video.hidden=false;$('title').textContent='Koret Lofts  ·  Gastown';
 $('enter').disabled=false;
 $('enter').onclick=()=>{
 video.pause();$('home').hidden=true;$('showcase').hidden=false;screenFrame.src='tour.html'+location.hash;screenFrame.focus();
 };
 $('return').onclick=returnToFilm;
 const watch=$('watch');
 watch.hidden=false;
 const ready=openAsset('film','video/mp4',key);
 watch.onclick=()=>{watch.textContent='Opening…';ready.then(()=>{video.controls=true;watch.hidden=true;video.play().catch(()=>{video.controls=true})}).catch(()=>{})};
 video.onclick=()=>{if(!video.controls)watch.click()};
 video.src=await ready;
 video.onplay=()=>{watch.hidden=true;video.controls=true};
 video.addEventListener('ended',()=>{ $('enter').focus({preventScroll:true}) });
 }catch{$('watch').hidden=true;video.hidden=true;$('msg').hidden=false;$('msg').textContent='The preview needs the full link. Open it from the original email or try again.'}
}
window.addEventListener('hashchange',()=>location.reload());init()
