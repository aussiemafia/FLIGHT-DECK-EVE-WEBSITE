// Subtract the level entry aisle from the pavilion mesh. Split intersecting
// triangles at each reveal so the adjacent balcony and cladding stay intact.
export function cutPassage(geometry,T){
 const pos=geometry.attributes.position,n=geometry.attributes.normal;
 const xyz=Array.from(pos.array),normals=Array.from(n.array),out=[];
 const planes=[[0,1,2.12],[0,-1,2.12],[1,1,3.04],[1,-1,-.018],[2,1,36.6],[2,-1,-18.1]];
 function split(poly,axis,sign,bound){
   const inside=[],outside=[];
   for(let i=0;i<poly.length;i++){
     const a=poly[i],b=poly[(i+1)%poly.length],da=xyz[3*a+axis]*sign-bound,db=xyz[3*b+axis]*sign-bound;
     (da<=0?inside:outside).push(a);
     if((da<0&&db>0)||(da>0&&db<0)){
       const t=da/(da-db),index=xyz.length/3;
       for(const values of [xyz,normals])for(let k=0;k<3;k++)values.push(values[3*a+k]+t*(values[3*b+k]-values[3*a+k]));
       inside.push(index);outside.push(index);
     }else if(da===0)outside.push(a);
   }
   return [inside,outside];
 }
 function emit(poly){for(let i=1;i+1<poly.length;i++)out.push(poly[0],poly[i],poly[i+1])}
 const idx=geometry.index.array;
 for(let i=0;i<idx.length;i+=3){
   const a=idx[i],b=idx[i+1],c=idx[i+2];
   if(planes.some(([k,s,d])=>xyz[3*a+k]*s>=d&&xyz[3*b+k]*s>=d&&xyz[3*c+k]*s>=d)){out.push(a,b,c);continue}
   let poly=[a,b,c];for(const [axis,sign,bound] of planes){
     if(poly.length<3)break;
     const [inside,outside]=split(poly,axis,sign,bound);emit(outside);poly=inside;
   }
 }
 geometry.setIndex(out);geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
}
