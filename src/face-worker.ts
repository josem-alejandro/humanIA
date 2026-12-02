/// <reference lib="webworker" />
import {FaceLandmarker,FilesetResolver} from '@mediapipe/tasks-vision';
let task:FaceLandmarker|undefined;
self.onmessage=async(event:MessageEvent)=>{
 const message=event.data;
 try{
  if(message.type==='init'){
   const files=await FilesetResolver.forVisionTasks(message.wasm);
   const options={baseOptions:{modelAssetPath:message.model,delegate:'GPU' as 'GPU'|'CPU'},runningMode:'VIDEO' as const,numFaces:2,outputFacialTransformationMatrixes:true,outputFaceBlendshapes:false,minFaceDetectionConfidence:.6,minTrackingConfidence:.6};
   try{task=await FaceLandmarker.createFromOptions(files,options)}catch{options.baseOptions.delegate='CPU';task=await FaceLandmarker.createFromOptions(files,options)}
   self.postMessage({type:'ready',edges:FaceLandmarker.FACE_LANDMARKS_TESSELATION.map(e=>[e.start,e.end])});
  }
  if(message.type==='frame'&&task){
   const start=performance.now();let result;
   try{result=task.detectForVideo(message.bitmap,message.time)}finally{message.bitmap.close()}
   const faces=result.faceLandmarks.map((points,i)=>({points:points.map(p=>[p.x,p.y,p.z]),matrix:result.facialTransformationMatrixes[i]?.data}));
   self.postMessage({type:'result',faces,cost:performance.now()-start});
  }
  if(message.type==='stop'){task?.close();task=undefined;self.close()}
 }catch{if(message.bitmap)try{message.bitmap.close()}catch{};self.postMessage({type:'error'})}
};
