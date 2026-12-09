import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import vm from 'node:vm';
const context=vm.createContext({window:{}});
vm.runInContext(fs.readFileSync('pilot-motion.js','utf8'),context);
for(const [body,scale] of [['female',165/16115],['male',165/16851]]){
  const chunks=[0,1,2].map(i=>new Int16Array(Uint8Array.from(gunzipSync(fs.readFileSync('assets/crew/'+body+'-motion-'+i+'.gz'))).buffer));
  const stride=chunks[1].length/10,rest=chunks[0].subarray(0,stride),motion=new Int16Array(stride*30),delta=new Int32Array(stride);
  let at=0;
  for(const chunk of [chunks[0].subarray(stride),...chunks.slice(1)])for(const d of chunk){const i=at%stride;delta[i]+=d;motion[at++]=rest[i]+12*delta[i]}
  const data={count:stride/3,motion,worldScale:scale,mesh:motion,neck:[],headPoints:[]};
  const actor={p:{state:'walking'},updated:0,speed:150};
  for(let t=10;t<1200;t+=50){
    const p=context.animateOfficer(actor,data,t);let sole=Infinity;
    for(let i=1;i<p.length;i+=3)sole=Math.min(sole,p[i]);assert(Math.abs(sole*scale)<.02);
  }
  actor.p.state='seated';
  for(const cushion of [53.5,55,(416-242.5)/2.36]){
    actor.cushion=cushion;
    for(let k=0;k<50;k++)context.animateOfficer(actor,data,actor.motionState.time+100);
    const p=actor.motionState.result,hip=Math.min(...data.seatContacts.map(i=>p[i]*scale));
    assert(Math.abs(hip-cushion)<.02);
  }
  console.log(body+' walking and three seat contact heights passed');
}
