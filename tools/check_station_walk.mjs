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
