import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import vm from 'node:vm';
const context=vm.createContext({window:{}});
vm.runInContext(fs.readFileSync('pilot-motion.js','utf8'),context);
vm.runInContext(fs.readFileSync('pilot-renderer.js','utf8'),context);
function checkOutwardSkin(body){
  const bytes=Uint8Array.from(fs.readFileSync('assets/crew/'+body+'.mesh')).buffer;
  const [count,indexCount]=new Uint32Array(bytes,0,2);
  const faces=new Uint16Array(bytes,12,indexCount);
  const standing=new Int16Array(bytes,12+2*indexCount+4*count+10*count*6,count*3);
  context.orientPilotFaces(faces);
  let volume=0,crownUp=0,top=0;
  for(let i=1;i<standing.length;i+=3)top=Math.max(top,standing[i]);
  for(let i=0;i<faces.length;i+=3){
    const [a,b,c]=[3*faces[i],3*faces[i+1],3*faces[i+2]];
    const u=[0,1,2].map(j=>standing[b+j]-standing[a+j]);
    const v=[0,1,2].map(j=>standing[c+j]-standing[a+j]);
    const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    volume+=normal.reduce((sum,n,j)=>sum+n*standing[a+j],0);
    if((standing[a+1]+standing[b+1]+standing[c+1])/3>top*.985)crownUp+=normal[1];
  }
  assert(volume>0 && crownUp>0,body+' skin must face out and its crown must face up');
}
for(const [body,scale] of [['female',165/16115],['male',165/16851]]){
  checkOutwardSkin(body);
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
  console.log(body+' outward-facing skin, walking and three seat contact heights passed');
}
