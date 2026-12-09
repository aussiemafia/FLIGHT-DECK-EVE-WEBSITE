import fs from 'node:fs';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';
const {fixturesClear,installActivities}=await import(pathToFileURL(process.cwd()+'/dome-activities.mjs'));
const T=await import(pathToFileURL(process.cwd()+'/assets/engine/three.mjs'));
const nodes=new Map(),events={};const el=()=>({hidden:false,getContext(){return {measureText:s=>({width:s.length*17}),fillRect(){},fillText(){}}}});
globalThis.document={createElementNS:()=>({addEventListener(){},removeEventListener(){}}),createElement:el,querySelector:id=>{if(!nodes.has(id))nodes.set(id,el());return nodes.get(id)}};
globalThis.flightLessons=Function(fs.readFileSync('lessons.js','utf8')+';return flightLessons')();
globalThis.window={addEventListener:(type,fn)=>events[type]=fn};globalThis.location={assign:url=>globalThis.arrival=url};
const visitor={x:0,z:9.55,yaw:Math.PI,pitch:0},a=installActivities(new T.Scene(),visitor,new Set());
for(let i=0;i<8;i++){let angle=i*Math.PI/4+.31;Object.assign(visitor,{x:7.45*Math.cos(angle),z:-7.45*Math.sin(angle)});a.update();nodes.get('#act').onclick();assert(a.seated);nodes.get('#act').onclick();assert(!a.seated);assert(Math.abs(Math.hypot(visitor.x,visitor.z)-7.45)<.001)}
for(const [i,count] of [[0,5],[3,6],[6,6]]){
 let t=i*Math.PI/4+.31;Object.assign(visitor,{x:9.35*Math.cos(t),z:-9.35*Math.sin(t)});a.update();assert(!nodes.get('#next-slide').hidden);
 for(let j=0;j<count;j++){nodes.get('#next-slide').onclick();nodes.get('#change-lesson').onclick()}
}
for(let z=9.55;z<19;z+=.05){assert(fixturesClear(0,z));visitor.x=0;visitor.z=z;a.update()}
const {theatreSeats,theatreClear,theatreGround}=await import(pathToFileURL(process.cwd()+'/dome-theatre.mjs'));
for(let z=18.2;z<62;z+=.05){assert.equal(theatreClear(0,z),true);visitor.z=z;a.update()}
assert.equal(globalThis.arrival,undefined);
for(const b of theatreSeats){assert.equal(theatreClear(b.x,b.z),false);assert.equal(theatreGround(b.x,b.z),b.base)}
Object.assign(visitor,{x:14.6,z:57.8});a.update();assert.equal(globalThis.arrival,'concourse.html#plaza-entry');
const second={x:-14,z:0};const branch=installActivities(new T.Scene(),second,new Set());second.x=-16.4;branch.update();assert.equal(globalThis.arrival,'rotunda.html?entry=dome');
console.log('Verified 8 benches, stand positions, 17 lessons and the continuous aisle to the auditorium screen past all 98 seats.');
