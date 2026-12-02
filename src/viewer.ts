import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import {art} from './experience-config';
import { Interpretation } from './interpretation';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const host=document.querySelector<HTMLElement>('#canvas-host')!;
const root=document.querySelector<HTMLElement>('#viewer')!;
let renderHost=host,experienceOwner:HTMLElement|undefined;
let savedView:{position:THREE.Vector3,target:THREE.Vector3,auto:boolean,view:string,aspect:number}|undefined;
const desiredPose=new THREE.Quaternion();let desiredProximity=1;

const $=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const scene=new THREE.Scene();
const interpretation=new Interpretation();
const camera=new THREE.PerspectiveCamera(35,1,.01,100);
const renderer=new THREE.WebGLRenderer({antialias:devicePixelRatio<2,alpha:true,preserveDrawingBuffer:new URLSearchParams(location.search).has('capture'),powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=.8;
renderer.setClearColor(0,0);
renderer.domElement.setAttribute('aria-hidden','true');
host.append(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement);
controls.enableDamping=true;controls.dampingFactor=.075;controls.enablePan=false;
controls.minPolarAngle=.18;controls.maxPolarAngle=Math.PI*.91;controls.autoRotateSpeed=1.1;
controls.zoomSpeed=.8;
const environment=new RoomEnvironment();
const pmrem=new THREE.PMREMGenerator(renderer);const environmentMap=pmrem.fromScene(environment,.04);
scene.environment=environmentMap.texture;scene.environmentIntensity=.55;environment.dispose();pmrem.dispose();
scene.add(new THREE.HemisphereLight(0xffffff,0x706a60,1.0));
const key=new THREE.DirectionalLight(0xfff4e5,2.2);key.position.set(-3,4,5);scene.add(key);
const fill=new THREE.DirectionalLight(0xe5ecff,1.3);fill.position.set(4,2,-1);scene.add(fill);
const rim=new THREE.DirectionalLight(0xffffff,2);rim.position.set(0,3,-4);scene.add(rim);
let model:THREE.Group|undefined, bounds=new THREE.Box3(),center=new THREE.Vector3(),size=new THREE.Vector3(),radius=1,fitDistance=4;
let currentView='general';
let active=true,loaded=false,frame=0,lastTime=0,destroyed=false;
let explicitRotation:boolean|undefined;
let turned=false;
const speedInput=$<HTMLInputElement>('#rotation-speed');
const meaningInput=$<HTMLInputElement>('#meaning-input');
const meaningForm=$<HTMLFormElement>('#participation');
const stage=$('.viewer-stage');

let cameraMove:{position:THREE.Vector3,target:THREE.Vector3}|undefined;
let sensorActive=false,sensorReference:THREE.Quaternion|undefined,sensorReading:THREE.Quaternion|undefined,sensorOffset=new THREE.Vector3(),sensorTarget=new THREE.Vector3(),sensorDistance=1,sensorTimer:number|undefined;
let messageTimer:number|undefined;
function say(message:string){$('.viewer-message').textContent=message;clearTimeout(messageTimer);if(message)messageTimer=window.setTimeout(()=>$('.viewer-message').textContent='',6500)}
function resize(){const width=renderHost.clientWidth,height=renderHost.clientHeight;if(width<1||height<1)return;camera.aspect=width/height;camera.updateProjectionMatrix();renderer.setSize(width,height,false);if(loaded&&!sensorActive&&!cameraMove)setView(currentView,true);if(loaded&&!root.classList.contains('expanded')&&!sensorActive)controls.maxDistance=Math.max(fitDistance*3,8)}
const observer=new ResizeObserver(resize);observer.observe(host);resize();
function calculateFit(){const v=THREE.MathUtils.degToRad(camera.fov),h=2*Math.atan(Math.tan(v/2)*camera.aspect);const dir=new THREE.Vector3(.95,.18,1.4).normalize(),right=new THREE.Vector3(dir.z,0,-dir.x).normalize(),up=new THREE.Vector3().crossVectors(dir,right).normalize();fitDistance=0;for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){const point=new THREE.Vector3(size.x*x/2,size.y*y/2,size.z*z/2);fitDistance=Math.max(fitDistance,Math.abs(point.dot(right))/Math.tan(h/2)+point.dot(dir),Math.abs(point.dot(up))/Math.tan(v/2)+point.dot(dir));}fitDistance*=1.12;controls.minDistance=radius*1.35;controls.maxDistance=fitDistance*3;camera.near=radius/100;camera.far=radius*100;camera.updateProjectionMatrix()}
export function setView(name='general',instant=false){if(!loaded)return;currentView=name;stopSensors(false);calculateFit();let direction=new THREE.Vector3(.95,.18,1.4),target=center.clone(),distance=fitDistance;
if(name==='profile')direction.set(1,.1,.05);
if(name==='back')direction.set(-.3,.15,-1);
if(name==='top')direction.set(.2,1.7,.5);
if(name==='screen'){direction.set(-.8,.08,-1);distance=radius*1.3;target.fromArray(art.monitor);controls.minDistance=radius*.5;}
if(name==='detail'){direction.set(.7,.2,1);distance=fitDistance*.48;target.y+=size.y*.22;}
const position=direction.normalize().multiplyScalar(distance).add(target);
if(instant||reduced.matches){camera.position.copy(position);controls.target.copy(target);controls.update();}else cameraMove={position,target};
if(!instant){controls.autoRotate=false;syncAuto();}
$('#view-label').textContent=({general:'Perspectiva general',profile:'El cuerpo · Perfil',back:'La otra cara',top:'Vista superior',detail:'La relación · Detalle',screen:'Tu respuesta en la pantalla'} as Record<string,string>)[name]||'Perspectiva general';
}
async function load(){if(loaded||model)return;$('#retry').hidden=true;const progress=$<HTMLProgressElement>('progress');progress.removeAttribute('value');
try{const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);const gltf=await loader.loadAsync(`${import.meta.env.BASE_URL}models/humania.glb`,e=>{if(e.total){progress.value=e.loaded/e.total*100;$('#load-detail').textContent=`${Math.round(progress.value)} % descargado`;}else $('#load-detail').textContent=`${(e.loaded/1e6).toFixed(1)} MB descargados`;});
if(destroyed)return;
model=gltf.scene;scene.add(model);bounds.setFromObject(model);bounds.getCenter(center);bounds.getSize(size);bounds.getBoundingSphere(new THREE.Sphere()).radius;radius=size.length()/2;
// Preserve source mesh, normals, geometry, scale and PBR materials.
const shadowCanvas=document.createElement('canvas');shadowCanvas.width=128;shadowCanvas.height=128;const ctx=shadowCanvas.getContext('2d')!;const g=ctx.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(0,0,0,.28)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
const shadow=new THREE.Mesh(new THREE.PlaneGeometry(size.x*2.6,size.z*1.6),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.set(center.x,bounds.min.y-.002,center.z);scene.add(shadow);
loaded=true;root.classList.add('ready');speedInput.disabled=false;meaningInput.disabled=false;$<HTMLButtonElement>('#meaning-send').disabled=false;meaningInput.placeholder='Tu respuesta. Pulsa Enter.';setView(new URLSearchParams(location.search).get('capture')||'general',true);controls.autoRotate=(explicitRotation??!reduced.matches)&&!new URLSearchParams(location.search).has('capture');syncAuto();
}catch(error){console.error('No se pudo cargar humanIA',error);$('#load-detail').textContent='No pudimos cargar la escultura. Revisa tu conexión y vuelve a intentar.';$('#retry').hidden=false;}}
$('#retry').addEventListener('click',()=>void load());
const visibility=new IntersectionObserver(([entry])=>{active=entry.isIntersecting||root.classList.contains('expanded');},{rootMargin:'150px'});visibility.observe(root);
document.addEventListener('visibilitychange',()=>{if(document.hidden)lastTime=0});
function animate(now:number){if(destroyed)return;frame=requestAnimationFrame(animate);if(document.hidden||(!active&&!experienceOwner&&!root.classList.contains('expanded')))return;const delta=lastTime?Math.min((now-lastTime)/1000,.05):.016;lastTime=now;
if(cameraMove){camera.position.lerp(cameraMove.position,reduced.matches?1:.085);controls.target.lerp(cameraMove.target,reduced.matches?1:.085);if(camera.position.distanceTo(cameraMove.position)<.001)cameraMove=undefined;}
if(sensorActive&&sensorReference&&sensorReading){const relative=sensorReference.clone().invert().multiply(sensorReading);const desired=sensorOffset.clone().applyQuaternion(relative);const spherical=new THREE.Spherical().setFromVector3(desired);const base=new THREE.Spherical().setFromVector3(sensorOffset);const angle=THREE.MathUtils.euclideanModulo(spherical.theta-base.theta+Math.PI,Math.PI*2)-Math.PI;spherical.theta=base.theta+THREE.MathUtils.clamp(angle,-1.15,1.15);spherical.phi=THREE.MathUtils.clamp(spherical.phi,.25,Math.PI-.3);spherical.radius=sensorDistance;const pos=new THREE.Vector3().setFromSpherical(spherical).add(sensorTarget);camera.position.lerp(pos,1-Math.exp(-delta*7));controls.target.copy(sensorTarget);camera.lookAt(sensorTarget);}
if(experienceOwner&&model){model.quaternion.slerp(desiredPose,1-Math.exp(-delta/art.smoothingSeconds));model.position.copy(center).sub(center.clone().applyQuaternion(model.quaternion));key.intensity=THREE.MathUtils.lerp(key.intensity,2.2*desiredProximity,1-Math.exp(-delta*4));}
controls.update(delta);renderer.render(scene,camera);}
frame=requestAnimationFrame(animate);
controls.addEventListener('start',()=>{cameraMove=undefined});
function syncAuto(){const button=$<HTMLButtonElement>('[data-action="auto"]');const on=controls.autoRotate;button.setAttribute('aria-pressed',String(on));button.setAttribute('aria-label',on?'Pausar giro automático':'Activar giro automático');button.title=on?'Pausar giro automático':'Activar giro automático';const svg=button.querySelector('svg');if(svg)svg.innerHTML=on?'<path d="M8 5v14M16 5v14"/>':'<path d="m9 5 10 7-10 7Z"/>';}

function zoom(factor:number){if(!loaded)return;const offset=camera.position.clone().sub(controls.target);offset.setLength(THREE.MathUtils.clamp(offset.length()*factor,controls.minDistance,controls.maxDistance));camera.position.copy(controls.target).add(offset);if(sensorActive)sensorDistance=offset.length();controls.update()}
function themeColor(){return document.documentElement.dataset.theme==='dark'?'#151514':'#faf9f6'}
function paint(color:string,persist=true,followTheme=false){root.style.setProperty('--viewer-bg',followTheme?'transparent':color);root.style.setProperty('--viewer-surface',color);const c=new THREE.Color(color);const luminance=.2126*c.r+.7152*c.g+.0722*c.b;const dark=luminance<.179;root.style.setProperty('--viewer-fg',dark?'#f4f2ed':'#141414');root.style.setProperty('--viewer-panel',color+'ed');$<HTMLInputElement>('#custom-color').value=color;
root.querySelectorAll<HTMLButtonElement>('.swatches button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.color===color)));
if(persist)try{localStorage.setItem('humania-background',color)}catch{/* Storage may be blocked. */}}
const colors=[['Carbón','#141414'],['Blanco','#ffffff'],['Papel','#f4f2ed'],['Gris','#8b8b88'],['Beige','#d5c9b6'],['Azul profundo','#172936'],['Rojo profundo','#632727']];
for(const [name,color] of colors){const b=document.createElement('button');b.title=name;b.setAttribute('aria-label',`Fondo ${name.toLowerCase()}`);b.dataset.color=color;b.style.background=color;b.addEventListener('click',()=>paint(color));$('.swatches').append(b)}
paint(themeColor(),false,true);
window.addEventListener('humania-theme',()=>paint(themeColor(),false,true));
$<HTMLInputElement>('#custom-color').addEventListener('input',e=>paint((e.target as HTMLInputElement).value));
const tutorial=$<HTMLDialogElement>('#tutorial');let tutorialSeen=false;try{tutorialSeen=sessionStorage.getItem('humania-tutorial')==='seen'}catch{/* No persistence. */}
let focusBefore:HTMLElement|null=null;
function openHelp(){focusBefore=document.activeElement as HTMLElement;tutorial.showModal()}
function closeHelp(){tutorial.close();tutorialSeen=true;try{sessionStorage.setItem('humania-tutorial','seen')}catch{/* No persistence. */}focusBefore?.focus()}
tutorial.addEventListener('cancel',e=>{e.preventDefault();closeHelp()});
export async function fullscreen(withTutorial=false){await loadIfNeeded();if(root.classList.contains('expanded')||document.fullscreenElement===root)return;root.classList.add('expanded');document.body.classList.add('expanded');active=true;
const request=root.requestFullscreen;if(request&&!(import.meta.env.DEV&&new URLSearchParams(location.search).has('css-fullscreen')))try{await request.call(root)}catch{/* Safari and embedded browsers use the CSS fallback. */}
$<HTMLButtonElement>('[data-action="exit"]').hidden=false;$<HTMLButtonElement>('[data-action="orientation"]').hidden=!(matchMedia('(pointer:coarse)').matches||innerWidth<950);syncOrientation();$<HTMLButtonElement>('[data-action="fullscreen"]').hidden=true;
resize();if(loaded&&!sensorActive)setView('general',true);
if(withTutorial||(!tutorialSeen&&matchMedia('(pointer:coarse)').matches&&'DeviceOrientationEvent' in window))openHelp();resize();}
async function leaveFullscreen(){if(document.fullscreenElement)try{await document.exitFullscreen()}catch{/* CSS fallback. */}root.classList.remove('expanded');root.classList.remove('turned');turned=false;try{screen.orientation?.unlock()}catch{};$<HTMLButtonElement>('[data-action="orientation"]').hidden=true;document.body.classList.remove('expanded');stopSensors();$<HTMLButtonElement>('[data-action="exit"]').hidden=true;$<HTMLButtonElement>('[data-action="fullscreen"]').hidden=false;resize();root.focus()}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&root.classList.contains('expanded'))void leaveFullscreen()});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&root.classList.contains('expanded')&&!tutorial.open)void leaveFullscreen()});
function sensorQuaternion(event:DeviceOrientationEvent){if(event.alpha===null||event.beta===null||event.gamma===null)return undefined;const d=THREE.MathUtils.degToRad;const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(d(event.beta),d(event.alpha),-d(event.gamma),'YXZ'));q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-Math.PI/2));const angle=(screen.orientation?.angle??(window as unknown as {orientation?:number}).orientation??0)+(turned?90:0);q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),-d(angle)));return q}
function orientation(event:DeviceOrientationEvent){const q=sensorQuaternion(event);if(!q)return;sensorReading=q;if(!sensorReference){sensorReference=q.clone();clearTimeout(sensorTimer);say('Movimiento activado. Inclina suavemente tu dispositivo.')}}
async function startSensors(){if(!loaded){say('Espera a que la escultura termine de cargar.');return}const api=(window as unknown as {DeviceOrientationEvent?:typeof DeviceOrientationEvent&{requestPermission?:()=>Promise<string>}}).DeviceOrientationEvent;
if(!isSecureContext||!api){closeHelp();say('Este dispositivo no ofrece sensores de movimiento. Puedes explorar arrastrando.');return}
try{if(api.requestPermission&&await api.requestPermission()!=='granted'){closeHelp();say('No se concedió acceso al movimiento. Puedes seguir con los controles manuales.');return}}
catch{closeHelp();say('No pudimos activar los sensores. Continúa con los controles manuales.');return}
closeHelp();cameraMove=undefined;controls.autoRotate=false;syncAuto();sensorActive=true;sensorReference=undefined;sensorReading=undefined;sensorTarget.copy(controls.target);sensorOffset.copy(camera.position).sub(controls.target);sensorDistance=sensorOffset.length();controls.enableRotate=false;window.addEventListener('deviceorientation',orientation);$('[data-action="motion"]').setAttribute('aria-pressed','true');$<HTMLButtonElement>('[data-action="calibrate"]').hidden=false;$('#mode-label').textContent='Movimiento activado · Pellizca para acercarte';say('Buscando sensores. Mantén el dispositivo en una posición cómoda.');sensorTimer=window.setTimeout(()=>{if(!sensorReference){stopSensors(false);say('No recibimos datos de movimiento. Los controles manuales siguen disponibles.')}},3500)}
function stopSensors(notify=true){if(!sensorActive)return;clearTimeout(sensorTimer);sensorActive=false;sensorReference=undefined;sensorReading=undefined;controls.enableRotate=true;window.removeEventListener('deviceorientation',orientation);$('[data-action="motion"]').setAttribute('aria-pressed','false');$<HTMLButtonElement>('[data-action="calibrate"]').hidden=true;$('#mode-label').textContent='Arrastra para girar · Pellizca para acercarte';if(notify)say('Controles manuales activados.')}
function calibrate(){if(!sensorActive)return;sensorReference=undefined;sensorReading=undefined;sensorOffset.copy(camera.position).sub(controls.target);sensorTarget.copy(controls.target);sensorDistance=sensorOffset.length();say('Referencia restablecida. Mantén el teléfono frente a ti.')}
screen.orientation?.addEventListener('change',calibrate);window.addEventListener('orientationchange',calibrate);
root.addEventListener('click',e=>{const button=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-action]');if(!button)return;const action=button.dataset.action;
switch(action){case 'palette':{const panel=$('#palette');panel.hidden=!panel.hidden;button.setAttribute('aria-expanded',String(!panel.hidden));break}case 'default-bg':paint(themeColor(),false,true);break;case 'reset':setView();break;case 'auto':if(sensorActive)stopSensors(false);if(Number(speedInput.value)===0){speedInput.value='1';updateSpeed(false)}controls.autoRotate=!controls.autoRotate;explicitRotation=controls.autoRotate;syncAuto();break;case 'zoom-in':zoom(.85);break;case 'zoom-out':zoom(1.18);break;case 'help':openHelp();break;case 'close-help':closeHelp();break;case 'start-motion':void startSensors();break;case 'motion':if(sensorActive)stopSensors();else openHelp();break;case 'calibrate':calibrate();break;case 'orientation':void toggleOrientation();break;case 'fullscreen':void fullscreen();break;case 'exit':void leaveFullscreen();break;case 'hide':root.classList.add('ui-hidden');$('.show-ui').hidden=false;break;case 'show':root.classList.remove('ui-hidden');$('.show-ui').hidden=true;break;}});
root.addEventListener('pointerdown',e=>{if(root.classList.contains('ui-hidden')&&(e.target as HTMLElement).tagName==='CANVAS'){root.classList.remove('ui-hidden');$('.show-ui').hidden=true}});
root.addEventListener('keydown',e=>{if((e.target as HTMLElement).closest('button,input,dialog'))return;if(!loaded)return;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-'].includes(e.key)){e.preventDefault();controls.autoRotate=false;syncAuto();if(sensorActive)stopSensors(false);cameraMove=undefined;const spherical=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));if(e.key==='ArrowLeft')spherical.theta-=.12;if(e.key==='ArrowRight')spherical.theta+=.12;if(e.key==='ArrowUp')spherical.phi=Math.max(.18,spherical.phi-.12);if(e.key==='ArrowDown')spherical.phi=Math.min(Math.PI*.91,spherical.phi+.12);camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(spherical));if(e.key==='+'||e.key==='=')zoom(.85);if(e.key==='-')zoom(1.18);}});
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();say('Se interrumpió la vista 3D. Recarga la página para recuperarla.');});
reduced.addEventListener('change',()=>{if(explicitRotation===undefined){controls.autoRotate=!reduced.matches;syncAuto()}});
let loadPromise:Promise<void>|undefined;export function loadIfNeeded(){if(!loadPromise)loadPromise=load();return loadPromise}
window.addEventListener('pagehide',event=>{if(event.persisted)return;destroyed=true;cancelAnimationFrame(frame);observer.disconnect();visibility.disconnect();stopSensors(false);controls.dispose();interpretation.clear();scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose()}});environmentMap.dispose();renderer.dispose();});
window.addEventListener('pageshow',event=>{if(event.persisted){resize();active=root.getBoundingClientRect().bottom>0&&root.getBoundingClientRect().top<innerHeight;}});
void loadIfNeeded();
// Local production tool: export a transparent render of the exact source mesh.
if(import.meta.env.DEV&&new URLSearchParams(location.search).has('capture')){const save=document.createElement('button');save.textContent='Guardar render';save.style.cssText='position:fixed;z-index:200;bottom:15px;right:15px;background:white;color:black;padding:15px';save.addEventListener('click',()=>{renderer.render(scene,camera);renderer.domElement.toBlob(async blob=>{if(!blob)return;const response=await fetch(`/__humania-render?view=${new URLSearchParams(location.search).get('capture')}`,{method:'POST',body:blob});save.textContent=response.ok?'Render guardado':'Error al guardar'})});document.body.append(save);}

