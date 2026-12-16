import * as T from './assets/engine/three.mjs';

export async function plantBeds(scene, plants, unitScale=1) {
  const reply=await fetch('assets/interior/deck-botany.glb');
  if(!reply.ok)throw Error('Botanical models could not load');
  const bytes=await reply.arrayBuffer(),header=new DataView(bytes);
  const length=header.getUint32(12,true),start=28+length;
  const gltf=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,length)));
  function read(id){
    const a=gltf.accessors[id],v=gltf.bufferViews[a.bufferView];
    const n={SCALAR:1,VEC3:3,VEC4:4}[a.type],Type={5126:Float32Array,5123:Uint16Array,5121:Uint8Array,5125:Uint32Array}[a.componentType];
    const size=Type.BYTES_PER_ELEMENT,stride=(v.byteStride||n*size)/size;
    const src=new Type(bytes,start+(v.byteOffset||0)+(a.byteOffset||0),1+(a.count-1)*stride+n-1);
    if(a.type==='SCALAR')return Array.from(src);
    const out=new Float32Array(a.count*3),div=a.normalized?(size===1?255:65535):1;
    for(let i=0;i<a.count;i++)for(let j=0;j<3;j++)out[i*3+j]=src[i*stride+j]/div;
    return new T.Float32BufferAttribute(out,3);
  }
  const models=new Map();
  for(const mesh of gltf.meshes){
    const p=mesh.primitives[0],geom=new T.BufferGeometry();
    for(const [target,source] of [['position','POSITION'],['normal','NORMAL'],['color','COLOR_0']])geom.setAttribute(target,read(p.attributes[source]));
    geom.setIndex(read(p.indices));models.set(mesh.name,geom);
  }
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.67,side:T.DoubleSide});
  const groups=new Map(),pairs=[],obj=new T.Object3D();
  for(const plant of plants){
    const key=plant.species+'/'+Math.floor(plant.z/(1200*unitScale))+'/'+Math.sign(plant.x);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(plant);
  }
  for(const list of groups.values()){
    const p=list[0];
    const high=new T.InstancedMesh(models.get(p.species),mat,list.length);
    const low=new T.InstancedMesh(models.get(p.species+' distant'),mat,list.length);
    for(const [i,plant] of list.entries()){
      obj.position.set(plant.x,plant.y,plant.z);obj.rotation.y=plant.angle;obj.scale.setScalar(plant.size);obj.updateMatrix();
      high.setMatrixAt(i,obj.matrix);low.setMatrixAt(i,obj.matrix);
    }
    high.computeBoundingSphere();low.computeBoundingSphere();
    high.visible=false;scene.add(high,low);pairs.push([high,low]);
  }
  return (x,z)=>{
    for(const [high,low] of pairs){
      const c=high.boundingSphere.center,d=Math.hypot(x-c.x,z-c.z);
      high.visible=d<800*unitScale;low.visible=!high.visible&&d<7600*unitScale;
    }
  };
}
