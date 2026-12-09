import {keypadHousing} from './keypad-model.mjs';
// Project the DOM controls onto the same planes as the three WebGL displays.
export function installDisplayControls(T,scene,camera,activities,theatreScreen){
 const layer=document.createElement('div'),cameraLayer=document.createElement('div');
 layer.className='display-layer';cameraLayer.className='display-camera';layer.append(cameraLayer);document.body.append(layer);
 const holders=activities.screens.map(s=>{
   const root=document.createElement('section');root.className='dome-console';root.hidden=true;cameraLayer.append(root);
   const controls=document.createElement('div');root.append(controls);
   const btn=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;controls.append(b);return b};
   const next=btn('Next step',()=>activities.advance(s,0)),other=btn('Other answer',()=>activities.advance(s,1));
   btn('Change lesson',()=>activities.change(s));
   let player;const media=btn('My subject',()=>{if(player){player.remove();player=null;media.textContent='Media'}else{player=document.createElement('div');player.className='dome-player';root.prepend(player);const surface=window.openSubjectScreen(player);surface.addEventListener('screenclose',()=>{player.remove();player=null;media.textContent='My subject'});media.textContent='Lesson'}});
   return {s,root,next,other};
 });
 const reader=keypadHousing();reader.position.set(-2.03,1.53,13.45);reader.rotation.y=Math.PI;reader.scale.setScalar(.013);
 scene.add(reader);
 const pad=document.createElement('station-keypad');pad.className='dome-door-pad';pad.setAttribute('aria-label','Screening theatre keypad');cameraLayer.append(pad);
 const movie=document.createElement('section');movie.className='theatre-projection';cameraLayer.append(movie);
 const glass=document.createElement('div'),controls=document.createElement('nav');
 const film=document.createElement('video');film.src=window.screeningQuality.path(window.screeningQuality.height);film.muted=true;film.loop=true;film.playsInline=true;film.preload='metadata';film.controls=true;
 glass.append(film);movie.append(glass,controls);
 window.screeningQuality.controls(film,controls);
 const format=document.createElement('span');format.className='film-format';film.addEventListener('loadedmetadata',()=>{format.textContent=film.videoWidth+' × '+film.videoHeight});controls.append(format);
 function control(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;controls.append(b)}
 control('Cinema view',()=>{if(document.fullscreenElement)document.exitFullscreen();else (glass.querySelector('subject-screen')||glass.querySelector('iframe')||film).requestFullscreen?.().catch(()=>{})});
 control('My subject',()=>{film.pause();const p=window.openSubjectScreen(glass);p.addEventListener('screenclose',()=>film.play().catch(()=>{}))});
 let family=null;
 function admit(){
   if(!family){glass.replaceChildren();film.pause();family=window.mountStationPlayer(glass);
     family.addEventListener('load',()=>family.contentWindow.postMessage({keypad:'admit'},new URL(window.familyTheatre).origin),{once:true});
   }
 }
 window.addEventListener('theatre-admitted',admit);
 control('Theatre keypad',()=>window.stationDoor.inspect());
 control('Own screen',()=>{family=null;window.screeningGroup='';glass.replaceChildren(film);film.play().catch(()=>{})});
 const mirror=new T.Matrix4().makeScale(1,-1,1),m=new T.Matrix4(),v=new T.Vector3();
 return ()=>{
   camera.updateMatrixWorld();
   const f=innerHeight/(2*Math.tan(camera.fov*Math.PI/360));layer.style.perspective=f+'px';
   theatreScreen.updateWorldMatrix(true,false);
   movie.hidden=camera.position.x < -11.55 || camera.position.x > 11.55 || camera.position.z<12||camera.position.z>63||(camera.position.z<35.6&&Math.abs(camera.position.x)>2.08);
   if(!movie.hidden){
     m.multiplyMatrices(camera.matrixWorldInverse,theatreScreen.matrixWorld).premultiply(mirror).multiply(mirror);
     const a=m.elements.slice();for(let j=0;j<12;j++)if(j%4!==3)a[j]*=100*17.2/3840;
     for(let j=12;j<15;j++)a[j]*=100;
     movie.style.transform='translateZ('+f+'px) matrix3d('+a.join(',')+') translate(-50%,-50%)';
     if(!family&&film.isConnected&&film.paused&&!glass.querySelector('subject-screen')&&!film.dataset.started){film.dataset.started='1';film.play().catch(()=>{})}
   }else if(!film.paused){film.pause();delete film.dataset.started}
   reader.updateWorldMatrix(true,false);pad.hidden=camera.position.distanceTo(reader.position)>7||camera.position.z>reader.position.z;
   if(!pad.hidden){
     m.multiplyMatrices(camera.matrixWorldInverse,reader.matrixWorld).premultiply(mirror).multiply(mirror);
     const a=m.elements.slice();for(let j=0;j<12;j++)if(j%4!==3)a[j]*=100*42/320;
     for(let j=12;j<15;j++)a[j]*=100;
     pad.style.transform='translateZ('+f+'px) matrix3d('+a.join(',')+') translate(-50%,-50%)';
   }
   for(const {s,root,next,other} of holders){
     const dx=camera.position.x-s.x,dz=camera.position.z-s.z;
     root.hidden=Math.hypot(dx,dz)>5.8||dx*s.x+dz*s.z>=0;
     if(root.hidden)continue;
     s.mesh.updateWorldMatrix(true,false);
     v.setFromMatrixPosition(s.mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse);if(v.z>=-.15){root.hidden=true;continue}
     m.multiplyMatrices(camera.matrixWorldInverse,s.mesh.matrixWorld).premultiply(mirror).multiply(mirror);
     const a=m.elements.slice();for(let j=0;j<12;j++)if(j%4!==3)a[j]*=3.91/800;
     root.style.transform='translateZ('+f+'px) matrix3d('+a.map((n,i)=>i<12?n*100:n).map((n,i)=>i>=12&&i<=14?n*100:n).join(',')+') translate(-50%,-50%)';
     const quiz=s.lessonIndex===0&&s.page===flightLessons[s.track[0]].length-1;
     next.textContent=quiz?s.answers[0]:'Next step';other.hidden=!quiz;other.textContent=s.answers[1];
   }
 };
}

