import * as T from './assets/engine/three.mjs';
export function domeCrew(scene,observer,activities,ground){
 const endpoint='https://expanse-flight-deck-crew.markdavidwray1972.chatgpt.site/presence';
 const token=crypto.randomUUID(),peers=new Map(),skins=new Map();
 let active=true,timer=0,lastRender=0,lastX=observer.x,lastZ=observer.z;
 function remove(id,a){scene.remove(a.mesh);a.mesh?.geometry.dispose();peers.delete(id)}
 async function sync(){
   if(!active)return;
   const moved=Math.hypot(observer.x-lastX,observer.z-lastZ)>.02;lastX=observer.x;lastZ=observer.z;
   try{
     const response=await fetch(endpoint,{method:'POST',credentials:'omit',body:JSON.stringify({token,deck:'oasis',group:window.screeningGroup||'',x:observer.x*100,z:observer.z*100,yaw:-observer.yaw,height:ground(observer.x,observer.z)*100,state:activities.seated?'seated':moved?'walking':'standing',seat:activities.theatreSeat?'t'+Math.round(observer.x*100)+'z'+Math.round(observer.z*100):''})});
     if(!response.ok)throw Error();const {crew}=await response.json(),seen=new Set();
     for(const p of crew){if(![p.x,p.z,p.yaw].every(Number.isFinite))continue;seen.add(p.id);
       let a=peers.get(p.id);if(!a){a={p,x:p.x,z:p.z,updated:performance.now()};peers.set(p.id,a)}
       const t=performance.now();a.speed=Math.hypot(p.x-a.p.x,p.z-a.p.z)*1000/Math.max(200,t-a.updated);a.updated=t;a.fromX=a.x;a.fromZ=a.z;a.p=p;
     }
     for(const [id,a] of peers)if(!seen.has(id))remove(id,a);
   }catch{}finally{if(active)timer=setTimeout(sync,document.hidden?5000:peers.size?450:1400)}
 }
 sync();window.addEventListener('pagehide',()=>{active=false;clearTimeout(timer);navigator.sendBeacon(endpoint,JSON.stringify({token,leave:true}))});
 return now=>{if(now-lastRender<65)return;lastRender=now;
   for(const a of peers.values()){
     const p=a.p,t=Math.min(1,(now-a.updated)/450);a.x=a.fromX+(p.x-a.fromX)*t;a.z=a.fromZ+(p.z-a.fromZ)*t;
     const key=uniformFor(a);loadUniform(key);const data=uniformModels.get(key);if(!data)continue;
     if(!a.mesh){const geom=new T.BufferGeometry();geom.setIndex(new T.Uint16BufferAttribute(data.indices,1));geom.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(3*data.count),3));
       geom.setAttribute('uv',new T.Float32BufferAttribute(Float32Array.from(data.uv,(v,i)=>i%2?1-v/65535:v/65535),2));
       if(!skins.has(key)){const map=new T.CanvasTexture(data.canvas);map.colorSpace=T.SRGBColorSpace;skins.set(key,new T.MeshStandardMaterial({map,roughness:.8,alphaTest:.35}))}
       a.mesh=new T.Mesh(geom,skins.get(key));a.mesh.frustumCulled=false;scene.add(a.mesh);
     }
     a.cushion=p.state==='seated'?(p.seat?.startsWith('t')?56.7:51):0;
     const pose=animateOfficer(a,data,now),positions=a.mesh.geometry.attributes.position;
     for(let i=0;i<pose.length;i++)positions.array[i]=pose[i]*data.worldScale*.01;
     positions.needsUpdate=true;a.mesh.geometry.computeVertexNormals();a.mesh.position.set(a.x*.01,p.height*.01,a.z*.01);a.mesh.rotation.y=-p.yaw;
   }
 };
}
