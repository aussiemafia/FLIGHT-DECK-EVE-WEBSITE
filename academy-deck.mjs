import * as T from './assets/engine/three.mjs';
import {buildSeat} from './oasis-upholstery.mjs';
import {outline,classrooms} from './academy-plan.mjs';

export const academySeats=classrooms.flatMap(({x,z,dx,dz})=>
  [-1.65,1.65].flatMap(across=>[-.72,1.05].map(along=>({
    x:x+along*dx+across*dz,z:z+along*dz-across*dx,yaw:Math.atan2(-dx,-dz)
  })))
);
const edges=outline.flatMap(ring=>ring.map(([x,z],i)=>{
  const [u,v]=ring[(i+1)%ring.length],dx=u-x,dz=v-z,length=Math.hypot(dx,dz);
  const open=Math.abs(x+16.3)<.01&&Math.abs(u+16.3)<.01||Math.abs(x-15.15)<.01&&Math.abs(u-15.15)<.01;
  return {x,z,u,v,dx,dz,length,open};
}));
export function academyClear(x,z){
  if(x>-15.8&&z<55.9||x<-65||z<-16||z>72||x>21)return false;
  if(academySeats.some(s=>Math.hypot(s.x-x,s.z-z)<.61))return false;
  if(classrooms.some(r=>{
    const dx=x-r.x,dz=z-r.z;
    return Math.hypot(dx,dz)<5.5&&dx*r.dx+dz*r.dz>4.40&&Math.abs(dx*r.dz-dz*r.dx)<2.36;
  }))return false;
  let inside=false;
  for(const e of edges){
    if((e.z>z)!==(e.v>z)&&x<e.x+(z-e.z)*e.dx/e.dz)inside=!inside;
    if(!e.open&&Math.abs(x-(e.x+e.u)/2)<=Math.abs(e.dx)/2+.25&&Math.abs(z-(e.z+e.v)/2)<=Math.abs(e.dz)/2+.25){
      const t=Math.max(0,Math.min(1,((x-e.x)*e.dx+(z-e.z)*e.dz)/(e.length*e.length)));
      if(Math.hypot(x-e.x-t*e.dx,z-e.z-t*e.dz)<.24)return false;
    }
  }
  return inside;
}

