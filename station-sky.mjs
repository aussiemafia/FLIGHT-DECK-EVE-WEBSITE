import * as T from './assets/engine/three.mjs';
// Use the six native 2048px space photographs without resampling to a panorama.
export function stationSky(scene,size,refresh){
 const loader=new T.TextureLoader();
 const faces=['px','nx','py','ny','pz','nz'].map(face=>{
   const map=loader.load('assets/forge/'+face+'.webp',refresh);map.colorSpace=T.SRGBColorSpace;
   return new T.MeshBasicMaterial({map,side:T.BackSide,depthWrite:false,toneMapped:false});
 });
 const sky=new T.Mesh(new T.BoxGeometry(size,size,size),faces);sky.renderOrder=-100;scene.add(sky);return sky;
}
