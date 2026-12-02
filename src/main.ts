import './style.css';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const manifesto=document.querySelector<HTMLElement>('.manifesto-text')!;
// Preserve existing emphasis and line breaks; each word can be read as it enters the viewport.
for(const node of Array.from(manifesto.childNodes)){if(node.nodeType!==Node.TEXT_NODE)continue;const fragment=document.createDocumentFragment();for(const part of node.textContent!.split(/(\s+)/)){if(!part.trim())fragment.append(part);else{const span=document.createElement('span');span.textContent=part;fragment.append(span)}}node.replaceWith(fragment)}
const words=manifesto.querySelectorAll('span');
const story=document.querySelector<HTMLElement>('.transformation')!;
const stages=[['Presencia','Antes de la herramienta, el impulso de comprender.'],['Interacción','Una extensión de nuestra capacidad. Una nueva dependencia.'],['Transferencia','Delegamos tareas. ¿Delegamos también una parte de nosotros?'],['Transformación','La frontera entre quien pregunta y quien responde se desplaza.'],['Permanencia','La inteligencia permanece. La pregunta por lo humano, también.']];
let ticking=false,lastStage=-1;
function scroll(){ticking=false;const y=innerHeight;words.forEach(word=>word.classList.toggle('read',word.getBoundingClientRect().top<y*.78));const r=story.getBoundingClientRect();const progress=Math.max(0,Math.min(1,-r.top/(r.height-y)));story.style.setProperty('--presence',String(1-progress*.95));story.style.setProperty('--absence',`${reduced.matches?0:progress*10}px`);story.style.setProperty('--drift',`${reduced.matches?0:-progress*40}px`);story.style.setProperty('--transfer',`${progress*100}%`);const stage=Math.min(4,Math.floor(progress*5));if(stage!==lastStage){document.querySelector('#stage-index')!.textContent=`0${stage+1} / 05`;document.querySelector('#stage-title')!.textContent=stages[stage][0];document.querySelector('#stage-copy')!.textContent=stages[stage][1];lastStage=stage}}
window.addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(scroll)}},{passive:true});scroll();
let viewer:Promise<typeof import('./viewer')>|undefined;
function getViewer(){if(!viewer)viewer=import('./viewer').catch(error=>{document.querySelector('#load-detail')!.textContent='No se pudo iniciar la vista 3D. Recarga la página o prueba otro navegador.';console.error(error);throw error});return viewer}
const visibility=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){void getViewer();visibility.disconnect()}},{rootMargin:'450px'});visibility.observe(document.querySelector('#viewer')!);
document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach(button=>button.addEventListener('click',async()=>{document.querySelector('#obra')!.scrollIntoView({behavior:reduced.matches?'instant':'smooth'});const module=await getViewer();await module.loadIfNeeded();module.setView(button.dataset.view)}));
document.querySelector('#enter-immersive')!.addEventListener('click',async()=>{const button=document.querySelector<HTMLButtonElement>('#enter-immersive')!;button.disabled=true;try{const module=await getViewer();await module.fullscreen(true)}finally{button.disabled=false}});
const capture=new URLSearchParams(location.search).get('capture');if(capture){document.body.classList.add('capture-mode');void getViewer()}
