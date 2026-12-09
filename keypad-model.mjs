import * as T from './assets/engine/three.mjs';
export function keypadHousing(){
 const group=new T.Group();
 const alloy=new T.MeshStandardMaterial({color:0x5a6569,metalness:.65,roughness:.36}),gasket=new T.MeshStandardMaterial({color:0x182125,roughness:.74});
 function rounded(w,h,r,depth,finish,z){
   const x=w/2,y=h/2,s=new T.Shape();s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);
   const mesh=new T.Mesh(new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:.65,bevelThickness:.6,bevelSegments:2,curveSegments:5}),finish);mesh.position.z=z;group.add(mesh);return mesh;
 }
 rounded(47,72,4.5,3,gasket,-3);rounded(44,69,4,2.8,alloy,0);rounded(36,40,2,1,gasket,2.9).position.y=-9;
 const c=document.createElement('canvas');c.width=512;c.height=192;const g=c.getContext('2d'),map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 const screen=new T.Mesh(new T.PlaneGeometry(35,13.1),new T.MeshBasicMaterial({map}));screen.position.set(0,20,3.6);group.add(screen);
 function paint(){g.fillStyle='#0a171b';g.fillRect(0,0,512,192);g.fillStyle='#9ed9cd';g.font='600 35px monospace';g.fillText(window.stationDoor?.message||'SCREENING ACCESS',18,55);g.font='70px monospace';g.fillText(((window.stationDoor?.digits||'')+'–––').slice(0,3),18,148);map.needsUpdate=true}
 paint();window.addEventListener('readerchange',paint);
 const bolt=new T.CylinderGeometry(.82,.82,1,10);for(const x of [-19,19])for(const y of [-31,31]){const screw=new T.Mesh(bolt,gasket);screw.rotation.x=Math.PI/2;screw.position.set(x,y,3.4);group.add(screw)}
 return group;
}
