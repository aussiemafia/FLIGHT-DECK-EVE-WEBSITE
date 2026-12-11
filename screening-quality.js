(() => {
 const renditions=[2160,1440,1080],key='oasis-film-height';
 let value=2160;
 try{const saved=Number(localStorage.getItem(key));if(renditions.includes(saved))value=saved}catch{}
 const path=height=>'assets/exhibits/stellar-survey-'+height+'.mp4';
 function select(film,quality,choice){
   if(!renditions.includes(quality))return;
   const time=film.currentTime||0,play=!film.paused;
   value=quality;try{localStorage.setItem(key,String(value))}catch{}
   film.src=path(value);if(choice)choice.value=String(value);
   film.addEventListener('loadedmetadata',()=>{film.currentTime=Math.min(time,Math.max(0,film.duration-.05));if(play)film.play().catch(()=>{})},{once:true});
 }
 function controls(film,parent){
   const choice=document.createElement('select');choice.setAttribute('aria-label','Film resolution');
   for(const [height,label] of [[2160,'4K · 2160p'],[1440,'QHD · 1440p'],[1080,'Full HD · 1080p']])choice.add(new Option(label,String(height)));
   choice.value=String(value);choice.onchange=()=>select(film,Number(choice.value),choice);parent.append(choice);
   film.addEventListener('error',()=>{const i=renditions.indexOf(Number(choice.value));if(i>=0&&i<2)select(film,renditions[i+1],choice)});
 }
 window.screeningQuality={get height(){return value},path,controls};
})();
