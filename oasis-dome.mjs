import * as T from './assets/engine/three.mjs';
import {plantBeds} from './botany.mjs?v=botany43';
const world=document.querySelector('#world'),status=document.querySelector('#status');
const TAU=Math.PI*2,keys=new Set(),observer={x:3.6,z:29,yaw:.14,pitch:.16};
let drag=null, sound=null;
const pavilion=[],gardens=[],bollards=[];
for(let i=0;i<8;i++){
  const a=i*TAU/8,b=a+Math.PI/8;
  pavilion.push([23*Math.cos(a),-23*Math.sin(a)]);
  gardens.push([14.4*Math.cos(b),-14.4*Math.sin(b)]);
}
for(let i=0;i<28;i++){const a=(i+.5)*TAU/28;bollards.push([8.1*Math.cos(a),-8.1*Math.sin(a)])}
function accessible(x,z){
  const r=Math.hypot(x,z);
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
  const group=new T.Group();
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
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.06,680);
  const [model,sky]=await Promise.all([readRotunda(),new T.TextureLoader().loadAsync('assets/celestial-panorama.webp')]);
  sky.colorSpace=T.SRGBColorSpace;sky.mapping=T.EquirectangularReflectionMapping;
  scene.background=sky;scene.backgroundIntensity=.81;scene.environment=sky;scene.environmentIntensity=.43;
  scene.add(model);
  scene.add(new T.HemisphereLight(0xe0f3ff,0xb4a189,1.25));
  const sun=new T.DirectionalLight(0xffebc9,2.72);sun.position.set(-24,52,-28);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-46,right:46,top:46,bottom:-46,near:.5,far:135});sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00025;sun.shadow.normalBias=.035;scene.add(sun,sun.target);
  const plantList=[];
  for(const [x,z] of [[0,0],...gardens]){
    for(let j=0;j<30;j++){
      const a=2.39996*j,r=(x===0?2.02:2.22)*Math.sqrt((j+.35)/30);
      plantList.push({species:j%5===0?'Bromeliad':j%3===0?'Bird of paradise':'Sword fern',x:x+r*Math.cos(a),z:z+r*Math.sin(a),y:x===0?1.12:.65,size:.56+(j%7)*.105,angle:a});
    }
  }
  const plants=await plantBeds(scene,plantList);plants(0,0);
  renderer.shadowMap.needsUpdate=true;
  function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}
  window.addEventListener('resize',resize);resize();
  let last=0,t0=0,frames=0;
  function update(t){
    const dt=Math.min((t-last)*.001,.08);last=t;
    const turn=Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight'));
    observer.yaw+=turn*dt*1.48;
    const forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
    const side=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
    const step=dt*(keys.has('ShiftLeft')||keys.has('ShiftRight')?5.5:2.8)/Math.max(1,Math.hypot(forward,side));
    const c=Math.cos(observer.yaw),s=Math.sin(observer.yaw);
    move((side*c-forward*s)*step,(-forward*c-side*s)*step);
    camera.position.set(observer.x,1.68,observer.z);camera.rotation.set(observer.pitch,observer.yaw,0,'YXZ');
    if(sound)sound.water.gain.value=.12+.31*Math.max(0,1-(Math.hypot(observer.x,observer.z)-6)/14);
    renderer.render(scene,camera);frames++;
    if(!t0)t0=t;
    if(t-t0>1600){document.querySelector('#measure').textContent=Math.round(1000*frames/(t-t0))+' FPS';frames=0;t0=t}
    requestAnimationFrame(update);
  }
  status.hidden=true;requestAnimationFrame(update);
}
open().catch(e=>{console.error(e);status.textContent='The rotunda could not start. Reload this page with WebGL enabled.'});
