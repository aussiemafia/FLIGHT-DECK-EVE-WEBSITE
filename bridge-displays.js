for(const el of new Set([...document.querySelectorAll('.room-console,.holo-display'),...instrumentFeeds.map(f=>f.display)])){
 const key=document.createElement('button');key.type='button';key.textContent='My subject';key.style.cssText='position:absolute;bottom:2%;right:2%;z-index:6;pointer-events:auto';
 key.addEventListener('pointerdown',e=>e.stopPropagation());
 key.onclick=e=>{e.stopPropagation();if(!el.querySelector('subject-screen'))window.openSubjectScreen(el)};
 el.append(key);
}

// The crossing sits in open passage space aft of the helm.
const concourseZ=938;
for(const side of [-1,1])plane('case-edge',25,440,side*180,196,concourseZ);
const returnSign=plane('screen-title',380,57,0,-45,concourseZ,180);returnSign.textContent='Grand concourse';
if(location.hash==='#concourse-entry'){x=0;z=concourseZ-80;yaw=0;pitch=0}
let previousZ=z;
const returnCrossing=setInterval(()=>{if(previousZ<concourseZ&&z>=concourseZ&&Math.abs(x)<160){
 clearInterval(returnCrossing);location.assign('concourse.html#from-flight-deck');
}previousZ=z},60);
