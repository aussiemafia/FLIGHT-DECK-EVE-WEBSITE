// All displays use the same host or guest player. The invitation fragment selects the room.
window.familyTheatre='https://expanse-flight-deck-crew.markdavidwray1972.chatgpt.site/theatre';
window.mountStationPlayer=(surface,src=window.theatreInvite?window.familyTheatre+"#"+window.theatreInvite:window.familyTheatre)=>{
 const frame=document.createElement('iframe');frame.title='Screening controls and shared media';
 frame.allow='autoplay; fullscreen; clipboard-write; encrypted-media';frame.addEventListener('load',()=>frame.dataset.ready='1');frame.allowFullscreen=true;frame.referrerPolicy='no-referrer';frame.src=src;surface.replaceChildren(frame);
 return frame;
};

class SubjectScreen extends HTMLElement{
 connectedCallback(){
   if(this.shadowRoot)return;
   const shadow=this.attachShadow({mode:'open'});
   shadow.innerHTML='<style>:host{position:absolute;inset:0;display:block;container-type:size;background:#0b1b23;color:#f2f5ec;text-align:left;font:500 6cqh/1.3 system-ui;pointer-events:auto}section{height:100%;display:flex;flex-direction:column;box-sizing:border-box;padding:2.5cqh}form,nav{display:flex;gap:1cqw;align-items:center;margin:.6cqh 0}input,button,a{font:500 4.5cqh system-ui;border-radius:1cqh;padding:1.4cqh 1cqw;border:1px solid #5d8188;color:white;background:#19323c}input{min-width:0;flex:1}button,a{cursor:pointer}article{flex:1;min-height:0;background:#061018;overflow:hidden}article>*{width:100%;height:100%;border:0;object-fit:contain}p{margin:1cqh 0;font:4cqh system-ui}a[hidden]{display:none}</style><section><form><input type="url" aria-label="Subject or media link" placeholder="Paste a subject or media link" required><button>Show on screen</button></form><article></article><p role="status"></p><nav><a hidden target="_blank" rel="noopener noreferrer">Open source</a><button type="button">Close</button></nav></section>';
   for(const ev of ['pointerdown','pointerup','click','keydown','keyup','wheel'])this.addEventListener(ev,e=>e.stopPropagation());
   const form=shadow.querySelector('form'),input=form.querySelector('input'),stage=shadow.querySelector('article'),status=shadow.querySelector('p'),link=shadow.querySelector('a');
   form.onsubmit=e=>{
     e.preventDefault();let u;
     try{u=new URL(input.value);if(u.protocol!=='https:'||u.username||u.password)throw Error()}catch{status.textContent='Enter a valid HTTPS link.';return}
     let player;
     if(/\.(mp4|webm|ogv|mp3|ogg|m4a|wav)$/i.test(u.pathname)){
       player=document.createElement('video');player.controls=true;player.playsInline=true;player.src=u.href;
       player.onloadedmetadata=()=>{if(player.videoWidth)status.textContent=player.videoWidth+' × '+player.videoHeight+' · Source resolution'};
       player.onerror=()=>status.textContent='This media could not play here. Open the source to check it.';
       player.play().catch(()=>{});status.textContent='';
     }else{
       player=document.createElement('iframe');player.title='Subject media';player.referrerPolicy='strict-origin-when-cross-origin';player.allow='autoplay; encrypted-media; fullscreen';player.allowFullscreen=true;
       const yt=['www.youtube.com','youtube.com','youtu.be','m.youtube.com'].includes(u.hostname);
       const id=u.hostname==='youtu.be'?u.pathname.slice(1):u.searchParams.get('v')||u.pathname.split('/').pop();
       if(yt&&/^[\w-]{11}$/.test(id)){player.src='https://www.youtube-nocookie.com/embed/'+id;status.textContent=''}
       else{player.sandbox='allow-scripts allow-forms allow-presentation';player.src=u.href;status.textContent='If the publisher blocks embedding, use Open source.'}
     }
     link.href=u.href;link.hidden=false;stage.replaceChildren(player);
   };
   shadow.querySelector('nav button').onclick=()=>{this.dispatchEvent(new Event('screenclose'));this.remove()};
 }
}
customElements.define('subject-screen',SubjectScreen);
window.openSubjectScreen=surface=>{const player=document.createElement('subject-screen');surface.append(player);return player};

window.addEventListener('message',e=>{
 if(e.origin!==new URL(window.familyTheatre).origin||!Array.from(document.querySelectorAll('iframe')).some(f=>f.contentWindow===e.source))return;
 if(/^[a-f0-9]{24}$/.test(e.data?.screeningGroup||''))window.screeningGroup=e.data.screeningGroup;
});
