import {ventilation} from './life-support.mjs';
// Build the Academy shell in the same depth buffer as its upholstered seats.
import {stationSky} from './station-sky.mjs';
import * as T from './assets/engine/three.mjs';
export function buildAcademy(scene,render,refresh){
 const loader=new T.TextureLoader(),materials=new Map(),batches=new Map(),moving=[];
 const mirror=new T.Matrix4().makeScale(1,-1,1);
 function material(name,url,colour,lit=false){
   if(materials.has(name))return materials.get(name);
   const map=url?loader.load(url,refresh):null;
   if(map){map.colorSpace=T.SRGBColorSpace;map.anisotropy=Math.min(8,render.capabilities.getMaxAnisotropy());map.wrapS=map.wrapT=T.RepeatWrapping}
   const options={color:colour,side:T.DoubleSide,map};
   const m=lit?new T.MeshBasicMaterial(options):new T.MeshStandardMaterial({...options,roughness:.66,metalness:.17});
   materials.set(name,m);return m;
 }
 const finishes={wall:['satin-panel',0xdbe3e1],floor:['ivory-marble',0xb0bcbd],roof:['satin-panel',0x889ca1],dais:['smoked-stone',0x9faaa9],hull:['satin-panel',0x86989e]};
 function label(text){
   const c=document.createElement('canvas');c.width=768;c.height=100;const g=c.getContext('2d');
   g.fillStyle='#15282f';g.fillRect(0,0,768,100);g.fillStyle='#9fe1e1';g.fillRect(22,22,4,56);
   g.fillStyle='#f6f1df';g.textAlign='center';g.font='500 41px system-ui';g.fillText(text,388,64,710);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
   return new T.MeshBasicMaterial({map});
 }
 function shapeGeo(points,w,h){
   const s=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
   const geo=new T.ShapeGeometry(s),uv=geo.attributes.uv,p=geo.attributes.position;
   for(let i=0;i<uv.count;i++)uv.setXY(i,p.getX(i)/w+.5,p.getY(i)/h+.5);
   return geo;
 }
 for(const el of world.children){
   const kind=el.classList[1],w=parseFloat(el.style.width),h=parseFloat(el.style.height);
   if(['gasket','corner-casting','chair-shadow','glazing','rail-glass'].includes(kind))continue;
   let geom,mat;const finish=finishes[kind];
   if(finish)mat=material(kind,'assets/'+finish[0]+'.webp',finish[1]);
   if(el.dataset.outline)geom=shapeGeo(JSON.parse(el.dataset.outline),w,h);
   else if(kind==='dais'||kind==='astrolabe'){
     const shape=new T.Shape();shape.absarc(0,0,w/2,0,Math.PI*2,false);
     if(kind==='astrolabe'){const cut=new T.Path();cut.absarc(0,0,w/2-4,0,Math.PI*2,true);shape.holes.push(cut)}
     geom=new T.ShapeGeometry(shape,32);
     const uv=geom.attributes.uv;for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)/w+.5,uv.getY(j)/h+.5);
   }
   else if(kind==='crystal')geom=shapeGeo([[0,h/2],[-w/2,-h/2],[w/2,-h/2]],w,h);
   else geom=new T.PlaneGeometry(w,h);
   if(kind==='sign'||kind==='holo-marker')mat=label(el.textContent);
   else if(el.dataset.image)mat=material(el.dataset.image,el.dataset.image,0xffffff,true);
   else if(kind==='holo-field')mat=label(el.textContent);
   else if(!mat)mat=material(kind,null,({flute:0x889198,reveal:0x59666a,'port-return':0x8a9698,track:0xc3eeee,'door-glass':0x8ebfc4,crystal:0x76d6ce,'light-strip':0xdbffff,'vent-blade':0x66777e,'vent-well':0x222e32})[kind]??0xb69c74,kind==='light-strip');
   if(kind==='door-glass'){mat.transparent=true;mat.opacity=.12;mat.depthWrite=false}
   const matrix=new T.Matrix4().fromArray(new DOMMatrix(el.style.transform).toFloat64Array()).premultiply(mirror).multiply(mirror);
   if(airlock?.leaves.some(l=>l.node===el)){const obj=new T.Mesh(geom,mat);obj.matrixAutoUpdate=false;obj.matrix.copy(matrix);scene.add(obj);moving.push([el,obj]);continue}
   if(geom.index){const expanded=geom.toNonIndexed();geom.dispose();geom=expanded}
   geom.applyMatrix4(matrix);const batch=batches.get(mat)||{position:[],normal:[],uv:[]};batches.set(mat,batch);
   for(const key of ['position','normal','uv']){const attr=geom.attributes[key];for(let i=0;i<attr.count;i++){
     if(key==='uv'){const repeat=kind==='floor'||kind==='dais';batch.uv.push(attr.getX(i)*(repeat?w/450:1),attr.getY(i)*(repeat?h/450:1))}
     else batch[key].push(attr.getX(i),attr.getY(i),attr.getZ(i));
   }}geom.dispose();
 }
 for(const [mat,b] of batches){const g=new T.BufferGeometry();for(const k of Object.keys(b))g.setAttribute(k,new T.Float32BufferAttribute(b[k],k==='uv'?2:3));scene.add(new T.Mesh(g,mat))}
 for(const room of rooms){
   const surface=room.terminal.ui.parentElement;
   const m=new T.Matrix4().fromArray(new DOMMatrix(surface.style.transform).toFloat64Array()).premultiply(mirror).multiply(mirror);
   const vent=ventilation(158,44);vent.applyMatrix4(m);vent.translateY(-103);scene.add(vent);
 }
 const sky=stationSky(scene,6100,refresh);
 return ()=>{sky.position.set(pos.x,eye,pos.z);for(const [el,o] of moving){o.matrix.fromArray(new DOMMatrix(el.style.transform).toFloat64Array()).premultiply(mirror).multiply(mirror);o.matrixWorldNeedsUpdate=true}};
}