export function academyDisplays(T,camera,screens){
 const layer=document.querySelector('.display-camera'),mirror=new T.Matrix4().makeScale(1,-1,1);
 const subjects={'Flight school':'Flight school','Exploration lab':'Exploration and cartography','Industry exchange':'Industry and commerce','Mission theatre':'Combat and missions'};
 const panels=screens.map(({room,mesh})=>{
   const el=document.createElement('section');el.className='academy-display';el.hidden=true;layer.append(el);
   const heading=document.createElement('h2'),body=document.createElement('p'),nav=document.createElement('nav');
   const lessons=campusSubjects.find(s=>s[0]===subjects[room.title])[2];let lesson=0,exercise=false;
   function paint(){heading.textContent=lessons[lesson][0];body.textContent=lessons[lesson][exercise?2:1]}
   function button(title,action){const b=document.createElement('button');b.textContent=title;b.onclick=action;nav.append(b);return b}
   const toggle=button('Exercise',()=>{exercise=!exercise;toggle.textContent=exercise?'Briefing':'Exercise';paint()});
   button('Next subject',()=>{lesson=(lesson+1)%lessons.length;exercise=false;toggle.textContent='Exercise';paint()});
   button('My media',()=>{if(!el.querySelector('subject-screen'))window.openSubjectScreen(el)});
   el.append(heading,body,nav);paint();return {room,mesh,el};
 });
 const m=new T.Matrix4(),v=new T.Vector3();
 return ()=>{
   const f=innerHeight/(2*Math.tan(camera.fov*Math.PI/360));
   for(const {mesh,room,el} of panels){
     mesh.getWorldPosition(v);const dx=camera.position.x-v.x,dz=camera.position.z-v.z;
     el.hidden=Math.hypot(dx,dz)>9.4||dx*room.dx+dz*room.dz>=0||v.applyMatrix4(camera.matrixWorldInverse).z>=-.1;
     if(el.hidden)continue;
     m.multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld).premultiply(mirror).multiply(mirror);
     const a=m.elements.slice();for(let j=0;j<12;j++)if(j%4!==3)a[j]*=418/800;
     for(let j=12;j<15;j++)a[j]*=100;
     el.style.transform='translateZ('+f+'px) matrix3d('+a.join(',')+') translate(-50%,-50%)';
   }
 };
}
