import {plantBeds} from './botany.mjs?v=botany43';
import * as T from './assets/engine/three.mjs';

// Build each bay as a handful of instanced draws, including its frame, lights and planting.
export async function installHabitat(scene) {
  const box=new T.BoxGeometry(1,1,1), drum=new T.CylinderGeometry(.5,.5,1,28);
  const white=new T.MeshStandardMaterial({color:0xe0e6df,metalness:.35,roughness:.38});
  const steel=new T.MeshStandardMaterial({color:0x54646b,metalness:.67,roughness:.35});
  const soil=new T.MeshStandardMaterial({color:0x283d31,roughness:.96});
  const aqua=new T.MeshBasicMaterial({color:0xbdf9ff});
  const amber=new T.MeshBasicMaterial({color:0xffd59a});
  const blue=new T.MeshBasicMaterial({color:0x629dfc});
  const stage=new T.MeshStandardMaterial({color:0x263348,roughness:.85});
  const upholstery=new T.MeshStandardMaterial({color:0x967c65,roughness:.92});
  const glass=new T.MeshBasicMaterial({color:0xc2eef0,transparent:true,opacity:.10,depthWrite:false,side:T.DoubleSide});
  const plants=[];
  const obj=new T.Object3D(),up=new T.Vector3(0,1,0);
  let seed=12345;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  function bay(){
    const batches=new Map();
    function record(geo,mat,color){
      let store=batches.get(mat);
      if(!store)batches.set(mat,store=new Map());
      if(!store.has(geo))store.set(geo,[]);
      obj.updateMatrix();store.get(geo).push([obj.matrix.clone(),color]);
    }
    function place(geo,mat,x,y,z,w,h,d,turn=0,tilt=0,color,pitch=0){
      obj.position.set(x,y,z);obj.rotation.set(pitch,turn,tilt,'YXZ');obj.scale.set(w,h,d);record(geo,mat,color);
    }
    function beam(a,b,w,d,mat){
      const dir=new T.Vector3().subVectors(b,a);
      obj.position.copy(a).addScaledVector(dir,.5);obj.scale.set(w,dir.length(),d);
      obj.quaternion.setFromUnitVectors(up,dir.normalize());record(box,mat);
    }
    function fern(x,y,z,size){
      const choice=random(),species=choice<.34?'Sword fern':choice<.84?'Bird of paradise':'Bromeliad';
      plants.push({species,x,y,z,size,angle:random()*Math.PI*2});
    }
    function finish(){
      for(const [mat,groups] of batches)for(const [geo,items] of groups){
        const mesh=new T.InstancedMesh(geo,mat,items.length);
        items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);if(color!==undefined)mesh.setColorAt(i,new T.Color(color))});
        mesh.computeBoundingSphere();scene.add(mesh);
      }
    }
    return {place,beam,fern,finish};
  }
  function vault(width,z0,z1,spring,rise,count){
    const skin=[],n=16,p=(j,z)=>{const t=j*Math.PI/n;return new T.Vector3(Math.cos(t)*width,spring+Math.sin(t)*rise,z)};
    for(let i=0;i<count;i++){
      const {place,beam,fern,finish}=bay(),za=z0+(z1-z0)*i/count,zb=z0+(z1-z0)*(i+1)/count;
      for(let j=0;j<n;j++){
        const a=p(j,za),b=p(j+1,za),c=p(j,zb),d=p(j+1,zb);
        beam(a,b,36,60,white);
        if(j<3||j>12){
          const inner=p(j,za-31),innerEnd=p(j+1,za-31);
          inner.y-=11;innerEnd.y-=11;beam(inner,innerEnd,6,5,amber);
        }
        if(i===count-1)beam(c,d,21,37,white);
        beam(a,c,7,7,steel);
        if((i+j)%2)beam(a,d,5,5,white);else beam(b,c,5,5,white);
        for(const v of [a,b,c,b,d,c])skin.push(v.x,v.y,v.z);
      }
      for(const side of [-1,1]){
        const x=side*(width-70),z=(za+zb)/2,length=zb-za-18;
        // The planted galleries project over the doors, leaving the deck and windows below clear.
        place(box,white,x,spring-18,z,170,43,length);
        place(box,aqua,x-side*86,spring-16,z,3,6,length*.92);
        place(box,soil,x,spring+7,z,138,12,length*.97);
        for(let k=0;k<8;k++)fern(x+(random()-.5)*75,spring+11,za+(k+.5)*length/8,55+random()*58);
        beam(new T.Vector3(side*(width-10),325,za),new T.Vector3(side*(width-84),spring,za),38,39,white);
        beam(new T.Vector3(side*(width-32),350,za-21),new T.Vector3(side*(width-90),spring-17,za-21),5,5,amber);
      }
      finish();
    }
    // A glazed end wall closes the space between the lower bulkhead and crown.
    for(const z of [z0,z1]){
      const frame=bay();
      for(let j=0;j<n;j++){
        const a=p(j,z),b=p(j+1,z),c=a.clone(),d=b.clone();c.y=d.y=spring;
        for(const v of [a,b,c,b,d,c])skin.push(v.x,v.y,v.z);
        if(j%2===0&&a.y-spring>2)frame.beam(a,c,8,9,steel);
      }
      frame.place(box,white,0,spring,z,width*2,16,30);frame.finish();
    }
    const roof=new T.BufferGeometry();roof.setAttribute('position',new T.Float32BufferAttribute(skin,3));scene.add(new T.Mesh(roof,glass));
  }
  // Fit individual satin deck plates along the unobstructed centre aisle.
  const plate=document.createElement('canvas');plate.width=plate.height=768;
  const paint=plate.getContext('2d');
  const steelTone=paint.createLinearGradient(0,0,768,768);
  steelTone.addColorStop(0,'#d4d8d6');steelTone.addColorStop(.42,'#ecede6');steelTone.addColorStop(1,'#bfc8c8');
  paint.fillStyle=steelTone;paint.fillRect(0,0,768,768);
  for(let i=0;i<4500;i++){paint.fillStyle=random()>.5?'rgba(255,255,255,.09)':'rgba(47,61,69,.04)';paint.fillRect(random()*768,random()*768,3+random()*55,.7)}
  function seam(points){
    paint.beginPath();points.forEach(([x,y],i)=>i?paint.lineTo(x,y):paint.moveTo(x,y));
    paint.strokeStyle='#849399';paint.lineWidth=3;paint.stroke();
    paint.translate(0,2);paint.strokeStyle='#f4f4ed';paint.lineWidth=1;paint.stroke();paint.translate(0,-2);
  }
  seam([[0,2],[768,2]]);seam([[23,0],[23,340],[48,365],[48,768]]);
  seam([[745,0],[745,340],[720,365],[720,768]]);seam([[384,0],[384,768]]);
  for(const x of [36,731])for(const y of [36,370,732]){paint.fillStyle='#899798';paint.fillRect(x,y,3,11)}
  const panelMap=new T.CanvasTexture(plate);panelMap.colorSpace=T.SRGBColorSpace;panelMap.wrapT=T.RepeatWrapping;panelMap.repeat.set(1,12);
  const aisle=new T.Mesh(new T.PlaneGeometry(1300,7800),new T.MeshStandardMaterial({map:panelMap,roughness:.52,metalness:.16,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  aisle.rotation.x=-Math.PI/2;aisle.position.y=.6;scene.add(aisle);
  vault(1360,-3900,3900,500,570,10);
  vault(900,3900,5550,480,395,3);
  for(const side of [-1,1])for(const z of [-3150,-120,1390,3160]){
    const {place,fern,finish}=bay(),x=side*1090;
    const tableX=side*903;
    place(drum,steel,tableX,22,z,71,42,93);
    place(drum,white,tableX,46,z,109,9,142);
    place(drum,amber,tableX,51,z,17,3,17);
    finish();
  }
  for(const b of deckBeds){
    const {fern}=bay(),count=b.deck==='garden'?28:19;
    for(let i=0;i<count;i++){
      const a=i*2.39996,r=Math.sqrt((i+.3)/count);
      fern(b.x+(b.rx-44)*r*Math.cos(a),-4,b.z+(b.rz-45)*r*Math.sin(a),33+random()*45);
    }
  }
  // Diffuse contact shadows hold the seating and planting to the deck without a shadow-map pass.
  const stamp=document.createElement('canvas');stamp.width=stamp.height=96;
  const ctx=stamp.getContext('2d'),fade=ctx.createRadialGradient(48,48,3,48,48,47);
  fade.addColorStop(0,'rgba(26,31,37,.58)');fade.addColorStop(.48,'rgba(26,31,37,.33)');fade.addColorStop(1,'rgba(26,31,37,0)');
  ctx.fillStyle=fade;ctx.fillRect(0,0,96,96);
  const shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(stamp),transparent:true,depthWrite:false});
  const patches=[];
  for(const side of [-1,1]){
    for(const z of [-3150,-120,1390,3160]){
      patches.push([side*1080,z,520,820],[side*738,z,275,285],[side*805,z-205,182,172],[side*805,z+205,182,172]);
    }
    for(const z of [4440,4920])patches.push([side*370,z,185,325]);
    patches.push([1870,4730+side*292,330,190]);
  }
  const shadows=new T.InstancedMesh(new T.PlaneGeometry(1,1),shade,patches.length);
  patches.forEach(([x,z,w,d],i)=>{obj.position.set(x,1.9,z);obj.rotation.set(-Math.PI/2,0,0);obj.scale.set(w,d,1);obj.updateMatrix();shadows.setMatrixAt(i,obj.matrix)});
  scene.add(shadows);
  // The enclosed observation gallery grows straight out of the garden bulkhead.
  // Its curved roof shares the end frame with the panoramic outer window.
  {
    const frame=bay(),panels=[];
    const quad=(a,b,c,d)=>{for(const p of [a,b,c,b,d,c])panels.push(p.x,p.y,p.z)};
    const point=(x,t)=>new T.Vector3(x,404+142*Math.sin(t*Math.PI),4730-620+1240*t);
    for(const x of [900,1675,2450]){
      for(let k=0;k<12;k++){
        const a=point(x,k/12),b=point(x,(k+1)/12);
        frame.beam(a,b,15,21,white);
        if(x<2450)quad(a,b,point(x+775,k/12),point(x+775,(k+1)/12));
        if(x===2450){
          const bottomA=a.clone(),bottomB=b.clone();bottomA.y=bottomB.y=102;
          quad(a,b,bottomA,bottomB);
        }
      }
    }
    for(const sign of [-1,1]){
      const edge=4730+sign*620;
      quad(new T.Vector3(900,102,edge),new T.Vector3(2450,102,edge),new T.Vector3(900,404,edge),new T.Vector3(2450,404,edge));
      frame.place(box,white,1675,400,edge,1550,30,28);
      frame.place(box,amber,1675,388,edge-sign*16,1490,3,4);
      for(const x of [900,1675,2450])frame.place(box,white,x,250,edge,25,302,28);
    }
    for(const z of [4110,5350])frame.place(box,steel,1675,-49,z,1550,64,22);
    frame.place(box,white,2450,97,4730,32,25,1240);
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(panels,3));
    scene.add(new T.Mesh(geo,glass));frame.finish();
  }
  // Window lounge with upholstered banquettes, an illuminated sill and a low table.
  for(const side of [-1,1]){
    const {place,finish}=bay(),x=1870,z=4730+side*292;

    place(drum,steel,x,20,4730+side*74,88,39,73);
    place(drum,white,x,41,4730+side*74,124,8,96);finish();
  }
  // Warm curved writing ledges in the ship gallery sit directly in front of each row.
  const walnut=new T.MeshStandardMaterial({color:0x916849,metalness:.08,roughness:.50});
  const desk=bay();
  for(const row of [-185,105])for(const side of [-1,1]){
    const x=2430+row+74,z=2200+side*230;
    for(let j=-2;j<=2;j++){
      const t=j/2,lightX=x-12*t*t;
      desk.place(box,walnut,lightX,76,z+j*29,43,6,31,Math.atan(t*.35));
      desk.place(box,amber,lightX-21,74,z+j*29,2,2,29,Math.atan(t*.35));
    }
    for(const offset of [-43,43])desk.place(box,steel,x,38,z+offset,11,72,9);
  }
  desk.finish();
  const {place,finish}=bay();
  for(const {x0,x1,halfWidth,height} of window.liveHelm.platforms){
    place(box,stage,(x0+x1)/2,height/2,-5040,x1-x0,height,halfWidth*2);
    // Inset guide lights in the tread, leaving the cross-row path clear.
    for(const side of [-1,1])
      place(box,blue,(x0+x1)/2,height+.5,-5040+side*74,Math.min(48,x1-x0-6),1,2);
  }
  const acoustic=new T.MeshStandardMaterial({color:0x22334b,roughness:.94});
  const lining=new T.MeshStandardMaterial({color:0x172438,roughness:.89});
  place(box,lining,2830,1058,-5040,3320,18,2100);
  place(box,lining,4482,524,-5040,16,1048,2100);
  for(const side of [-1,1]){
    const z=-5040+side*1046;
    place(box,lining,2830,525,z,3320,1050,8);
    place(box,lining,1176,525,-5040+side*630,12,1050,840);
    for(let i=0;i<43;i++){
      const x=1210+i*76;
      place(box,acoustic,x,510,z-side*15,35,973,32,side*.13);
      if(i%4===0)place(box,blue,x,540,z-side*34,3,220,3);
    }
    // Three bowed, layered ceiling coves sweep across the house towards the proscenium.
    for(let k=0;k<3;k++){
      const points=[];
      for(let i=0;i<=42;i++){
        const u=i/42;
        points.push(new T.Vector3(1180+u*3300,995-k*23,-5040+side*(215+k*285+138*Math.sin(u*Math.PI*1.4))));
      }
      for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z;
        const mid=a.clone().add(b).multiplyScalar(.5);
        place(box,acoustic,mid.x,mid.y,mid.z,Math.hypot(dx,dz)+2,32,108,-Math.atan2(dz,dx));
        place(box,blue,mid.x,mid.y-17,mid.z-side*44,Math.hypot(dx,dz)+1,3,4,-Math.atan2(dz,dx));
      }
    }
    // Suspended line arrays attach to the overhead structure with twin steel drops.
    for(const off of [-15,15])place(box,steel,4070+off,937,-5040+side*925,5,220,5);
    for(let k=0;k<6;k++)place(box,lining,4070-k*2,812-k*27,-5040+side*925,50,25,70,0,-k*.026);
    for(let n=0;n<3;n++)place(box,blue,4016+n*8,34+n*14,-5040,4,3,450);
  }
  place(box,lining,1176,685,-5040,12,730,420);
  place(box,steel,4363,487,-5040,24,785,1840);
  place(box,lining,4367,92,-5040,32,28,1840);
  place(box,steel,4160,129,-5300,41,98,48);
  place(box,acoustic,4151,181,-5300,67,10,77,0,-.12);
  finish();
  return plantBeds(scene,plants);
}

