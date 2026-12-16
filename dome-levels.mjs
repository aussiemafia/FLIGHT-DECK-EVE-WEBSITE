// Floor elevations and shell radii are measured from the exported rotunda, in metres.
import * as T from './assets/engine/three.mjs';
const tau=Math.PI*2, approach=Math.PI/8;
const decks=[0,5.32,10.72,16.60];
const flights=[{angle:approach+.30,level:1},{angle:approach+1.12,level:2}];
const radius=29.89,width=2.22,count=34,tread=.32,arc=count*tread/radius,landingAngle=.070;
const radialStart=17,radialCount=36,radialTread=.36;
const point=(r,a,y)=>new T.Vector3(r*Math.sin(a),y,r*Math.cos(a));
const wrap=a=>(a%tau+tau)%tau;
function relative(a,b){return wrap(a-b+Math.PI)-Math.PI}
function rise(base,top,index,n){return base+(top-base)*(index+1)/n}
function onGalleryPost(r,a,height){
  if(height===decks[3])return false;
  const angle=relative(a,Math.round(a/(tau/32))*tau/32);
  return Math.hypot(r*Math.cos(angle)-32,r*Math.sin(angle))<.54;
}
// A candidate surface is selected against the walker's current elevation. This
// keeps the paving below a gallery usable and prevents jumping between decks.
export function domeStep(x,z,currentFootY=0){
  const r=Math.hypot(x,z),a=Math.atan2(x,z);
  const candidates=[];
  const local=relative(a,approach),along=r*Math.cos(local),across=r*Math.sin(local);
  if(along>=radialStart&&along<31.9&&Math.abs(across)<2.2){
    const h=rise(0,decks[1],Math.min(radialCount-1,Math.floor((along-radialStart)/radialTread)),radialCount);
    // The foot of this flight is solid down to the paving.
    if(Math.abs(across)<1.94)candidates.push(h);
    if(currentFootY<.01&&h>.245)return {height:0,clear:false};
  }
  for(const f of flights){
    const t=relative(a,f.angle),h0=decks[f.level],h1=decks[f.level+1];
    if(t< -landingAngle||t>arc+landingAngle)continue;
    const landing=t<0||t>=arc;
    if(r<radius-width/2+.24||r>(landing?31.84:radius+width/2-.24))continue;
    const h=t<0?h0:t>=arc?h1:rise(h0,h1,Math.min(count-1,Math.floor(t*radius/tread)),count);
    candidates.push(h);
  }
  if(r>=31.32&&r<=33.49){
    for(const h of decks.slice(1))if(!onGalleryPost(r,a,h))candidates.push(h);
  }
  const reachable=candidates.filter(h=>Math.abs(h-currentFootY)<=.245);
  if(reachable.length)return {height:reachable.reduce((best,h)=>Math.abs(h-currentFootY)<Math.abs(best-currentFootY)?h:best),clear:true};
  if(currentFootY>.245||Math.abs(across)>=1.94&&Math.abs(across)<2.26&&along>=17&&along<29.96)return {height:currentFootY,clear:false};
  return null;
}

