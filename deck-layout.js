'use strict';
// World-space planting apertures shared by the slab meshes, planting and collision.
const deckBeds=[];
for(const side of [-1,1]){
  for(const z of [-3150,-120,1390,3160])deckBeds.push({deck:'foyer',x:side*1060,z,rx:155,rz:320});
  deckBeds.push({deck:'garden',x:side*610,z:4710,rx:175,rz:530});
  deckBeds.push({deck:'terrace',x:1780,z:4730+side*476,rx:510,rz:108});
}
function insideBed(x,z,margin=0){
  return deckBeds.some(b=>((x-b.x)/(b.rx+margin))**2+((z-b.z)/(b.rz+margin))**2<1);
}
