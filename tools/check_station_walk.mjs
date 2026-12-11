import assert from 'node:assert/strict';
import fs from 'node:fs';
import {academyClear} from '../academy-deck.mjs';
import {classrooms} from '../academy-plan.mjs';
import {theatreGround,theatreClear} from '../dome-theatre.mjs';
import {domeStep} from '../dome-levels.mjs';
import {fixturesClear} from '../dome-activities.mjs';
// Exercise the same per-axis steps used by keyboard and touch movement.
const code=fs.readFileSync(new URL('../oasis-dome.mjs',import.meta.url),'utf8');
const body=code.slice(code.indexOf('const pavilion='),code.indexOf('function look'));
const visitor={x:-15.8,z:0};
const move=Function('observer','academyClear','theatreClear','theatreGround','domeStep','fixturesClear','const TAU=Math.PI*2;'+body+';return move')(
  visitor,academyClear,theatreClear,theatreGround,domeStep,fixturesClear
);
function walk(x,z){
  const dx=x-visitor.x,dz=z-visitor.z,n=Math.ceil(Math.hypot(dx,dz)/.075);
  for(let i=0;i<n;i++)move(dx/n,dz/n);
  assert(Math.hypot(x-visitor.x,z-visitor.z)<.001,'Target '+[x,z]+' blocked near '+JSON.stringify(visitor));
}
walk(-49,0);
for(const r of classrooms){walk(r.x+r.dx*3,r.z+r.dz*3);walk(-49,0)}
const path=[[-49,49],[-42,61],[-30,69],[10,69],[18,64],[18,57.8],[12,57.8],[0,57.8],[0,10]];
for(const p of path)walk(...p);
for(const p of [...path].reverse())walk(...p);
walk(-49,0);walk(-15.8,0);
console.log('Walked all four classrooms, the concourse, and both theatre doors in both directions.');
const T=await import('../assets/engine/three.mjs');
const {addAcademy}=await import('../academy-deck.mjs');
globalThis.document={createElementNS:()=>({addEventListener(){},removeEventListener(){}}),createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
const scene=new T.Scene();
assert.equal(addAcademy(scene,{capabilities:{getMaxAnisotropy:()=>8}}).length,4);
const [floor,ceiling]=scene.children[0].children;
function covers(mesh,x,z){
  const g=mesh.geometry,p=g.attributes.position,indices=g.index.array;
  for(let i=0;i<indices.length;i+=3){
    const sides=[0,1,2].map(j=>{
      const a=indices[i+j],b=indices[i+(j+1)%3];
      return (p.getX(b)-p.getX(a))*(z-p.getZ(a))-(p.getZ(b)-p.getZ(a))*(x-p.getX(a));
    });
    if(sides.every(v=>v>=-.00001)||sides.every(v=>v<=.00001))return true;
  }
  return false;
}
for(const mesh of [floor,ceiling])for(const [x,z] of [[-49,0],[-31,0],[-49,21],[18,62],...classrooms.map(r=>[r.x,r.z])])assert(covers(mesh,x,z),'Gap at '+[x,z]);
console.log('Constructed the Academy with the bundled engine and checked floor and ceiling coverage in every room and passage.');
