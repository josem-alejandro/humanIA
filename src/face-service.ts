import {art} from './experience-config';
export type Face={points:number[][];matrix:number[];area:number};
export type Detection={face?:Face;edges:number[][]};
/** One volatile camera session. No image, landmark or pose leaves this browser. */
export class FaceSession{
 readonly video=document.createElement('video');
 private stream?:MediaStream;private worker?:Worker;private task?:import('@mediapipe/tasks-vision').FaceLandmarker;
 private frame=0;private busy=false;private last=0;private lastVideo=-1;private interval=1000/art.detectionHz;private generation=0;
 private edges:number[][]=[];private previous?:number[];private onResult:(d:Detection)=>void=()=>{};
 constructor(){this.video.muted=true;this.video.playsInline=true;this.video.setAttribute('aria-label','Vista local de tu cámara');}
 get active(){return !!this.stream?.getVideoTracks().some(track=>track.readyState==='live')}
 async start(callback:(d:Detection)=>void){
  this.stop();const token=this.generation;this.onResult=callback;
  if(!navigator.mediaDevices?.getUserMedia)throw Error('Tu navegador no ofrece acceso a la cámara. Puedes continuar sin ella.');
  try{
   const stream=import.meta.env.DEV&&new URLSearchParams(location.search).has('face-fixture')?await (await import('./face-fixture')).fixtureStream():await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:24,max:30}}});
   if(token!==this.generation){stream.getTracks().forEach(t=>t.stop());return false}
   this.stream=stream;this.video.srcObject=stream;await this.video.play();if(token!==this.generation)return false;
   const base=new URL(import.meta.env.BASE_URL,location.origin);const wasm=new URL('vision/wasm',base).href,model=new URL('models/face_landmarker.task',base).href;
   try{
    if(!('OffscreenCanvas' in window)||!('createImageBitmap' in window))throw Error('fallback');
    const worker=new Worker(new URL('./face-worker.ts',import.meta.url),{type:'module'});this.worker=worker;
    await new Promise<void>((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('Worker timeout')),18000);worker.onerror=()=>{clearTimeout(timeout);reject(Error('Worker unavailable'))};worker.onmessage=e=>{if(e.data.type==='ready'){clearTimeout(timeout);this.edges=e.data.edges;resolve()}else if(e.data.type==='error'){clearTimeout(timeout);reject(Error('Worker initialization failed'))}};worker.postMessage({type:'init',wasm,model})});
    worker.onmessage=e=>{if(token!==this.generation)return;this.busy=false;if(e.data.type==='result'){this.interval=Math.max(1000/art.detectionHz,Math.min(180,e.data.cost*1.6));this.deliver(e.data.faces)}else this.onResult({edges:this.edges})};
   }catch{
    if(token!==this.generation)return false;
    this.worker?.terminate();this.worker=undefined;
    const {FaceLandmarker,FilesetResolver}=await import('@mediapipe/tasks-vision');const files=await FilesetResolver.forVisionTasks(wasm);
    const task=await FaceLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:model,delegate:'CPU'},runningMode:'VIDEO',numFaces:2,outputFacialTransformationMatrixes:true,minTrackingConfidence:.6});
    if(token!==this.generation){task.close();return false}this.task=task;
    this.edges=FaceLandmarker.FACE_LANDMARKS_TESSELATION.map(e=>[e.start,e.end]);this.interval=100;
   }
   if(token!==this.generation)return false;this.tick();return true;
  }catch(error){if(token!==this.generation)return false;this.stop();if(error instanceof DOMException){if(error.name==='NotAllowedError')throw Error('La cámara no está permitida. Puedes seguir sin activarla.');if(error.name==='NotFoundError')throw Error('No encontramos una cámara disponible.');}throw Error('No pudimos preparar la cámara. Puedes continuar sin ella.');}
 }
 private deliver(faces:{points:number[][];matrix:number[]}[]){
  const candidates=faces.filter(f=>f.matrix?.length===16).map(f=>{const xs=f.points.map(p=>p[0]),ys=f.points.map(p=>p[1]);return {...f,area:(Math.max(...xs)-Math.min(...xs))*(Math.max(...ys)-Math.min(...ys))}});
  candidates.sort((a,b)=>this.previous?this.distance(a.points[1],this.previous)-this.distance(b.points[1],this.previous):b.area-a.area);
  const face=candidates[0];if(face)this.previous=face.points[1];this.onResult({face,edges:this.edges});
 }
 private distance(a:number[],b:number[]){return Math.hypot(a[0]-b[0],a[1]-b[1])}
 private tick=async()=>{
  this.frame=requestAnimationFrame(this.tick);const now=performance.now();if(!this.active||document.hidden||this.busy||now-this.last<this.interval||this.lastVideo===this.video.currentTime)return;
  this.last=now;this.lastVideo=this.video.currentTime;this.busy=true;
  try{if(this.worker){const bitmap=await createImageBitmap(this.video);if(!this.worker){bitmap.close();return}this.worker.postMessage({type:'frame',bitmap,time:now},[bitmap]);}
   else if(this.task){const result=this.task.detectForVideo(this.video,now);this.deliver(result.faceLandmarks.map((points,i)=>({points:points.map(p=>[p.x,p.y,p.z]),matrix:result.facialTransformationMatrixes[i]?.data})));this.busy=false}
  }catch{this.busy=false;this.onResult({edges:this.edges})}
 };
 stop(){this.generation++;cancelAnimationFrame(this.frame);this.stream?.getTracks().forEach(t=>t.stop());this.stream=undefined;this.video.pause();this.video.srcObject=null;this.worker?.terminate();this.worker=undefined;this.task?.close();this.task=undefined;this.previous=undefined;this.edges=[];this.busy=false;this.last=0;this.lastVideo=-1;this.onResult=()=>{};}
}
export const cameraSession=new FaceSession();