export function addAcademy(scene,renderer){
  const root=new T.Group();scene.add(root);
  const loader=new T.TextureLoader();
  function finish(file,color,roughness,metalness){
    const map=loader.load('assets/'+file+'.webp');
    map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy());
    return new T.MeshStandardMaterial({map,color,roughness,metalness,side:T.DoubleSide});
  }
  const metal=finish('bulkhead-2k',0xbbcbd0,.54,.32),deck=finish('promenade-2k',0x899697,.65,.23);
  const bronze=new T.MeshStandardMaterial({color:0x907658,roughness:.45,metalness:.55});
  const light=new T.MeshBasicMaterial({color:0xffe4bc});
  const shape=new T.Shape(outline[0].map(([x,z])=>new T.Vector2(x,-z)));
  function horizontal(y,material){
    const geometry=new T.ShapeGeometry(shape),uv=geometry.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/3.4,uv.getY(i)/3.4);
    geometry.rotateX(-Math.PI/2);
    const mesh=new T.Mesh(geometry,material);mesh.position.y=y;mesh.receiveShadow=true;root.add(mesh);
  }
  horizontal(.022,deck);horizontal(3.84,metal);
  // Sweep a single developed UV coordinate around each curved wall and its cove.
  const profile=[[0,0],[.04,.11],[.04,.22],[0,.25],[0,3.05],[.04,3.24],[.16,3.48],[.37,3.7],[.62,3.84]];
  const positions=[],uvs=[],indices=[],bands=[[],[]];let run=0;
  const clockwise=outline[0].reduce((s,[x,z],i)=>{const [u,v]=outline[0][(i+1)%outline[0].length];return s+x*v-u*z},0)<0;
  for(const e of edges){
    const nx=(clockwise?1:-1)*e.dz/e.length,nz=(clockwise?-1:1)*e.dx/e.length;
    if(!e.open){
      for(const [j,[offset,y]] of profile.entries()){
        const start=positions.length/3;
        for(const [x,z,d] of [[e.x,e.z,run],[e.u,e.v,run+e.length]]){
          positions.push(x+offset*nx,y,z+offset*nz);uvs.push(d/3.4,y/3.4);
        }
        if(j)indices.push(start-2,start-1,start,start,start-1,start+1);
      }
      for(const [i,y] of [.21,3.18].entries()){
        const offset=i?.06:.055;
        for(const [x,z,h] of [[e.x,e.z,y],[e.u,e.v,y],[e.x,e.z,y+.035],[e.x,e.z,y+.035],[e.u,e.v,y],[e.u,e.v,y+.035]])
          bands[i].push(x+nx*offset,h,z+nz*offset);
      }
    }
    run+=e.length;
  }
  const wall=new T.BufferGeometry();wall.setAttribute('position',new T.Float32BufferAttribute(positions,3));wall.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  wall.setIndex(indices);wall.computeVertexNormals();root.add(new T.Mesh(wall,metal));
  for(const [i,vertices] of bands.entries()){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.computeVertexNormals();
    const mat=i?light:bronze;mat.side=T.DoubleSide;root.add(new T.Mesh(g,mat));
  }
  const seats=new T.InstancedMesh(buildSeat({fabric:0x577577,detail:1}),new T.MeshStandardMaterial({vertexColors:true,roughness:.77,side:T.DoubleSide}),academySeats.length);
  const pose=new T.Object3D();
  academySeats.forEach((seat,i)=>{pose.position.set(seat.x,.023,seat.z);pose.rotation.y=seat.yaw;pose.scale.setScalar(.01);pose.updateMatrix();seats.setMatrixAt(i,pose.matrix)});
  seats.receiveShadow=true;root.add(seats);
  const screens=[];
  function sign(text,x,z,angle,w=3.7,y=2.85){
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=144;
    const g=canvas.getContext('2d');g.fillStyle='#172d35';g.fillRect(0,0,1024,144);
    g.fillStyle='#e7e7d8';g.textAlign='center';g.font='500 68px system-ui';g.fillText(text,512,95,960);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
    const mesh=new T.Mesh(new T.PlaneGeometry(w,w*144/1024),new T.MeshBasicMaterial({map}));
    mesh.position.set(x,y,z);mesh.rotation.y=angle;root.add(mesh);
  }
  for(const room of classrooms){
    const {x,z,dx,dz,title}=room,angle=Math.atan2(-dx,-dz);
    sign(title,x-dx*5.75,z-dz*5.75,angle,3.1,3.04);
    const mount=new T.Group();mount.position.set(x+dx*4.64,1.86,z+dz*4.64);mount.rotation.y=angle;root.add(mount);
    const frame=new T.Mesh(new T.BoxGeometry(4.35,2.45,.13),bronze);mount.add(frame);
    const panel=new T.Mesh(new T.PlaneGeometry(4.18,2.28),new T.MeshBasicMaterial({color:0x172e36}));panel.position.z=.075;mount.add(panel);
    sign(title,mount.position.x-dx*.1,mount.position.z-dz*.1,angle);
    screens.push({room,mesh:panel});
    const trim=new T.Shape();trim.absarc(0,0,3.9,0,Math.PI*2,false);
    const opening=new T.Path();opening.absarc(0,0,3.84,0,Math.PI*2,true);trim.holes.push(opening);
    const rim=new T.Mesh(new T.ShapeGeometry(trim,64),light);rim.rotation.x=Math.PI/2;rim.position.set(x,3.80,z);root.add(rim);
  }
  sign('Academy Rotunda',-37,0,Math.PI/2,3.2,3.21);
  sign('Grand Concourse',-49,18,Math.PI,3.2,3.21);
  return screens;
}
