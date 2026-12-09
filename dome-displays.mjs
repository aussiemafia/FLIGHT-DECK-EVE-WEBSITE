// Project the DOM controls onto the same planes as the three WebGL displays.
export function installDisplayControls(T,scene,camera,activities){
 const layer=document.createElement('div'),cameraLayer=document.createElement('div');
 layer.className='display-layer';cameraLayer.className='display-camera';layer.append(cameraLayer);document.body.append(layer);
 const holders=activities.screens.map(s=>{
   const root=document.createElement('section');root.className='dome-console';root.hidden=true;cameraLayer.append(root);
   const controls=document.createElement('div');root.append(controls);
   const btn=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;controls.append(b);return b};
   const next=btn('Next step',()=>activities.advance(s,0)),other=btn('Other answer',()=>activities.advance(s,1));
   btn('Change lesson',()=>activities.change(s));
   let player;const media=btn('Media',()=>{if(player){player.remove();player=null;media.textContent='Media'}else{player=document.createElement('div');player.className='dome-player';root.prepend(player);window.mountStationPlayer(player);media.textContent='Lesson'}});
   return {s,root,next,other};
 });
 const mirror=new T.Matrix4().makeScale(1,-1,1),m=new T.Matrix4(),v=new T.Vector3();
 return ()=>{
   camera.updateMatrixWorld();
   const f=innerHeight/(2*Math.tan(camera.fov*Math.PI/360));layer.style.perspective=f+'px';
   for(const {s,root,next,other} of holders){
     const dx=camera.position.x-s.x,dz=camera.position.z-s.z;
     root.hidden=Math.hypot(dx,dz)>5.8||dx*s.x+dz*s.z>=0;
     if(root.hidden)continue;
     s.mesh.updateWorldMatrix(true,false);
     v.setFromMatrixPosition(s.mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse);if(v.z>=-.15){root.hidden=true;continue}
     m.multiplyMatrices(camera.matrixWorldInverse,s.mesh.matrixWorld).premultiply(mirror).multiply(mirror);
     const a=m.elements.slice();for(let j=0;j<12;j++)if(j%4!==3)a[j]*=3.91/800;
     root.style.transform='translateZ('+f+'px) matrix3d('+a.map((n,i)=>i<12?n*100:n).map((n,i)=>i>=12&&i<=14?n*100:n).join(',')+') translate(-50%,-50%)';
     const quiz=s.lessonIndex===0&&s.page===flightLessons[s.track[0]].length-1;
     next.textContent=quiz?s.answers[0]:'Next step';other.hidden=!quiz;other.textContent=s.answers[1];
   }
 };
}