function updateSpeed(start=true){const multiplier=Number(speedInput.value);controls.autoRotateSpeed=1.1*multiplier;$<HTMLOutputElement>('#speed-value').value=`${Number(multiplier.toFixed(1))}×`;speedInput.setAttribute('aria-valuetext',multiplier===0?'En pausa':`${multiplier} veces la velocidad normal`);if(start){stopSensors(false);controls.autoRotate=multiplier>0;explicitRotation=controls.autoRotate;syncAuto();}}
speedInput.addEventListener('input',()=>updateSpeed());updateSpeed(false);
meaningForm.addEventListener('submit',async event=>{event.preventDefault();if(!loaded||!model)return;const text=meaningInput.value.replace(/\s+/g,' ').trim();if(!text){interpretation.clear();$('#meaning-status').textContent='Texto retirado de la obra.';return;}meaningInput.disabled=true;controls.autoRotate=false;$<HTMLButtonElement>('#meaning-send').disabled=true;
try{await Promise.race([document.fonts.load('800 90px Manrope').catch(()=>[]),new Promise<void>(resolve=>setTimeout(resolve,1000))]);interpretation.place(text,model);setView('screen');const response=`Tú, para la IA, no eres más que un usuario. Y para ti, la IA es: ${text}`;$('#meaning-status').textContent=response;say(response);clearTimeout(messageTimer);messageTimer=window.setTimeout(()=>$('.viewer-message').textContent='',12000);meaningForm.classList.add('has-interpretation');}
catch(error){const message=error instanceof Error?error.message:'No pudimos integrar el texto. Vuelve a intentarlo.';$('#meaning-status').textContent=message;say(message);}
finally{meaningInput.disabled=false;$<HTMLButtonElement>('#meaning-send').disabled=false;controls.autoRotate=false;explicitRotation=false;syncAuto();meaningInput.focus();}});
function isLandscape(){return stage.clientWidth>stage.clientHeight;}
function syncOrientation(){const button=$<HTMLButtonElement>('[data-action="orientation"]');const label=isLandscape()?'Cambiar a vista vertical':'Cambiar a vista horizontal';button.setAttribute('aria-label',label);button.title=label;button.setAttribute('aria-pressed',String(isLandscape()));}
async function toggleOrientation(){const desired=isLandscape()?'portrait':'landscape';const api=screen.orientation as ScreenOrientation&{lock?:(orientation:string)=>Promise<void>};let native=false;
try{if(api?.lock){await api.lock(desired);native=true;}}catch{/* The rotated stage is the fallback on Safari and browsers without an orientation lock. */}
if(native){turned=false;}else{turned=(innerWidth>innerHeight)!==(desired==='landscape');}
root.classList.toggle('turned',turned);resize();if(loaded&&!sensorActive)setView('general',true);calibrate();syncOrientation();}
window.addEventListener('resize',()=>{if(root.classList.contains('expanded')){resize();syncOrientation();}});
// Remap pointer deltas when the fallback stage is physically rotated by 90 degrees.
let forwarding=false;
for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])root.addEventListener(type,event=>{if(!turned||forwarding||event.target!==renderer.domElement)return;const source=event as PointerEvent;event.stopImmediatePropagation();event.preventDefault();const mapped=new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:source.pointerId,pointerType:source.pointerType,isPrimary:source.isPrimary,clientX:source.clientY,clientY:-source.clientX,button:source.button,buttons:source.buttons,pressure:source.pressure});forwarding=true;renderer.domElement.dispatchEvent(mapped);forwarding=false;},{capture:true,passive:false});

