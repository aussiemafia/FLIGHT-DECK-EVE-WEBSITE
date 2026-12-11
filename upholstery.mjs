import * as T from './assets/engine/three.mjs';

// Upholstery is swept as continuous curved surfaces. All finishes share one indexed draw.
export function buildSeat({fabric=0xb99c80, places=1, theatre=false, detail=1}={}){
  const positions=[], colors=[], indices=[];
  const shade=new T.Color();
  const signPow=(v,p)=>Math.sign(v)*Math.pow(Math.abs(v),p);
  function surface(cols,rows,sample,tint){
    const base=positions.length/3;
    shade.set(tint);
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const [x,y,z,light=1]=sample(i/cols,j/rows);
      positions.push(x,y,z);colors.push(shade.r*light,shade.g*light,shade.b*light);
    }
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const a=base+j*(cols+1)+i,b=a+cols+1;
      indices.push(a,b,a+1,a+1,b,b+1);
    }
  }
  function cushion(cx,cy,cz,rx,ry,rz,lean,tint,p=.44,turn=0){
    surface(detail?28:14,detail?12:7,(u,v)=>{
      const a=2*Math.PI*u,b=(v-.5)*Math.PI,ring=signPow(Math.cos(b),p);
      const x=rx*ring*signPow(Math.cos(a),p),y=ry*signPow(Math.sin(b),p);
      const z=rz*ring*signPow(Math.sin(a),p);
      const py=y*Math.cos(lean)-z*Math.sin(lean),pz=z*Math.cos(lean)+y*Math.sin(lean);
      return [cx+x*Math.cos(turn)+pz*Math.sin(turn),cy+py,cz+pz*Math.cos(turn)-x*Math.sin(turn),.74+.26*v];
    },tint);
  }
  const span=(places-1)*82, half=42+span/2;
  const metal=theatre?0x313b47:0x595b59, trim=theatre?0x5a6476:0xaf9064;
  const baseWidth=places===1?36:half-8;
  cushion(0,5,0,baseWidth,4,30,0,metal,.37);
  cushion(0,17,2,places===1?18:baseWidth-10,11,18,0,metal,.57);
  cushion(0,29,0,half+2,6,39,0,trim,.43);
  cushion(0,34,0,half+4,7,40,0,metal,.4);
  for(let n=0;n<places;n++){
    const x=(n-(places-1)/2)*82;
    cushion(x,43,-4,41,12,41,-.045,fabric);
    cushion(x,49,-5,40,6,40,-.045,fabric,.48);
  }
  // The back sweeps into the arms and drops in height towards the opening.
  const path=(u)=>{
    const a=(u-.5)*Math.PI*1.27;
    const sn=Math.sin(a),cs=Math.cos(a);
    const x=half*signPow(sn,.72),z=39*cs-3;
    const top=68+(theatre?49:35)*Math.max(0,cs)**.72;
    return {x,z,top,nx:sn,nz:cs};
  };
  function welt(height,r,tint){
    surface(detail?54:26,6,(u,v)=>{
      const {x,z,top,nx,nz}=path(u),a=-v*Math.PI*2;
      const offset=6+r*Math.cos(a);
      return [x+nx*offset,top-height+r*Math.sin(a),z+nz*offset];
    },tint);
  }
  const profile=[[0,-5],[.05,-8],[.28,-11],[.68,-10],[.91,-8],[.985,-4],[1,0],[.99,5],[.93,8],[.7,9],[.19,8],[.025,5],[0,-5]];
  surface(detail?54:26,profile.length-1,(u,v)=>{
    const {x,z,top,nx,nz}=path(u),[t,d]=profile[Math.round(v*(profile.length-1))];
    return [x+nx*d,36+(top-36)*t,z+nz*d+(theatre?3:6)*t,.78+.22*t];
  },fabric);
  if(detail)welt(5,.95,trim);
  for(const u of [0,1]){
    const p=path(u);cushion(p.x,52,p.z,8,17,7,0,fabric,.57);
  }
  for(let n=0;n<places;n++){
    const x=(n-(places-1)/2)*82;
    cushion(x,73,25,places===1?29:39,24,9,.16,fabric,.60);
    cushion(x,60,16,places===1?27:35,8,8,.12,fabric,.68);
  }
  if(places>1){
    cushion(-half+26,68,5,15,19,8,.22,0xd19155,.68,.34);
    cushion(half-27,66,4,17,18,8,.19,0xb5774c,.68,-.32);
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geom.setIndex(indices);geom.computeVertexNormals();geom.computeBoundingSphere();
  return geom;
}

// Individual upholstered folding seats, with a separate padded back, armrests and fixed pedestal.
export function buildCinemaSeat(detail){
  const positions=[],colors=[],indices=[],shade=new T.Color();
  function pad(cx,cy,cz,w,h,d,lean,color,round=.39){
    shade.set(color);
    const cols=detail?18:10,rows=detail?10:6,base=positions.length/3;
    const power=n=>Math.sign(n)*Math.abs(n)**round;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const lat=(j/rows-.5)*Math.PI,lon=Math.PI*2*i/cols;
      const ring=power(Math.cos(lat)),x=w*.5*ring*power(Math.cos(lon));
      const y=h*.5*power(Math.sin(lat)),z=d*.5*ring*power(Math.sin(lon));
      positions.push(cx+x,cy+y*Math.cos(lean)-z*Math.sin(lean),cz+y*Math.sin(lean)+z*Math.cos(lean));
      const tone=.81+.19*j/rows;
      colors.push(shade.r*tone,shade.g*tone,shade.b*tone);
      if(j<rows&&i<cols){
        const a=base+j*(cols+1)+i,b=a+cols+1;
        indices.push(a,b,a+1,a+1,b,b+1);
      }
    }
  }
  pad(0,4,0,56,8,49,0,0x29333e);
  pad(0,23,3,20,36,24,0,0x323e50);
  pad(0,45,-4,76,17,68,-.06,0x244d82);
  pad(0,83,27,79,86,14,.13,0x152a49);
  pad(0,83,19,73,80,14,.13,0x345d94);
  for(const side of [-1,1]){
    pad(side*42,40,0,7,39,34,0,0x263344);
    pad(side*42,60,-4,10,9,58,0,0x354253);
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geom.setIndex(indices);geom.computeVertexNormals();geom.computeBoundingSphere();return geom;
}
