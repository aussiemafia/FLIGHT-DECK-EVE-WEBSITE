import * as T from './assets/engine/three.mjs';

// Each shoe owns its world-space contact until toe-off. The swing interpolates
// to the next contact while the knee follows a two-link inverse-kinematics solve.
export function legSolver(){
  const contacts=[{},{}],q=new T.Object3D().quaternion;
  const v=()=>new T.Vector3(),hip=v(),knee=v(),ankle=v(),target=v(),bend=v(),dir=v(),newKnee=v(),oldAxis=v(),newAxis=v(),mid=v(),delta=v();
  const stride=78,stance=.59;
  return (bones, motion)=>{
    const turn=motion.heading,s=Math.sin(turn),c=Math.cos(turn);
    for(let leg=0;leg<2;leg++){
      const side=leg?1:-1, i=leg?8:2, state=contacts[leg], phase=(motion.phase/(2*Math.PI)+leg*.5)%1;
      const x=motion.x+side*16.8*c,z=motion.z+side*16.8*s;
      const ahead=(stance*.5-phase)*stride;
      if(state.x===undefined){
        state.x=x+s*ahead;state.z=z-c*ahead;state.swing=false;
      }
      let lift=0;
      if(phase>=stance){
        const u=(phase-stance)/(1-stance);
        if(!state.swing){state.fromX=state.x;state.fromZ=state.z;state.swing=true}
        const land=(1-phase+stance*.5)*stride;
        const smooth=u*u*(3-2*u);
        state.x=state.fromX+(x+s*land-state.fromX)*smooth;
        state.z=state.fromZ+(z-c*land-state.fromZ)*smooth;
        lift=13*Math.sin(Math.PI*u)**2;
      }else if(state.swing){state.swing=false}
      const dx=state.x-motion.x,dz=state.z-motion.z;
      target.set(dx*c+dz*s,7.66+lift,-dx*s+dz*c);
      hip.copy(bones[i].position);knee.copy(bones[i+2].position);ankle.copy(bones[i+3].position);
      dir.subVectors(target,hip);const distance=Math.max(1,dir.length());dir.multiplyScalar(1/distance);
      const upper=hip.distanceTo(knee),lower=knee.distanceTo(ankle);
      const along=Math.min(upper,(upper*upper-lower*lower+distance*distance)/(2*distance));
      bend.set(0,0,-1).addScaledVector(dir,dir.z).normalize();
      newKnee.copy(hip).addScaledVector(dir,along).addScaledVector(bend,Math.sqrt(Math.max(0,upper*upper-along*along)));
      oldAxis.subVectors(knee,hip).normalize();newAxis.subVectors(newKnee,hip).normalize();
      q.setFromUnitVectors(oldAxis,newAxis);mid.copy(bones[i+1].position).sub(hip).applyQuaternion(q).add(hip);
      bones[i].quaternion.premultiply(q);bones[i+1].position.copy(mid);bones[i+1].quaternion.premultiply(q);
      oldAxis.subVectors(ankle,knee).normalize();newAxis.subVectors(target,newKnee).normalize();
      q.setFromUnitVectors(oldAxis,newAxis);bones[i+2].quaternion.premultiply(q);bones[i+2].position.copy(newKnee);
      delta.subVectors(target,ankle);bones[i+3].position.copy(target);bones[i+4].position.add(delta);
      for(const b of [bones[i+3],bones[i+4]])b.rotation.set(0,0,0);
    }
  };
}
