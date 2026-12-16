import {domeCrew} from './dome-crew.mjs';
import {addTheatre,theatreClear,theatreGround} from './dome-theatre.mjs';
import {addAcademy,academyClear} from './academy-deck.mjs';
import {addDomeLevels,domeStep} from './dome-levels.mjs';
import {installDisplayControls,academyDisplays} from './dome-displays.mjs';
import {cutPassage} from './passage-cut.mjs';
import {stationSky} from './station-sky.mjs';
import {installActivities,fixturesClear} from './dome-activities.mjs?v=48';
import * as T from './assets/engine/three.mjs';
import {plantBeds} from './oasis-botany.mjs?v=rotunda46';
const world=document.querySelector('#world'),status=document.querySelector('#status');
const TAU=Math.PI*2,keys=new Set(),observer={x:0,z:9.55,yaw:Math.PI,pitch:.055};
if(location.hash==='#from-theatre')Object.assign(observer,{x:0,z:17.4,yaw:0,pitch:0});
if(location.hash==='#from-academy')Object.assign(observer,{x:-14.1,z:0,yaw:-Math.PI/2,pitch:0});
const guest=location.hash.match(/^#screening\/([a-f0-9]{32})$/);
if(guest){window.theatreInvite=guest[1];Object.assign(observer,{x:-1.6,z:12.3,yaw:Math.PI-.28,pitch:-.1})}
let drag=null;
const pavilion=[],gardens=[],bollards=[];
for(let i=0;i<8;i++){
  const a=i*TAU/8,b=a+Math.PI/8;
  pavilion.push([23*Math.cos(a),-23*Math.sin(a)]);
  if(i!==6)gardens.push([14.4*Math.cos(b),-14.4*Math.sin(b)]);
}
const clearedPosts=[];
for(let i=0;i<28;i++){const a=(i+.5)*TAU/28;const x=8.1*Math.cos(a),z=-8.1*Math.sin(a);
  const gateway=z>0&&(Math.abs(x)<2||Math.abs(x*Math.cos(Math.PI/8)-z*Math.sin(Math.PI/8))<1.6)||x<0&&Math.abs(z)<2;
  (gateway?clearedPosts:bollards).push([x,z])}
let crewClear=()=>true;
observer.footY=0;
function landing(x,z){return z>35.5?theatreGround(x,z):0}
function stepTo(x,z){
  const level=Math.hypot(x,z)<35.6?domeStep(x,z,observer.footY):null;
  const height=level?level.height:landing(x,z);
  if((level&&!level.clear)||Math.abs(height-observer.footY)>.24||!crewClear(x,z,height))return;
  if(!level){
    if(!fixturesClear(x,z))return;
    if(!academyClear(x,z)){
      const atDoor=(x>=-16.4&&x<=-16&&Math.abs(z)<1.7)||(x>=15&&x<=15.23&&Math.abs(z-57.8)<1.28);
      if(!atDoor&&academyClear(observer.x,observer.z))return;
      if(x<=-16.3&&Math.abs(z)<2.65||x>15.15&&z>55)return;
      const theatre=theatreClear(x,z);
      if(theatre===false)return;
      if(theatre===null){
        const r=Math.hypot(x,z);
        if(r>33.65||r<6.99||pavilion.some(([a,b])=>Math.hypot(x-a,z-b)<3.84)||
          gardens.some(([a,b])=>Math.hypot(x-a,z-b)<2.8)||bollards.some(([a,b])=>Math.hypot(x-a,z-b)<.41))return;
      }
    }
  }
  observer.x=x;observer.z=z;observer.footY=height;
}
function move(dx,dz){
  const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.10));
  for(let i=0;i<count;i++){
    stepTo(observer.x+dx/count,observer.z);
    stepTo(observer.x,observer.z+dz/count);
  }
}
function look(dx,dy){
  observer.yaw-=dx*.003;observer.pitch=Math.max(-1.25,Math.min(1.4,observer.pitch-dy*.003));
}
world.onpointerdown=e=>{world.focus();drag=[e.clientX,e.clientY];world.setPointerCapture(e.pointerId)};
world.onpointermove=e=>{if(drag){look(e.clientX-drag[0],e.clientY-drag[1]);drag=[e.clientX,e.clientY]}};
world.onlostpointercapture=()=>drag=null;
const supported=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowRight','ArrowLeft','ShiftLeft','ShiftRight'];
window.addEventListener('keydown',e=>{if(!e.composedPath().some(el=>el.matches?.('input,textarea,select,[contenteditable=true]'))&&supported.includes(e.code)){e.preventDefault();keys.add(e.code)}});
window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>keys.clear());
for(const b of document.querySelectorAll('[data-key]')){
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)};
  b.onlostpointercapture=()=>keys.delete(b.dataset.key);
}
async function readRotunda(){
  const response=await fetch('assets/interior/oasis-rotunda.glb.gz?v=47');
  if(!response.ok)throw Error('Rotunda model unavailable');
  const packed=await response.arrayBuffer();
  const bytes=new Uint8Array(packed)[0]===31?await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():packed;
  const header=new DataView(bytes),length=header.getUint32(12,true),start=28+length;
  const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,length)));
  const group=new T.Group(),loader=new T.TextureLoader();
  const finishes={};
  for(const [key,file] of Object.entries({stone:'ivory-marble.webp',metal:'bulkhead-2k.webp',bark:'maple-bark.webp'})){
    const map=loader.load('assets/'+file);map.wrapS=map.wrapT=T.RepeatWrapping;
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;finishes[key]=map;
  }
  function attr(index){
    const a=doc.accessors[index],v=doc.bufferViews[a.bufferView],n=a.type==='VEC3'?3:1;
    const Type={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
    const array=new Type(bytes,start+(v.byteOffset||0)+(a.byteOffset||0),n*a.count);
    return n===1?Array.from(array):new T.Float32BufferAttribute(array,n);
  }
  for(const prim of doc.meshes[0].primitives){
    const g=new T.BufferGeometry(),desc=doc.materials[prim.material],p=desc.pbrMetallicRoughness,name=desc.name;
    g.setAttribute('position',attr(prim.attributes.POSITION));g.setAttribute('normal',attr(prim.attributes.NORMAL));g.setIndex(attr(prim.indices));
    if(['Brushed titanium','Inlaid graphite'].includes(name)||name.endsWith(' light')){
      const vertices=g.attributes.position,indices=g.index.array,kept=[];
      for(let i=0;i<indices.length;i+=3){
        const id=indices[i],x=vertices.getX(id),z=vertices.getZ(id),y=vertices.getY(id);
        if(y>=0&&y<.76&&x*x+z*z>60&&x*x+z*z<71&&clearedPosts.some(([a,b])=>Math.abs(x-a)<.25&&Math.abs(z-b)<.25))continue;
        kept.push(id,indices[i+1],indices[i+2]);
      }
      g.setIndex(kept);
    }
    if(!name.startsWith('Leaf ')&&!['Ironbark','Overhead glass','Planting earth'].includes(name)){
      cutPassage(g,T);
      g.computeBoundingBox();
      if(g.boundingBox.min.x < -17 && g.boundingBox.max.z > -2.12 && g.boundingBox.min.z < 2.12){
        g.rotateY(Math.PI/2);cutPassage(g,T);g.rotateY(-Math.PI/2);
      }
    }
    const glass=name==='Overhead glass',glow=name.endsWith(' light');
    const base=new T.Color(...p.baseColorFactor.slice(0,3));
    const mat=new T.MeshStandardMaterial({color:base,roughness:p.roughnessFactor,metalness:p.metallicFactor,side:T.DoubleSide,
      transparent:glass,opacity:glass?.105:1,depthWrite:!glass,emissive:glow?base:0,emissiveIntensity:glow?1.25:0});
    const finish=name.startsWith('Limestone')?'stone':name==='Ironbark'?'bark':['Brushed titanium','Recessed basalt','Inner cabin lining'].includes(name)?'metal':null;
    mat.forceSinglePass=glass;
    if(finish){
      const pos=g.attributes.position,norm=g.attributes.normal,uv=new Float32Array(pos.count*2);
      const scale=finish==='bark'?1.3:finish==='stone'?5:3;
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
        if(Math.abs(norm.getY(i))>.65){uv[i*2]=x/scale;uv[i*2+1]=z/scale}
        else{uv[i*2]=(Math.abs(norm.getX(i))>.7?z:x)/scale;uv[i*2+1]=y/scale}
      }
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));mat.map=finishes[finish];
    }
    if(name==='Pavilion laminated glass'){
      mat.metalness=.58;mat.roughness=.19;mat.envMapIntensity=1.45;
    }
    const mesh=new T.Mesh(g,mat);mesh.castShadow=!glass&&!glow;mesh.receiveShadow=!glass&&!glow;
    group.add(mesh);
  }
  return group;
}
const music=new Audio('assets/oasis-orbit.ogg');
music.loop=true;music.preload='none';music.volume=.32;
const audioButton=document.querySelector('#audio');
function musicLabel(){audioButton.setAttribute('aria-pressed',String(!music.paused));audioButton.textContent=music.paused?'Play station music':'Mute station music'}
function saveMusic(value){try{localStorage.setItem('deck-score',value)}catch{}}
audioButton.onclick=async()=>{
  if(music.paused){try{await music.play();saveMusic('on')}catch{}}
  else{music.pause();saveMusic('off')}
  musicLabel();
};
music.onplay=music.onpause=musicLabel;
function enterWithMusic(e){
  if(e.target===audioButton||e.type==='keydown'&&!supported.includes(e.code))return;
  window.removeEventListener('pointerdown',enterWithMusic);window.removeEventListener('keydown',enterWithMusic);
  try{if(localStorage.getItem('deck-score')!=='off')music.play().catch(()=>{})}catch{}
}
window.addEventListener('pointerdown',enterWithMusic);window.addEventListener('keydown',enterWithMusic);
async function open(){
  let renderer, reduced=false;
  for(const antialias of [true,false]){
    const canvas=document.createElement('canvas');
    try{
      const context=canvas.getContext('webgl2',{antialias,powerPreference:'default'});
      if(!context || context.isContextLost())continue;
      renderer=new T.WebGLRenderer({canvas,context,antialias});
      reduced=!antialias;
      break;
    }catch(error){console.warn('Rotunda renderer setup failed',error)}
  }
  if(!renderer)throw Error('WebGL 2 unavailable. Try another browser or enter the concourse.');
  const idealRatio=()=>Math.min(devicePixelRatio,reduced?1:2,Math.sqrt((reduced?1550000:3200000)/Math.max(1,innerWidth*innerHeight)));
  renderer.setPixelRatio(idealRatio());renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
  renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;
  world.append(renderer.domElement);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(71,1,.06,680);
  const [model,sky]=await Promise.all([readRotunda(),new T.TextureLoader().loadAsync('assets/celestial-panorama.webp')]);
  sky.colorSpace=T.SRGBColorSpace;sky.mapping=T.EquirectangularReflectionMapping;
  scene.background=sky;scene.backgroundIntensity=.81;scene.environment=sky;scene.environmentIntensity=.43;
  scene.add(model);addDomeLevels(scene);
  const classrooms=addAcademy(scene,renderer);
  const starfield=stationSky(scene,650);
  // Broad contact shadows provide diffuse occlusion under the galleries, in addition
  // to the directional shadows from the sun and the dome struts.
  const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;
  const ctx=shadowCanvas.getContext('2d'),fade=ctx.createRadialGradient(64,64,4,64,64,63);
  fade.addColorStop(0,'rgba(23,35,41,.47)');fade.addColorStop(.62,'rgba(23,35,41,.29)');fade.addColorStop(1,'rgba(23,35,41,0)');
  ctx.fillStyle=fade;ctx.fillRect(0,0,128,128);
  const shadowMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false});
  const patches=[...pavilion.map(([x,z])=>[x,z,14.1]),...gardens.map(([x,z])=>[x,z,6.7]),[0,0,12.7]];
  const contacts=new T.InstancedMesh(new T.PlaneGeometry(1,1),shadowMat,patches.length),placement=new T.Object3D();
  patches.forEach(([x,z,w],i)=>{placement.position.set(x,.017,z);placement.rotation.x=-Math.PI/2;placement.scale.set(w,w,1);placement.updateMatrix();contacts.setMatrixAt(i,placement.matrix)});
  scene.add(contacts);
  const theatreScreen=addTheatre(scene);
  const activities=installActivities(scene,observer,keys);
  const drawCrew=domeCrew(scene,observer,activities,()=>activities.theatreSeat?landing(observer.x,observer.z):observer.footY);
  crewClear=drawCrew.clear;
  // installDisplayControls creates .display-camera; academy panels need it first.
  const projectControls=installDisplayControls(T,scene,camera,activities,theatreScreen);
  const projectAcademy=academyDisplays(T,camera,classrooms);
  scene.add(new T.HemisphereLight(0xe0f3ff,0xb4a189,1.25));
  const sun=new T.DirectionalLight(0xffebc9,2.72);sun.position.set(-21,47,16);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-46,right:46,top:46,bottom:-46,near:.5,far:135});sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.radius=2.4;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00025;sun.shadow.normalBias=.035;scene.add(sun,sun.target);
  const plantList=[];
  for(const [x,z] of [[0,0],...gardens]){
    for(let j=0;j<22;j++){
      const a=2.39996*j,r=(x===0?2.02:2.22)*Math.sqrt((j+.35)/22);
      plantList.push({species:j%5===0?'Bromeliad':j%3===0?'Bird of paradise':'Sword fern',x:x+r*Math.cos(a),z:z+r*Math.sin(a),y:x===0?1.12:.65,size:.56+(j%7)*.105,angle:a});
    }
  }
  const plants=await plantBeds(scene,plantList,.01);plants(observer.x,observer.z);
  renderer.shadowMap.needsUpdate=true;
  function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}
  window.addEventListener('resize',resize);resize();
  let last=0,t0=0,frames=0,ratio=renderer.getPixelRatio();
  let lost=false;
  renderer.domElement.addEventListener('webglcontextlost',event=>{
    event.preventDefault();lost=true;keys.clear();
    status.hidden=false;status.textContent='Graphics interrupted. Waiting for recovery…';
  });
  renderer.domElement.addEventListener('webglcontextrestored',()=>{
    if(!lost)return;
    lost=false;last=0;renderer.shadowMap.needsUpdate=true;
    resize();requestAnimationFrame(update);
  });
  function update(t){
    if(lost)return;
    const dt=Math.min((t-last)*.001,.08);last=t;
    const turn=Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight'));
    observer.yaw+=turn*dt*1.48;
    const forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
    const side=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
    const step=dt*(keys.has('ShiftLeft')||keys.has('ShiftRight')?5.5:2.8)/Math.max(1,Math.hypot(forward,side));
    const c=Math.cos(observer.yaw),s=Math.sin(observer.yaw);
    if(!activities.seated)move((side*c-forward*s)*step,(-forward*c-side*s)*step);
    activities.update();
    camera.position.set(observer.x,(activities.theatreSeat?1.21:activities.seated?1.16:1.68)+(activities.theatreSeat?landing(observer.x,observer.z):observer.footY),observer.z);camera.rotation.set(observer.pitch,observer.yaw,0,'YXZ');
    plants(observer.x,observer.z);
    drawCrew(t);projectControls();projectAcademy();starfield.position.copy(camera.position);renderer.render(scene,camera);if(lost)return;status.hidden=true;frames++;
    if(!t0){t0=t;frames=0}
    if(t-t0>2000&&frames>=4){
      const fps=1000*frames/(t-t0);
      document.querySelector('#measure').textContent=Math.round(fps)+' FPS';
      const floor=Math.min(idealRatio(),1);
      if(fps<25&&ratio>floor){ratio=Math.max(floor,ratio*.83);renderer.setPixelRatio(ratio)}
      else if(fps>48&&ratio<idealRatio()){ratio=Math.min(idealRatio(),ratio*1.04);renderer.setPixelRatio(ratio)}
      frames=0;t0=t;
    }
    requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}
open().catch(e=>{console.error(e);status.hidden=false;status.textContent='The rotunda could not start: '+(e?.message||String(e));});
