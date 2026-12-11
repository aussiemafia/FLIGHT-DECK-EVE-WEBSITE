import assert from 'node:assert/strict';
import * as T from '../assets/engine/three.mjs';
import {addDomeLevels,domeStep} from '../dome-levels.mjs';
const start=Math.PI/8,r=29.89,run=34*.32/r;
const pos=(radius,angle)=>[radius*Math.sin(angle),radius*Math.cos(angle)];
const route=[];
function section(from,to){
  const d=Math.hypot(to[0]-from[0],to[1]-from[1]),n=Math.max(1,Math.ceil(d/.047));
  for(let i=1;i<=n;i++)route.push(from.map((v,j)=>v+(to[j]-v)*i/n));
}
function arc(radius,from,to){
  const n=Math.ceil(Math.abs(to-from)*radius/.047);
  for(let i=1;i<=n;i++)route.push(pos(radius,from+(to-from)*i/n));
}
section(pos(16.95,start),pos(31.42,start));
arc(31.42,start,start+.085);
section(pos(31.42,start+.085),pos(32.75,start+.085));
let last=start+.085;
for(const a of [start+.30,start+1.12]){
  const enter=a-.035,exit=a+run+.035;
  arc(32.75,last,enter);
  section(pos(32.75,enter),pos(r,enter));
  arc(r,enter,exit);
  section(pos(r,exit),pos(32.75,exit));
  last=exit;
}
arc(32.75,last,last+Math.PI*2);
let h=0,visited=[];
for(const [x,z] of [...route,...route.slice().reverse()]){
  const s=domeStep(x,z,h);
  if(!s){assert(h<.245);h=0;continue}
  assert(s.clear,'Obstructed at '+[x,z,h]);assert(Math.abs(s.height-h)<.245);
  h=s.height;if(!visited.includes(h))visited.push(h);
}
for(const level of [5.32,10.72,16.6])assert(visited.includes(level));
assert(h<.25);
assert.equal(domeStep(...pos(32.75,start+1.2),0),null);
assert.equal(domeStep(...pos(28,start+2),16.60).clear,false);
const scene=new T.Scene();const galleries=addDomeLevels(scene);
for(const mesh of galleries.children){assert(mesh.geometry.attributes.position.count>0);mesh.geometry.computeBoundingSphere();assert(Number.isFinite(mesh.geometry.boundingSphere.radius))}
console.log('Walked the arrival stair, all upper flights, the full level-four gallery and the reverse route.');
