import {Euler,Matrix4,Quaternion,MathUtils} from 'three';
import {art} from './experience-config';
import type {Face} from './face-service';
export class HeadPose{
 private reference?:Quaternion;private candidate?:Quaternion;private since=0;private area=1;private previous?:Quaternion;
 reset(){this.reference=undefined;this.candidate=undefined;this.previous=undefined;this.since=0}
 update(face:Face,now=performance.now()){
  const rotation=new Quaternion().setFromRotationMatrix(new Matrix4().fromArray(face.matrix).extractRotation(new Matrix4().fromArray(face.matrix))).normalize();
  if(!this.reference){
   if(!this.candidate||this.candidate.angleTo(rotation)>.055){this.candidate=rotation;this.since=now}
   if(now-this.since<750)return undefined;
   this.reference=rotation.clone();this.area=face.area;
  }
  // Reject a discontinuity for one sample, then accept a stable new orientation.
  if(this.previous&&this.previous.angleTo(rotation)>.65){this.previous=rotation;return undefined}this.previous=rotation.clone();
  const relative=this.reference.clone().invert().multiply(rotation);const e=new Euler().setFromQuaternion(relative,'YXZ');
  const limit=(n:number,max:number)=>Math.abs(n)<art.deadzone?0:MathUtils.clamp(n,-max,max);
  // Mirrored camera view: the sculpture turns toward the viewer's visible motion.
  const pose=new Quaternion().setFromEuler(new Euler(limit(e.x,art.pitch),-limit(e.y,art.yaw),-limit(e.z,art.roll),'YXZ'));
  return {pose,proximity:MathUtils.clamp(Math.sqrt(face.area/this.area),.75,1.5)};
 }
}
