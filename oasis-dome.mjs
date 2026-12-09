import {domeCrew} from './dome-crew.mjs';
import {addTheatre,theatreClear,theatreGround} from './dome-theatre.mjs';
import {installDisplayControls} from './dome-displays.mjs';
import {cutPassage} from './passage-cut.mjs';
import {stationSky} from './station-sky.mjs';
import {installActivities,fixturesClear} from './dome-activities.mjs?v=48';
import * as T from './assets/engine/three.mjs';
import {plantBeds} from './botany.mjs?v=rotunda46';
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
for(let i=0;i<28;i++){const a=(i+.5)*TAU/28;bollards.push([8.1*Math.cos(a),-8.1*Math.sin(a)])}
// A split-level arrival gallery descends on a broad staircase between the pavilions.
const arrivalAngle=Math.PI/8,ax=Math.sin(arrivalAngle),az=Math.cos(arrivalAngle);
function landing(x,z){
  if(z>35.5)return theatreGround(x,z);
  const along=x*ax+z*az,across=x*az-z*ax;
  if(Math.abs(across)>2.18||along<17||along>33.8)return 0;
  return Math.min(5.4,.15*(1+Math.floor((along-17)/.36)));
}
function arrivalGallery(){
  const group=new T.Group();group.rotation.y=arrivalAngle;
  const ceramic=new T.MeshStandardMaterial({color:0xbfc8c8,roughness:.47,metalness:.14});
  const bronze=new T.MeshStandardMaterial({color:0x8e7862,metalness:.7,roughness:.4});
  const luminous=new T.MeshBasicMaterial({color:0xffdea0});
  function slab(width,height,length,x,y,z,material,tilt=0){
    const m=new T.Mesh(new T.BoxGeometry(width,height,length),material);
    m.position.set(x,y,z);m.rotation.x=tilt;m.castShadow=true;m.receiveShadow=true;group.add(m);
  }
  const steps=new T.InstancedMesh(new T.BoxGeometry(4.36,1,.36),ceramic,36);
  const posts=new T.InstancedMesh(new T.CylinderGeometry(.035,.045,.98,10),bronze,28),o=new T.Object3D();
  for(let i=0;i<36;i++){
    const h=.15*(i+1);o.position.set(0,h/2,17+(i+.5)*.36);o.scale.set(1,h,1);o.updateMatrix();steps.setMatrixAt(i,o.matrix);
  }
  steps.receiveShadow=steps.castShadow=true;group.add(steps);
  slab(4.36,5.4,3.84,0,2.7,31.88,ceramic);
  let k=0;o.scale.set(1,1,1);
  for(const side of [-1,1]){
    for(let i=0;i<14;i++){
      const z=17.12+i*1.22;
      const h=z<29.96?.15*(1+Math.floor((z-17)/.36)):5.4;
      o.position.set(side*2.13,h+.49,z);o.updateMatrix();posts.setMatrixAt(k++,o.matrix);
    }
    const slope=-Math.atan2(5.4,12.96),len=Math.hypot(5.4,12.96);
    slab(.1,.08,len,side*2.13,3.75,23.48,bronze,slope);
    slab(.025,.022,len,side*2.06,3.72,23.48,luminous,slope);
    slab(.1,.08,3.84,side*2.13,6.43,31.88,bronze);
  }
  group.add(posts);return group;
}
function accessible(x,z){
  const r=Math.hypot(x,z);
  if(Math.abs(landing(x,z)-landing(observer.x,observer.z))>.24)return false;
  if(!fixturesClear(x,z))return false;
  const theatre=theatreClear(x,z);if(theatre!==null)return theatre;
  if(r>33.65||r<6.99)return false;
  if(pavilion.some(([a,b])=>Math.hypot(x-a,z-b)<3.84))return false;
  if(gardens.some(([a,b])=>Math.hypot(x-a,z-b)<2.80))return false;
  return !bollards.some(([a,b])=>Math.hypot(x-a,z-b)<.41);
}
function move(dx,dz){
  const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.10));
  for(let i=0;i<count;i++){
    if(accessible(observer.x+dx/count,observer.z))observer.x+=dx/count;
    if(accessible(observer.x,observer.z+dz/count))observer.z+=dz/count;
  }
}
function look(dx,dy){
  observer.yaw-=dx*.003;observer.pitch=Math.max(-1.25,Math.min(1.4,observer.pitch-dy*.003));
}
world.onpointerdown=e=>{world.focus();drag=[e.clientX,e.clientY];world.setPointerCapture(e.pointerId)};
world.onpointermove=e=>{if(drag){look(e.clientX-drag[0],e.clientY-drag[1]);drag=[e.clientX,e.clientY]}};
world.onlostpointercapture=()=>drag=null;
const supported=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowRight','ArrowLeft','ShiftLeft','ShiftRight'];
window.addEventListener('keydown',e=>{if(supported.includes(e.code)){e.preventDefault();keys.add(e.code)}});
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
  for(const [key,file] of Object.entries({stone:'ivory-marble.webp',metal:'satin-panel.webp',bark:'maple-bark.webp'})){
    const map=loader.load('assets/'+file);map.wrapS=map.wrapT=T.RepeatWrapping;
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;finishes[key]=map;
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
    if(!name.startsWith('Leaf ')&&!['Ironbark','Overhead glass','Planting earth'].includes(name)&&!name.startsWith('Limestone'))cutPassage(g,T);
    const glass=name==='Overhead glass',glow=name.endsWith(' light');
    const base=new T.Color(...p.baseColorFactor.slice(0,3));
    const mat=new T.MeshStandardMaterial({color:base,roughness:p.roughnessFactor,metalness:p.metallicFactor,side:T.DoubleSide,
      transparent:glass,opacity:glass?.105:1,depthWrite:!glass,emissive:glow?base:0,emissiveIntensity:glow?1.25:0});
    const finish=name.startsWith('Limestone')?'stone':name==='Ironbark'?'bark':['Brushed titanium','Recessed basalt'].includes(name)?'metal':null;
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
  const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
  const idealRatio=()=>Math.min(devicePixelRatio,1.35,Math.sqrt(1550000/(innerWidth*innerHeight)));
  renderer.setPixelRatio(idealRatio());renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
  renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;
  world.append(renderer.domElement);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(71,1,.06,680);
  const [model,sky]=await Promise.all([readRotunda(),new T.TextureLoader().loadAsync('assets/celestial-panorama.webp')]);
  sky.colorSpace=T.SRGBColorSpace;sky.mapping=T.EquirectangularReflectionMapping;
  scene.background=sky;scene.backgroundIntensity=.81;scene.environment=sky;scene.environmentIntensity=.43;
  scene.add(model,arrivalGallery());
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
  const drawCrew=domeCrew(scene,observer,activities,landing);
  const projectControls=installDisplayControls(T,scene,camera,activities,theatreScreen);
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
  function update(t){
    const dt=Math.min((t-last)*.001,.08);last=t;
    const turn=Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight'));
    observer.yaw+=turn*dt*1.48;
    const forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
    const side=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
    const step=dt*(keys.has('ShiftLeft')||keys.has('ShiftRight')?5.5:2.8)/Math.max(1,Math.hypot(forward,side));
    const c=Math.cos(observer.yaw),s=Math.sin(observer.yaw);
    if(!activities.seated)move((side*c-forward*s)*step,(-forward*c-side*s)*step);
    activities.update();
    camera.position.set(observer.x,(activities.theatreSeat?1.21:activities.seated?1.16:1.68)+landing(observer.x,observer.z),observer.z);camera.rotation.set(observer.pitch,observer.yaw,0,'YXZ');
    plants(observer.x,observer.z);
    drawCrew(t);projectControls();starfield.position.copy(camera.position);renderer.render(scene,camera);frames++;
    if(!t0){t0=t;frames=0}
    if(t-t0>2000&&frames>=4){
      const fps=1000*frames/(t-t0);
      document.querySelector('#measure').textContent=Math.round(fps)+' FPS';
      const floor=Math.min(.8,Math.sqrt(430000/(innerWidth*innerHeight)));
      if(fps<25&&ratio>floor){ratio=Math.max(floor,ratio*.83);renderer.setPixelRatio(ratio)}
      else if(fps>48&&ratio<idealRatio()){ratio=Math.min(idealRatio(),ratio*1.04);renderer.setPixelRatio(ratio)}
      frames=0;t0=t;
    }
    requestAnimationFrame(update);
  }
  status.hidden=true;requestAnimationFrame(update);
}
open().catch(e=>{console.error(e);status.textContent='The rotunda could not start. Reload this page with WebGL enabled.'});
