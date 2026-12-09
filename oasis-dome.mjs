import * as T from './assets/engine/three.mjs';
import {plantBeds} from './botany.mjs?v=rotunda46';
const world=document.querySelector('#world'),status=document.querySelector('#status');
const TAU=Math.PI*2,keys=new Set(),observer={x:12.15,z:29.33,yaw:.39,pitch:.23};
let drag=null, sound=null;
const pavilion=[],gardens=[],bollards=[];
for(let i=0;i<8;i++){
  const a=i*TAU/8,b=a+Math.PI/8;
  pavilion.push([23*Math.cos(a),-23*Math.sin(a)]);
  gardens.push([14.4*Math.cos(b),-14.4*Math.sin(b)]);
}
for(let i=0;i<28;i++){const a=(i+.5)*TAU/28;bollards.push([8.1*Math.cos(a),-8.1*Math.sin(a)])}
// A split-level arrival gallery descends on a broad staircase between the pavilions.
const arrivalAngle=Math.PI/8,ax=Math.sin(arrivalAngle),az=Math.cos(arrivalAngle);
function landing(x,z){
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
  if(r>33.65||r<6.99)return false;
  if(pavilion.some(([a,b])=>Math.hypot(x-a,z-b)<3.84))return false;
  if(gardens.some(([a,b])=>Math.hypot(x-a,z-b)<2.80))return false;
  return !bollards.some(([a,b])=>Math.hypot(x-a,z-b)<.41);
}
function move(dx,dz){
  if(accessible(observer.x+dx,observer.z))observer.x+=dx;
  if(accessible(observer.x,observer.z+dz))observer.z+=dz;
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
  const response=await fetch('assets/interior/oasis-rotunda.glb.gz');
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
    const glass=name==='Overhead glass',glow=name.endsWith(' light');
    const base=new T.Color(...p.baseColorFactor.slice(0,3));
    const mat=new T.MeshStandardMaterial({color:base,roughness:p.roughnessFactor,metalness:p.metallicFactor,side:T.DoubleSide,
      transparent:glass,opacity:glass?.105:1,depthWrite:!glass,emissive:glow?base:0,emissiveIntensity:glow?1.25:0});
    const finish=name.startsWith('Limestone')?'stone':name==='Ironbark'?'bark':['Brushed titanium','Recessed basalt'].includes(name)?'metal':null;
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
    const mesh=new T.Mesh(g,mat);mesh.castShadow=!glass&&!glow;mesh.receiveShadow=!glass&&!glow;
    group.add(mesh);
  }
  return group;
}
function stationSound(){
  const ctx=new AudioContext(),bus=ctx.createGain();bus.gain.value=.27;bus.connect(ctx.destination);
  const noise=ctx.createBuffer(1,ctx.sampleRate*6,ctx.sampleRate),samples=noise.getChannelData(0);
  let prev=0;for(let i=0;i<samples.length;i++){prev=(prev+(Math.random()*2-1)*.028)/1.025;samples[i]=prev*3.6}
  function air(hz,gain){
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),mix=ctx.createGain();
    src.buffer=noise;src.loop=true;filter.type='lowpass';filter.frequency.value=hz;mix.gain.value=gain;
    src.connect(filter).connect(mix).connect(bus);src.start();return mix;
  }
  air(270,.53);const water=air(2600,.12);
  for(const [f,g] of [[48,.063],[72.1,.021],[121.2,.008],[181.7,.007]]){
    const osc=ctx.createOscillator(),amp=ctx.createGain(),lfo=ctx.createOscillator(),depth=ctx.createGain();
    osc.frequency.value=f;amp.gain.value=g;lfo.frequency.value=.019+f*.0001;depth.gain.value=g*.35;
    lfo.connect(depth).connect(amp.gain);osc.connect(amp).connect(bus);osc.start();lfo.start();
  }
  return {ctx,water};
}
const audioButton=document.querySelector('#audio');
audioButton.onclick=async()=>{
  if(!sound)sound=stationSound();
  const on=audioButton.getAttribute('aria-pressed')!=='true';
  if(on)await sound.ctx.resume();else await sound.ctx.suspend();
  audioButton.setAttribute('aria-pressed',String(on));audioButton.textContent='Station sound · '+(on?'on':'off');
};
async function open(){
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
  renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;
  world.append(renderer.domElement);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(71,1,.06,680);
  const [model,sky]=await Promise.all([readRotunda(),new T.TextureLoader().loadAsync('assets/celestial-panorama.webp')]);
  sky.colorSpace=T.SRGBColorSpace;sky.mapping=T.EquirectangularReflectionMapping;
  scene.background=sky;scene.backgroundIntensity=.81;scene.environment=sky;scene.environmentIntensity=.43;
  scene.add(model,arrivalGallery());
  scene.add(new T.HemisphereLight(0xe0f3ff,0xb4a189,1.25));
  const sun=new T.DirectionalLight(0xffebc9,2.72);sun.position.set(-24,52,-28);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-46,right:46,top:46,bottom:-46,near:.5,far:135});sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00025;sun.shadow.normalBias=.035;scene.add(sun,sun.target);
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
    move((side*c-forward*s)*step,(-forward*c-side*s)*step);
    camera.position.set(observer.x,1.68+landing(observer.x,observer.z),observer.z);camera.rotation.set(observer.pitch,observer.yaw,0,'YXZ');
    if(sound)sound.water.gain.value=.12+.31*Math.max(0,1-(Math.hypot(observer.x,observer.z)-6)/14);
    plants(observer.x,observer.z);
    renderer.render(scene,camera);frames++;
    if(!t0)t0=t;
    if(t-t0>2000&&frames>=4){
      const fps=1000*frames/(t-t0);
      document.querySelector('#measure').textContent=Math.round(fps)+' FPS';
      if(fps<22&&ratio>.72){ratio=Math.max(.72,ratio-.12);renderer.setPixelRatio(ratio)}
      frames=0;t0=t;
    }
    requestAnimationFrame(update);
  }
  status.hidden=true;requestAnimationFrame(update);
}
open().catch(e=>{console.error(e);status.textContent='The rotunda could not start. Reload this page with WebGL enabled.'});
