// Build the browser GLB from the editable Blender export. Requires the meshoptimizer npm package.
import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
const {MeshoptSimplifier:optimizer}=await import(process.env.MESHOPT_MODULE||'meshoptimizer');
await optimizer.ready;
const source=fs.readFileSync(process.argv[2]),jsonLength=source.readUInt32LE(12);
const doc=JSON.parse(source.subarray(20,20+jsonLength)),bin=source.subarray(28+jsonLength);
const accessors=[],views=[],parts=[];
let length=0,before=0,after=0;
function read(id){
  const a=doc.accessors[id],v=doc.bufferViews[a.bufferView],n=a.type==='VEC3'?3:1;
  const Type={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
  return new Type(bin.buffer,bin.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),a.count*n);
}
function add(array,componentType,type,bounds){
  const pad=(4-length%4)%4;parts.push(Buffer.alloc(pad));length+=pad;
  views.push({buffer:0,byteOffset:length,byteLength:array.byteLength});
  accessors.push({bufferView:views.length-1,componentType,type,count:array.length/(type==='VEC3'?3:1),...bounds});
  parts.push(Buffer.from(array.buffer,array.byteOffset,array.byteLength));length+=array.byteLength;
  return accessors.length-1;
}
for(const mesh of doc.meshes)for(const p of mesh.primitives){
  const pos=read(p.attributes.POSITION),norm=read(p.attributes.NORMAL),original=Uint32Array.from(read(p.indices));
  const name=doc.materials[p.material].name;
  // Preserve rail sections and window reveals to centimetre accuracy; leaves have more tolerance.
  const error=name.startsWith('Leaf ' )?.07:.025;
  const [indices]=optimizer.simplifyWithAttributes(original,pos,3,norm,3,[.012,.012,.012],null,3*Math.floor(original.length*.22/3),error,['Permissive','ErrorAbsolute']);
  const [remap,count]=optimizer.compactMesh(indices),xyz=new Float32Array(3*count),normal=new Float32Array(3*count);
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<remap.length;i++)if(remap[i]<count)for(let j=0;j<3;j++){
    const v=pos[i*3+j];xyz[remap[i]*3+j]=v;normal[remap[i]*3+j]=norm[i*3+j];
    min[j]=Math.min(min[j],v);max[j]=Math.max(max[j],v);
  }
  p.attributes={POSITION:add(xyz,5126,'VEC3',{min,max}),NORMAL:add(normal,5126,'VEC3')};
  p.indices=count>65535?add(indices,5125,'SCALAR'):add(Uint16Array.from(indices),5123,'SCALAR');
  before+=original.length/3;after+=indices.length/3;
}
parts.push(Buffer.alloc((4-length%4)%4));const payload=Buffer.concat(parts);
doc.buffers=[{byteLength:payload.length}];doc.bufferViews=views;doc.accessors=accessors;
const json=Buffer.from(JSON.stringify(doc)),meta=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
const header=Buffer.alloc(20),tail=Buffer.alloc(8);
header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+meta.length+payload.length,8);
header.writeUInt32LE(meta.length,12);header.write('JSON',16);
tail.writeUInt32LE(payload.length);tail.write('BIN\0',4);
fs.writeFileSync(process.argv[3],gzipSync(Buffer.concat([header,meta,tail,payload]),{level:8}));
console.log('Rotunda geometry:',before,'to',after,'triangles');