/** Lease the existing GPU scene; geometry is loaded only once for the entire exhibition. */
export async function enterExperience(destination:HTMLElement,monitor=false){
 await loadIfNeeded();if(!loaded||!model)throw Error('La vista 3D no está disponible.');
 if(experienceOwner===destination)return;
 if(experienceOwner)exitExperience();
 savedView={position:camera.position.clone(),target:controls.target.clone(),auto:controls.autoRotate,view:currentView,aspect:camera.aspect};
 stopSensors(false);cameraMove=undefined;controls.autoRotate=false;controls.enabled=false;
 experienceOwner=destination;renderHost=destination;destination.append(renderer.domElement);observer.observe(destination);resize();
 setView(monitor?'back':'general',true);controls.enabled=false;controls.autoRotate=false;interpretation.setVisible(false);
 desiredPose.identity();desiredProximity=1;
}
export function followFace(pose:THREE.Quaternion,proximity=1){desiredPose.copy(pose);desiredProximity=THREE.MathUtils.clamp(proximity,.75,1.5)}
export function monitorPoint(destination:HTMLElement){
 if(!model)return {x:destination.clientWidth*.65,y:destination.clientHeight*.45};
 model.updateMatrixWorld(true);const point=model.localToWorld(new THREE.Vector3().fromArray(art.monitor)).project(camera);
 const canvas=renderer.domElement.getBoundingClientRect(),stage=destination.getBoundingClientRect();
 return {x:canvas.left-stage.left+(point.x+1)*canvas.width/2,y:canvas.top-stage.top+(1-point.y)*canvas.height/2};
}
export function exitExperience(){
 if(!experienceOwner)return;observer.unobserve(experienceOwner);experienceOwner=undefined;
 renderHost=host;host.append(renderer.domElement);desiredPose.identity();model?.quaternion.identity();model?.position.set(0,0,0);key.intensity=2.2;
 controls.enabled=true;interpretation.setVisible(true);resize();
 if(savedView){camera.position.copy(savedView.position);controls.target.copy(savedView.target);controls.autoRotate=savedView.auto;currentView=savedView.view;if(Math.abs(savedView.aspect-camera.aspect)>.01)setView(currentView,true);savedView=undefined}controls.update();syncAuto();
}
