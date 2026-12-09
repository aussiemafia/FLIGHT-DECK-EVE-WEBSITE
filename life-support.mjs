import * as T from './assets/engine/three.mjs';
const aluminium=new T.MeshStandardMaterial({color:0x94a2a4,metalness:.55,roughness:.39});
const graphite=new T.MeshStandardMaterial({color:0x202c31,roughness:.64});
const light=new T.MeshBasicMaterial({color:0xc6f5e4});
const cached=new Map();
function outline(w,h,r){
 const s=new T.Shape(),x=w/2,y=h/2;s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);return s;
}
export function ventilation(w,h){
 const key=w+'/'+h;if(cached.has(key))return cached.get(key).clone();
 const group=new T.Group(),r=h*.18,frame=outline(w,h,r);frame.holes.push(outline(w-10,h-10,r-3));
 const depth=new T.ExtrudeGeometry(frame,{depth:8,bevelEnabled:true,bevelSegments:3,bevelSize:1.4,bevelThickness:1.6,curveSegments:8});
 group.add(new T.Mesh(depth,aluminium));
 const lining=new T.Mesh(new T.ShapeGeometry(outline(w-6,h-6,r-2)),graphite);lining.position.z=1;group.add(lining);
 const blade=new T.BoxGeometry(w-18,1.9,6);
 for(let y=-h/2+10;y<h/2-6;y+=6){const slat=new T.Mesh(blade,aluminium);slat.rotation.x=-.36;slat.position.set(0,y,5);group.add(slat)}
 const strip=new T.Mesh(new T.BoxGeometry(w*.29,1.3,2.2),light);strip.position.set(0,-h/2+2,9);group.add(strip);
 cached.set(key,group);return group.clone();
}
