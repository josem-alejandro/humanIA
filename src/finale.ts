import {cameraSession, type Face} from './face-service';
import {HeadPose} from './face-pose';
import {FaceArt} from './face-art';
import {art} from './experience-config';
import * as sculpture from './viewer';
export function initFinale(){
 const section=document.querySelector<HTMLElement>('#de-humano-a-dato')!,stage=section.querySelector<HTMLElement>('.finale-stage')!,host=section.querySelector<HTMLElement>('.finale-model')!;
 const canvas=section.querySelector<HTMLCanvasElement>('.face-canvas')!,drawing=new FaceArt(canvas),pose=new HeadPose();
 const status=section.querySelector<HTMLElement>('.finale-status')!,reflection=section.querySelector<HTMLElement>('.finale-reflection')!,indicator=section.querySelector<HTMLElement>('.camera-indicator')!;
 const start=section.querySelector<HTMLButtonElement>('[data-finale-start]')!,end=section.querySelector<HTMLButtonElement>('[data-finale-end]')!,pause=section.querySelector<HTMLButtonElement>('[data-finale-pause]')!,restart=section.querySelector<HTMLButtonElement>('[data-finale-restart]')!;
 let running=false,pending=false,paused=false,calibrated=false,face:Face|undefined,edges:number[][]=[],lastFace=0,last=0,elapsed=0,frame=0,leased=false,leasePending=false,token=0;
 const setStatus=(text:string)=>{if(status.textContent!==text)status.textContent=text};
 const resize=new ResizeObserver(()=>drawing.resize());resize.observe(stage);drawing.resize();
 function release(){if(leased){sculpture.exitExperience();leased=false}host.style.opacity='0'}
 function stopCamera(){cameraSession.stop();indicator.hidden=true;face=undefined;edges=[];pose.reset()}
 function stop(message='Puedes volver a comenzar cuando quieras.'){
  token++;running=false;pending=false;paused=false;calibrated=false;cancelAnimationFrame(frame);stopCamera();release();drawing.clear();reflection.textContent='';start.disabled=false;end.hidden=true;pause.hidden=true;restart.hidden=false;setStatus(message);stage.classList.remove('is-running');
 }
 function fullscreen(){const on=stage.classList.toggle('experience-fullscreen');document.body.classList.toggle('experience-open',on);section.querySelector('[data-finale-fullscreen]')!.textContent=on?'Salir de pantalla completa':'Pantalla completa';drawing.resize();}
 function leaveFull(){stage.classList.remove('experience-fullscreen');document.body.classList.remove('experience-open');section.querySelector('[data-finale-fullscreen]')!.textContent='Pantalla completa';drawing.resize()}
 async function begin(){
  window.dispatchEvent(new Event('humania-finale-start'));stop();const request=++token;pending=true;start.disabled=true;restart.hidden=true;end.hidden=false;reflection.textContent='';elapsed=0;last=0;stage.classList.add('is-running');stage.scrollIntoView({behavior:'instant',block:'center'});stage.focus({preventScroll:true});setStatus('Preparando la cámara. Mira directamente hacia ella.');
  try{
   const ok=await cameraSession.start(result=>{if(request!==token)return;face=result.face;edges=result.edges;if(face){lastFace=performance.now();if(!calibrated&&pose.update(face)){calibrated=true;setStatus('');}}});
   if(!ok||request!==token)return;pending=false;running=true;indicator.hidden=false;pause.hidden=false;setStatus('Sitúa tu rostro frente a la cámara y mantente un instante en esa posición.');frame=requestAnimationFrame(tick);
  }catch(error){if(request!==token)return;stop(error instanceof Error?error.message:'Puedes continuar directamente hacia la reflexión final.');}
 }
 async function lease(){if(leased||leasePending)return;leasePending=true;const request=token;
  try{await sculpture.enterExperience(host,true);if(request!==token){sculpture.exitExperience();return}leased=true}catch{setStatus('La vista 3D no está disponible. La reflexión continúa.')}finally{leasePending=false}
 }
 function showReflection(){
  const r=elapsed-30;let text='';
  if(r>=art.reflectionBlank&&r<art.reflectionBlank+art.reflectionLine)text='Para ti eres una persona.';
  else if(r>=art.reflectionBlank+art.reflectionLine&&r<art.reflectionBlank+art.reflectionLine*2)text='Para la máquina eres información.';
  else if(r>=art.reflectionBlank+art.reflectionLine*2&&r<art.reflectionBlank+art.reflectionLine*2+7)text='¿Qué queda de nuestra humanidad cuando todo lo que somos puede convertirse en datos?';
  else if(r>=art.reflectionBlank+art.reflectionLine*2+7)text='humanIA';
  if(reflection.textContent!==text){reflection.textContent=text;reflection.classList.toggle('reflection-name',text==='humanIA');}
  if(r>=art.reflectionBlank+art.reflectionLine*2+9){running=false;pause.hidden=true;end.hidden=true;restart.hidden=false;stage.classList.remove('is-running');}
 }
 function tick(now:number){
  if(!running)return;frame=requestAnimationFrame(tick);const delta=last?Math.min((now-last)/1000,.075):0;last=now;
  const missing=elapsed<20&&performance.now()-lastFace>700;
  if(paused||document.hidden)return;
  if(elapsed<25&&(!calibrated||missing)){setStatus(!calibrated?'Mira directamente a la cámara para comenzar.':'Sitúa tu rostro frente a la cámara para continuar.');return}
  elapsed+=delta*(elapsed<30?5/art.phaseSeconds:1);stage.dataset.phase=elapsed<5?'human':elapsed<10?'recognition':elapsed<15?'abstraction':elapsed<20?'dissolution':elapsed<25?'transfer':elapsed<30?'absence':'reflection';stage.dataset.elapsed=elapsed.toFixed(1);
  if(elapsed<25){setStatus('');drawing.draw(elapsed,face,edges,cameraSession.video,sculpture.monitorPoint(stage));}
  if(elapsed>=18&&elapsed<30)void lease();
  if(leased)host.style.opacity=String(elapsed<25?Math.max(0,Math.min(1,(elapsed-20)/3)):Math.max(0,1-(elapsed-25)/5));
  if(elapsed>=25&&cameraSession.active){stopCamera();drawing.clear();}
  if(elapsed>=30){release();drawing.clear();showReflection();}
  if(import.meta.env.DEV&&new URLSearchParams(location.search).has('face-fixture')){const checkpoint=Number(new URLSearchParams(location.search).get('face-stop'));if(checkpoint>0&&elapsed>=checkpoint){paused=true;pause.textContent='Continuar';}}
 }
 start.addEventListener('click',()=>void begin());restart.addEventListener('click',()=>void begin());
 end.addEventListener('click',()=>{stop('La cámara está apagada.');leaveFull()});
 pause.addEventListener('click',()=>{paused=!paused;pause.textContent=paused?'Continuar':'Pausar';pause.setAttribute('aria-pressed',String(paused));setStatus(paused?(cameraSession.active?'En pausa. La cámara sigue activa hasta que finalices.':'En pausa. La cámara está apagada.'):'')});
 section.querySelector('[data-reflection]')!.addEventListener('click',()=>{window.dispatchEvent(new Event('humania-finale-start'));stop();elapsed=30;running=true;calibrated=true;last=0;restart.hidden=true;end.hidden=false;pause.hidden=false;stage.scrollIntoView({behavior:'instant',block:'center'});stage.focus({preventScroll:true});frame=requestAnimationFrame(tick)});
 section.querySelector('[data-finale-fullscreen]')!.addEventListener('click',fullscreen);
 const observer=new IntersectionObserver(([entry])=>{if(!entry.isIntersecting&&(running||pending)&&!stage.classList.contains('experience-fullscreen'))stop('La cámara está apagada. Puedes volver a comenzar.');},{threshold:.05});observer.observe(stage);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&(running||pending)){stop('La cámara se apagó al salir de la página. Puedes volver a comenzar.');leaveFull()}});
 window.addEventListener('pagehide',()=>{stop();leaveFull()});window.addEventListener('keydown',e=>{if(e.key==='Escape'){stop();leaveFull()}});
 section.querySelector('a[href="#inicio"]')!.addEventListener('click',()=>{stop();leaveFull()});
}
