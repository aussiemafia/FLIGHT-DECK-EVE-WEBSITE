// The theatre and plaza share one camera, render loop and walking surface.
import * as T from './assets/engine/three.mjs';
import {buildCinemaSeat} from './oasis-upholstery.mjs';
export const theatreSeats=[];
const rows=7;
for(let row=0;row<rows;row++)for(const side of [-1,1])for(let i=0;i<7;i++)
 theatreSeats.push({x:side*(3.17+i*1.02),z:40+row*2.42,base:(rows-1-row)*.15});
export function theatreGround(x,z){
 if(z<38.8||z>55.6||Math.abs(x)<1.27||Math.abs(x)>9.95)return 0;
 const row=Math.min(6,Math.max(0,Math.floor((z-38.8)/2.42)));
 const height=(6-row)*.15;
 // Side ramps join the rear tiers to the centre aisle.
 return height*Math.min(1,(Math.abs(x)-1.27)/1.4);
}
export function theatreClear(x,z){
 if(x>10&&x<15.2&&Math.abs(z-57.8)<1.32)return true;
 if(z<=18.1)return null;
 if(Math.abs(x)<2.04&&z<36.1)return true;
 if(z<35.7)return null;
 if(z>62.3||Math.abs(x)>11.35)return false;
 if(z<38&&Math.abs(x)>10.1)return false;
 return theatreSeats.every(s=>Math.abs(x-s.x)>.49||Math.abs(z-s.z)>.49);
}
export function addTheatre(scene){
 const steel=new T.MeshStandardMaterial({color:0x47545d,roughness:.45,metalness:.59});
 const shell=new T.MeshStandardMaterial({color:0xb7c2c0,roughness:.48,metalness:.29});
 const felt=new T.MeshStandardMaterial({color:0x283442,roughness:.91});
 const floor=new T.MeshStandardMaterial({color:0x354047,roughness:.85});
 const light=new T.MeshBasicMaterial({color:0xaadce4}),warm=new T.MeshBasicMaterial({color:0xf2d7a6});
 const root=new T.Group();scene.add(root);
 function slab(w,h,d,x,y,z,m){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);root.add(o);o.receiveShadow=true;return o}
 function beam(points,r,mat){const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));root.add(new T.Mesh(new T.TubeGeometry(path,36,r,8,false),mat))}
 // Continuous sill, liners and ceiling across the original pavilion and hull penetration.
 slab(4.12,.18,18.35,0,-.072,27.05,floor);
 for(const side of [-1,1]){
   slab(.18,3.32,16.7,side*2.16,1.66,27.5,shell);
   slab(.065,.08,18.1,side*1.95,.15,27.1,light);
 }
 slab(4.48,.24,16.7,0,3.21,27.5,steel);
 for(let z=20;z<36;z+=2.75){
   for(const side of [-1,1])slab(.13,2.88,.14,side*2.01,1.44,z,steel);
   slab(3.94,.045,.19,0,3.04,z,warm);
 }
 slab(24,.27,28,0,-.14,49.1,floor);
 slab(24,.34,28,0,8.9,49.1,felt);
 for(const side of [-1,1]){
   slab(9.89,8.9,.32,side*7.04,4.45,35.5,felt);
   if(side<0)slab(.38,8.9,27.6,side*11.8,4.45,49.15,felt);
   else{
     for(const [low,high] of [[35.35,56.3],[59.3,62.95]])slab(.38,8.9,high-low,11.8,4.45,(low+high)/2,felt);
     slab(.38,5.8,3,11.8,6,57.8,felt);
     slab(4,.16,3.2,13.2,-.08,57.8,floor);
     for(const z of [56.2,59.4])slab(4,3.25,.22,13.2,1.625,z,shell);
     slab(4,.24,3.38,13.2,3.18,57.8,steel);
     const c=document.createElement('canvas');c.width=512;c.height=80;const g=c.getContext('2d');g.fillStyle='#172f3a';g.fillRect(0,0,512,80);g.fillStyle='#d4f3e9';g.font='600 43px system-ui';g.textAlign='center';g.fillText('GRAND CONCOURSE',256,57);
     const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;const sign=new T.Mesh(new T.PlaneGeometry(3.3,.52),new T.MeshBasicMaterial({map}));sign.position.set(11.49,3.45,57.8);sign.rotation.y=-Math.PI/2;root.add(sign);
   }
   for(let z=37;z<62;z+=3.4){
     // Rolled acoustic wall returns, inset bronze sill and practical ceiling coves.
     const points=[[side*11.5,.12,z],[side*11.5,4.6,z],[side*11.35,6.7,z],[side*10.58,8.0,z],[side*9.05,8.47,z],[side*6.8,8.53,z]];
     beam(points,.16,steel);beam(points.slice(2).map(([x,y,zz])=>[x-side*.11,y-.12,zz]),.035,light);
   }
   for(const x of [1.14,9.85])slab(.055,.018,18,side*x,.015,47.3,warm);
   for(let row=0;row<rows;row++){
     const z=40+row*2.42,h=(6-row)*.15;
     if(h){slab(7.28,h,2.41,side*6.31,h/2,z,floor);
       // A wedge runs across the inner edge of each seating tier.
       const p=new T.Shape();p.moveTo(0,0);p.lineTo(side*1.4,h);p.lineTo(side*1.4,0);p.closePath();
       const ramp=new T.Mesh(new T.ExtrudeGeometry(p,{depth:2.41,bevelEnabled:false}),floor);ramp.position.set(side*1.27,0,z-1.205);root.add(ramp);
     }
   }
 }
 slab(24,8.9,.42,0,4.45,63,felt);
 const screen=new T.Mesh(new T.PlaneGeometry(17.2,7.2),new T.MeshBasicMaterial({color:0xd5e3e8}));screen.rotation.y=Math.PI;screen.position.set(0,4.63,62.61);root.add(screen);
 slab(17.55,7.55,.22,0,4.63,62.81,steel);
 const seats=new T.InstancedMesh(buildCinemaSeat(true),new T.MeshStandardMaterial({vertexColors:true,roughness:.79,side:T.DoubleSide}),theatreSeats.length);
 const obj=new T.Object3D();theatreSeats.forEach((s,i)=>{
   s.base=theatreGround(s.x,s.z);obj.position.set(s.x,s.base,s.z);obj.rotation.y=Math.PI;obj.scale.setScalar(.0106);obj.updateMatrix();seats.setMatrixAt(i,obj.matrix);
 });root.add(seats);
 const fill=new T.PointLight(0xc3dbed,135,42,2);fill.position.set(0,7.8,48);root.add(fill);
 return screen;
}
