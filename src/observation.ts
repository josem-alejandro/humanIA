import {Quaternion,Euler} from 'three';
import {cameraSession} from './face-service';
import {HeadPose} from './face-pose';
import * as sculpture from './viewer';
export function initObservation(){
 const section=document.querySelector<HTMLElement>('#mirada')!,stage=section.querySelector<HTMLElement>('.observation-stage')!,host=section.querySelector<HTMLElement>('.observation-model')!;
 const status=section.querySelector<HTMLElement>('[data-observation-status]')!,start=section.querySelector<HTMLButtonElement>('[data-observe]')!,end=section.querySelector<HTMLButtonElement>('[data-end-observe]')!,preview=section.querySelector<HTMLButtonElement>('[data-preview]')!,calibrate=section.querySelector<HTMLButtonElement>('[data-recalibrate]')!;
 const pose=new HeadPose();let running=false,manual=false,pending=false,lastFace=0,lostTimer=0;
 const setStatus=(text:string)=>{if(status.textContent!==text)status.textContent=text};
 function stop(message='¿Quién observa a quién?'){
  running=false;pending=false;manual=false;clearInterval(lostTimer);cameraSession.stop();pose.reset();sculpture.exitExperience();stage.classList.remove('observing','camera-preview');start.hidden=false;end.hidden=true;preview.hidden=true;preview.textContent='Ver mi cámara';preview.setAttribute('aria-pressed','false');calibrate.hidden=true;stage.querySelector('.camera-preview-host')!.replaceChildren();setStatus(message);
 }
 async function begin(useCamera=true){
  stop('Preparando la obra…');pending=true;start.disabled=true;
  try{
   await sculpture.enterExperience(host);if(!pending){sculpture.exitExperience();return}stage.classList.add('observing');running=true;end.hidden=false;
   if(!useCamera){manual=true;setStatus('Mueve el cursor o arrastra sobre la obra.');start.hidden=true;return}
   setStatus('Permite la cámara. Después, mira directamente a la obra.');
   const ok=await cameraSession.start(({face})=>{
    if(!running)return;
    if(!face)return;lastFace=performance.now();const result=pose.update(face);
    if(result){sculpture.followFace(result.pose,result.proximity);setStatus('La obra sigue tu mirada.')}else setStatus('Mira directamente a la obra. Mantente un instante en esa posición.');
   });
   if(!ok||!running)return;
   stage.querySelector('.camera-preview-host')!.append(cameraSession.video);preview.hidden=false;calibrate.hidden=false;start.hidden=true;
   setStatus('Buscando tu presencia. Mira directamente a la obra.');
   lostTimer=window.setInterval(()=>{if(running&&performance.now()-lastFace>800){sculpture.followFace(new Quaternion());setStatus('Buscando tu presencia. Sitúate frente a la cámara.')}},350);
  }catch(error){stop(error instanceof Error?error.message:'Puedes explorar con los controles manuales.')}finally{start.disabled=false;pending=false}
 }
 start.addEventListener('click',()=>void begin());end.addEventListener('click',()=>stop());
 section.querySelector('[data-manual-observe]')!.addEventListener('click',()=>void begin(false));
 calibrate.addEventListener('click',()=>{pose.reset();setStatus('Mira directamente a la obra para establecer una nueva referencia.');});
 preview.addEventListener('click',()=>{const on=stage.classList.toggle('camera-preview');preview.setAttribute('aria-pressed',String(on));preview.textContent=on?'Ocultar mi cámara':'Ver mi cámara'});
 const full=section.querySelector<HTMLButtonElement>('[data-observation-fullscreen]')!;
 full.addEventListener('click',()=>{const on=stage.classList.toggle('experience-fullscreen');document.body.classList.toggle('experience-open',on);full.textContent=on?'Salir de pantalla completa':'Pantalla completa';window.dispatchEvent(new Event('resize'))});
 const leaveFull=()=>{stage.classList.remove('experience-fullscreen');document.body.classList.remove('experience-open');full.textContent='Pantalla completa'};
 let dragging=false;
 stage.addEventListener('pointerdown',event=>{if(!manual||(event.target as HTMLElement).closest('button'))return;dragging=true;stage.setPointerCapture(event.pointerId)});
 stage.addEventListener('pointerup',()=>dragging=false);
 stage.addEventListener('pointermove',event=>{if(!manual||(event.pointerType!=='mouse'&&!dragging))return;const r=stage.getBoundingClientRect();sculpture.followFace(new Quaternion().setFromEuler(new Euler((event.clientY-r.top-r.height/2)/r.height*.4,(event.clientX-r.left-r.width/2)/r.width*.8,0)));});
 const observer=new IntersectionObserver(([entry])=>{if(!entry.isIntersecting&&(running||pending)&&!stage.classList.contains('experience-fullscreen'))stop('La cámara está apagada. Puedes volver a comenzar.');},{threshold:.05});observer.observe(stage);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&(running||pending)){stop('La cámara está apagada. Puedes volver a comenzar.');leaveFull()}});
 window.addEventListener('pagehide',()=>{stop();leaveFull()});window.addEventListener('keydown',e=>{if(e.key==='Escape'){leaveFull();if(running||pending)stop()}});
 window.addEventListener('humania-finale-start',()=>{stop('¿Quién observa a quién?');leaveFull()});
}
