import * as T from './assets/engine/three.mjs';

const turns=Math.PI/4;
const benches=Array.from({length:8},(_,i)=>{
  const a=i*turns+.31;
  return {x:6.40*Math.cos(a),z:-6.40*Math.sin(a)};
});
const courses=[
  {bench:0,route:'wormholes',label:'Wormhole navigation',question:'When should you bookmark the far side?',answers:['Immediately after crossing','After leaving the system'],correct:0},
  {bench:3,route:'estimate',label:'Mining survey',question:'Which time belongs in your hourly estimate?',answers:['Mining cycles alone','The whole trip, including travel'],correct:1},
  {bench:6,route:'dscan',label:'Directional scan',question:'How do you isolate a contact’s direction?',answers:['Narrow the scan cone','Increase cargo capacity'],correct:0}
];
const tracks=[['wormholes','systems','rolling','guides','story'],['estimate','reference','gas','pi','split','blue-loot'],['dscan','ships','fits','sites','drifters','audit']];
const radial=(bench,r)=>({x:bench.x*r/6.4,z:bench.z*r/6.4});
const screens=courses.map((c,i)=>({...c,track:tracks[i],lessonIndex:0,...radial(benches[c.bench],11.2),page:0,feedback:''}));

export function fixturesClear(x,z){
  if(z>13.5&&z<19.25&&Math.abs(x)>2.1&&Math.abs(x)<2.75)return false;
  return screens.every(s=>{
    const nx=s.x/11.2,nz=s.z/11.2,dx=x-s.x,dz=z-s.z;
    return Math.abs(dx*nx+dz*nz)>.46||Math.abs(dx*nz-dz*nx)>2.25;
  });
}
export function installActivities(scene,observer,keys){
  const actions=document.querySelector('#activities'),primary=document.querySelector('#act'),next=document.querySelector('#next-slide'),alt=document.querySelector('#other-answer'),switchLesson=document.querySelector('#change-lesson');
  const frame=new T.MeshStandardMaterial({color:0x384953,metalness:.65,roughness:.37});
  const casing=new T.MeshStandardMaterial({color:0xccd6d4,metalness:.27,roughness:.44});
  const glow=new T.MeshBasicMaterial({color:0xb2f5fd});
  function part(parent,w,h,d,x,y,z,mat){
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),mat);
    mesh.position.set(x,y,z);mesh.castShadow=mat!==glow;mesh.receiveShadow=true;parent.add(mesh);return mesh;
  }
  function panel(parent,w,h,x,y,z,width=1024,height=512){
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,toneMapped:false}));
    mesh.position.set(x,y,z);parent.add(mesh);
    return {mesh,ctx:canvas.getContext('2d'),texture};
  }
  function wrap(ctx,text,x,y,width,line){
    let words='';
    for(const word of text.split(' ')){
      const trial=words?words+' '+word:word;
      if(words&&ctx.measureText(trial).width>width){ctx.fillText(words,x,y);y+=line;words=word}else words=trial;
    }
    ctx.fillText(words,x,y);
  }
  function currentLesson(s){return flightLessons[s.track[s.lessonIndex]]}
  function paint(s){
    const {ctx:g,texture}=s.panel,lesson=currentLesson(s);
    g.fillStyle='#0d202c';g.fillRect(0,0,1024,512);
    g.fillStyle='#70d7df';g.fillRect(0,0,1024,9);g.font='600 26px system-ui';
    g.fillText('FLIGHT ACADEMY',48,63);g.fillStyle='#f5f5e9';g.font='600 52px system-ui';g.fillText(s.lessonIndex?lesson[0]:s.label,48,142,925);
    const quiz=s.lessonIndex===0&&s.page===lesson.length-1;
    g.font='37px system-ui';wrap(g,quiz?s.question:lesson[s.page+1],48,228,918,51);
    g.fillStyle='#a6d5db';g.font='26px system-ui';wrap(g,s.feedback||(quiz?'Choose an answer':'Lesson '+(s.page+1)+' of '+(lesson.length-1)),48,423,920,31);
    texture.needsUpdate=true;
  }
  for(const s of screens){
    const mount=new T.Group();mount.position.set(s.x,0,s.z);mount.rotation.y=Math.atan2(-s.x,-s.z);
    scene.add(mount);part(mount,1.6,.12,.58,0,.06,0,frame);
    for(const x of [-.57,.57])part(mount,.14,1.1,.22,x,.58,0,casing);
    part(mount,4.04,2.10,.21,0,1.96,0,frame);
    s.panel=panel(mount,3.91,1.96,0,1.96,.113);s.mesh=s.panel.mesh;paint(s);
  }
  // A framed passage terminates at the pavilion entrance. The paired arrival is inside the theatre door.
  const passage=new T.Group();scene.add(passage);
  for(const side of [-1,1]){
    part(passage,.26,3.35,5.8,side*2.42,1.675,16.4,casing);
    part(passage,.035,.07,5.6,side*2.28,.32,16.4,glow);
  }
  part(passage,5.08,.28,5.8,0,3.45,16.4,casing);
  for(const z of [13.58,15.45,17.32,19.16]){
    for(const sign of [-1,1])part(passage,.18,3.2,.22,sign*2.23,1.6,z,frame);
    part(passage,4.62,.16,.22,0,3.21,z,frame);
    part(passage,3.66,.025,.12,0,3.11,z,glow);
  }
  const marquee=new T.Group();marquee.position.set(0,0,13.41);marquee.rotation.y=Math.PI;scene.add(marquee);
  part(marquee,4.38,.57,.12,0,3.44,0,frame);
  const sign=panel(marquee,4.24,.48,0,3.44,.07,1024,120);sign.ctx.fillStyle='#112c36';sign.ctx.fillRect(0,0,1024,120);sign.ctx.fillStyle='#e0fffb';sign.ctx.textAlign='center';sign.ctx.font='600 70px system-ui';sign.ctx.fillText('SCREENING THEATRE',512,85);sign.texture.needsUpdate=true;

  // Show the first rows and projection wall through the open pavilion, before crossing.
  const upholstery=new T.MeshStandardMaterial({color:0x284f80,roughness:.84});
  const stage=new T.Group();scene.add(stage);
  for(let row=0;row<3;row++)for(const side of [-1,1]){
    const x=side*1.61,z=20.9+row*1.48,h=.18+row*.14;
    part(stage,.13,h+.26,.2,x,(h+.26)/2,z,frame);
    const back=new T.Mesh(new T.SphereGeometry(1,16,10),upholstery);
    back.scale.set(.42,.43,.13);back.position.set(x,h+.61,z-.24);stage.add(back);
    const pad=back.clone();pad.scale.set(.43,.13,.39);pad.position.set(x,h+.27,z);stage.add(pad);
  }
  const image=new T.TextureLoader().load('assets/exhibits/fortizar.webp');image.colorSpace=T.SRGBColorSpace;
  const screen=new T.Mesh(new T.PlaneGeometry(4,2.05),new T.MeshBasicMaterial({map:image}));screen.position.set(0,1.71,27.8);screen.rotation.y=Math.PI;stage.add(screen);
  for(const x of [-.92,.92])part(stage,.045,.018,11.3,x,.023,19.8,glow);
  const academy=new T.Group();academy.position.set(-15.6,0,0);academy.rotation.y=Math.PI/2;scene.add(academy);
  for(const z of [-1.35,1.35]){
    for(const x of [-1.9,1.9])part(academy,.18,3.1,.32,x,1.55,z,casing);
    part(academy,3.98,.24,.32,0,3.16,z,casing);
    part(academy,3.65,.04,.16,0,3.02,z,glow);
  }
  const plaque=panel(academy,3.65,.48,0,3.18,1.53,1024,120);
  plaque.ctx.fillStyle='#132530';plaque.ctx.fillRect(0,0,1024,120);plaque.ctx.fillStyle='#d9ffff';plaque.ctx.font='600 74px system-ui';plaque.ctx.textAlign='center';plaque.ctx.fillText('ACADEMY ROTUNDA',512,85);plaque.texture.needsUpdate=true;
  let seat=null,entry=null,active=null,choice=null,travelling=false;
  function stand(){Object.assign(observer,entry);seat=null;keys.clear();update()}
  function sit(b){
    entry={...observer};seat=b;
    Object.assign(observer,{x:b.x,z:b.z,yaw:Math.atan2(-b.x,-b.z),pitch:.045});
    keys.clear();update();
  }
  function choose(s,index){
    if(s.lessonIndex>0&&s.page===currentLesson(s).length-2){s.page=0;s.feedback='Lesson complete.'}
    else if(s.lessonIndex===0&&s.page===currentLesson(s).length-1){
      if(index!==s.correct){s.feedback='Try again. Review what you would do in flight.'}
      else{s.page=0;s.feedback='Correct. Lesson complete.'}
    }else{s.page++;s.feedback=''}
    paint(s);update();
  }
  function update(){
    if(!seat&&!travelling&&observer.x<=-16.3&&observer.x>-17.5&&Math.abs(observer.z)<1.72){travelling=true;keys.clear();location.assign('rotunda.html?entry=dome');return}
    if(!seat&&!travelling&&observer.z>=18.85&&observer.z<20&&Math.abs(observer.x)<2.06){
      travelling=true;keys.clear();location.assign('concourse.html#plaza-entry');return;
    }
    let best=null,distance=Infinity;
    if(!seat)for(const b of benches){
      const d=Math.hypot(observer.x-b.x,observer.z-b.z);
      if(d<1.9&&d<distance){distance=d;best=b}
    }
    active=seat?screens.find(s=>benches[s.bench]===seat):screens.find(s=>Math.hypot(observer.x-s.x,observer.z-s.z)<3.2);
    choice=seat?stand:best?()=>sit(best):active?()=>choose(active,0):null;
    actions.hidden=!choice;primary.hidden=!seat&&!best;primary.textContent=seat?'Stand up · E':best?'Sit here · E':active?'Use lesson screen · E':'';
    next.hidden=switchLesson.hidden=!active;alt.hidden=!active||active.lessonIndex!==0||active.page!==currentLesson(active).length-1;
    if(active){next.textContent=alt.hidden?(active.lessonIndex>0&&active.page===currentLesson(active).length-2?'Finish lesson':'Next step · 1'):active.answers[0];alt.textContent=active.answers[1]}
  }
  switchLesson.onclick=()=>{if(active){active.lessonIndex=(active.lessonIndex+1)%active.track.length;active.page=0;active.feedback='';paint(active);update()}};
  primary.onclick=()=>choice?.();next.onclick=()=>active&&choose(active,0);alt.onclick=()=>active&&choose(active,1);
  window.addEventListener('keydown',e=>{
    if(e.repeat)return;
    if(e.code==='Digit1'&&active)choose(active,0);
    if(e.code==='Digit2'&&active&&!alt.hidden)choose(active,1);
    if(e.code==='KeyE'&&choice){e.preventDefault();choice()}
    if(e.code==='Space'&&seat){e.preventDefault();stand()}
  });
  return {update,screens,advance:choose,change(s){s.lessonIndex=(s.lessonIndex+1)%s.track.length;s.page=0;s.feedback='';paint(s);update()},get seated(){return !!seat}};
}