export function addDomeLevels(scene){
  const root=new T.Group();root.name='Dome galleries and stairwells';scene.add(root);
  const metal=new T.MeshStandardMaterial({color:0x627279,metalness:.65,roughness:.38});
  const stone=new T.MeshStandardMaterial({color:0xaebaba,metalness:.21,roughness:.52});
  const bronze=new T.MeshStandardMaterial({color:0xac9375,metalness:.66,roughness:.38});
  const light=new T.MeshBasicMaterial({color:0xffdfab});
  const cube=new T.BoxGeometry(1,1,1),rod=new T.CylinderGeometry(1,1,1,10);
  const batches=new Map(),up=new T.Vector3(0,1,0);
  function batch(g,m,o){
    let group=batches.get(g);if(!group)batches.set(g,group=new Map());
    let matrices=group.get(m);if(!matrices)group.set(m,matrices=[]);
    o.updateMatrix();matrices.push(o.matrix.clone());
  }
  function beam(a,b,r,m){
    const d=new T.Vector3().subVectors(b,a),o=new T.Object3D();
    o.position.addVectors(a,b).multiplyScalar(.5);o.scale.set(r,d.length(),r);o.quaternion.setFromUnitVectors(up,d.normalize());batch(rod,m,o);
  }
  function stairBlock(w,h,d,x,y,z,angle,mat){
    const o=new T.Object3D();o.position.set(x,y,z);o.rotation.y=angle;o.scale.set(w,h,d);batch(cube,mat,o);
  }
  function radialPoint(s,side,y){
    const p=point(s,approach,y);p.x+=side*Math.cos(approach);p.z-=side*Math.sin(approach);return p;
  }
  for(let i=0;i<radialCount;i++){
    const s=radialStart+(i+.5)*radialTread,h=rise(0,decks[1],i,radialCount),p=point(s,approach,h/2);
    stairBlock(4.4,h,radialTread+.002,p.x,p.y,p.z,approach,stone);
    if(i%4===0){const lip=point(s-radialTread*.42,approach,h+.008);stairBlock(4.16,.012,.035,lip.x,lip.y,lip.z,approach,bronze)}
  }
  const end=radialStart+radialCount*radialTread,radialLanding=31.9;
  const p=point((end+radialLanding)/2,approach,decks[1]-.14);
  stairBlock(4.4,.28,radialLanding-end,p.x,p.y,p.z,approach,stone);
  for(const side of [-2.12,2.12]){
    for(let i=0;i<=radialCount;i+=3){
      const s=radialStart+i*radialTread,h=decks[1]*i/radialCount;
      beam(radialPoint(s,side,h),radialPoint(s,side,h+.96),.035,metal);
    }
    beam(radialPoint(radialStart,side,.96),radialPoint(end,side,decks[1]+.96),.048,bronze);
    beam(radialPoint(radialStart,side,.52),radialPoint(end,side,decks[1]+.52),.026,metal);
  }
  // Merge wedge treads and matching curved landings; nosings, soffits and
  // capping faces all meet at the same angles as their collision surfaces.
  const faces=[];
  function wedge(ri,ro,a,b,top,thickness){
    top+=.009;
    const vertices=[point(ri,a,top),point(ro,a,top),point(ro,b,top),point(ri,b,top)];
    vertices.push(...vertices.map(v=>v.clone().addScaledVector(up,-thickness)));
    for(const [i,j,k,l] of [[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]){
      for(const n of [i,k,j,i,l,k])faces.push(...vertices[n].toArray());
    }
  }
  function landingWedges(a,b,h){
    for(let i=0;i<6;i++)wedge(radius-width/2,31.98,a+(b-a)*i/6,a+(b-a)*(i+1)/6,h,.23);
  }
  function landingRails(f,r,t0,t1,h){
    // The outer edge opens onto the existing gallery.
      beam(point(r,f.angle+t0,h+1.02),point(r,f.angle+t1,h+1.02),.046,bronze);
      beam(point(r,f.angle+t0,h+.52),point(r,f.angle+t1,h+.52),.024,metal);
  }
  for(const f of flights){
    const ri=radius-width/2,ro=radius+width/2,h0=decks[f.level],h1=decks[f.level+1];
    landingWedges(f.angle-landingAngle,f.angle,h0);
    landingWedges(f.angle+arc,f.angle+arc+landingAngle,h1);
    landingRails(f,ri,-landingAngle,0,h0);
    landingRails(f,ri,arc,arc+landingAngle,h1);
    for(let i=0;i<count;i++){
      const a=f.angle+i*tread/radius,b=f.angle+(i+1)*tread/radius;
      const h=rise(h0,h1,i,count),last=h0+(h1-h0)*i/count;
      wedge(ri,ro,a,b,h,.26);
      for(const r of [ri+.05,ro-.05]){
        beam(point(r,a,last+1.02),point(r,b,h+1.02),.05,bronze);
        beam(point(r,a,last+.55),point(r,b,h+.55),.027,metal);
        if(i%3===0)beam(point(r,a,last-.10),point(r,a,last+1.02),.037,metal);
      }
      if(i%3===0)beam(point(ri+.15,a+.0005,h+.012),point(ro-.15,a+.0005,h+.012),.012,light);
    }
  }
  for(const [level,h] of decks.entries()){
    if(!level)continue;
    const intervals=[];
    if(level===1)intervals.push([approach-.076,approach+.076]);
    for(const f of flights){
      if(f.level===level)intervals.push([f.angle-landingAngle-.015,f.angle+.008]);
      if(f.level+1===level)intervals.push([f.angle+arc-.008,f.angle+arc+landingAngle+.015]);
    }
    const cuts=[0,tau,...intervals.flat()].sort((a,b)=>a-b);
    for(let i=1;i<cuts.length;i++){
      const a=cuts[i-1],b=cuts[i],middle=(a+b)/2;
      if(intervals.some(([s,e])=>middle>s&&middle<e))continue;
      const n=Math.ceil((b-a)*31.17/1.45);
      for(let j=0;j<n;j++){
        const start=a+(b-a)*j/n,end=a+(b-a)*(j+1)/n;
        for(const [off,r,m] of [[1.02,.041,bronze],[.53,.019,metal]]){
          beam(point(31.17,start,h+off),point(31.17,end,h+off),r,m);
        }
        beam(point(31.17,start,h-.06),point(31.17,start,h+1.02),.026,metal);
      }
    }
  }
  // Roof ring starts at radius 31.6; fill the strip below its inner guard.
  for(let i=0;i<160;i++)wedge(30.99,31.75,i*tau/160,(i+1)*tau/160,decks[3],.25);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(faces,3));geo.computeVertexNormals();
  const slabs=new T.Mesh(geo,stone);slabs.receiveShadow=true;slabs.castShadow=true;root.add(slabs);
  if(typeof document!=='undefined'){
    const names=['Ground court','Lower gallery','Upper gallery','Observation deck'];
    const locations=[[radialStart,-2.10,0],[end,-2.10,decks[1]]].map(([s,side,h])=>[radialPoint(s,side,h),approach+Math.PI/2,h]);
    for(const f of flights){
      locations.push([point(radius-width/2,f.angle-landingAngle,decks[f.level]),f.angle,decks[f.level]]);
      locations.push([point(radius-width/2,f.angle+arc+landingAngle,decks[f.level+1]),f.angle+arc,decks[f.level+1]]);
    }
    for(const [base,bearing,h] of locations){
      const level=decks.indexOf(h),canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;
      const ink=canvas.getContext('2d');ink.fillStyle='#192a30';ink.fillRect(0,0,1024,256);
      ink.fillStyle='#bed4ce';ink.font='500 49px system-ui';ink.fillText('DOME   /   LEVEL '+(level+1),48,85);
      ink.fillStyle='#fcf2d9';ink.font='600 76px system-ui';ink.fillText(names[level],48,193,928);
      const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
      const mat=new T.MeshBasicMaterial({map,toneMapped:false});
      const mount=new T.Group();mount.position.copy(base);mount.rotation.y=bearing;root.add(mount);
      const casing=new T.Mesh(new T.BoxGeometry(1.12,.31,.055),metal);casing.position.y=1.35;mount.add(casing);
      for(const direction of [-1,1]){
        const sign=new T.Mesh(new T.PlaneGeometry(1.09,.273),mat);sign.position.set(0,1.35,direction*.031);sign.rotation.y=direction<0?Math.PI:0;mount.add(sign);
      }
      beam(base,base.clone().addScaledVector(up,1.23),.045,metal);
    }
  }
  for(const [g,materials] of batches)for(const [m,transforms] of materials){
    const mesh=new T.InstancedMesh(g,m,transforms.length);transforms.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.receiveShadow=true;mesh.castShadow=true;root.add(mesh);
  }
  return root;
}
