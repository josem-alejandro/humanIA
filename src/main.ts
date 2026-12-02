import './style.css';
const html=document.documentElement;
const toggle=document.querySelector<HTMLButtonElement>('#theme-toggle')!;
function theme(){const dark=html.dataset.theme==='dark';toggle.setAttribute('aria-pressed',String(dark));toggle.setAttribute('aria-label',dark?'Activar modo claro':'Activar modo oscuro');toggle.querySelector('span')!.textContent=dark?'Modo claro':'Modo oscuro';document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!.content=dark?'#151514':'#faf9f6';}
theme();
toggle.addEventListener('click',()=>{html.dataset.theme=html.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem('humania-theme',html.dataset.theme)}catch{/* Use the selected mode for this visit. */}theme();window.dispatchEvent(new Event('humania-theme'));});
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let viewer:Promise<typeof import('./viewer')>|undefined;
function getViewer(){if(!viewer)viewer=import('./viewer').catch(error=>{document.querySelector('#load-detail')!.textContent='No se pudo iniciar la vista 3D. Recarga la página o prueba otro navegador.';console.error(error);throw error});return viewer}
void getViewer();
document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach(button=>button.addEventListener('click',async()=>{document.querySelector('#inicio')!.scrollIntoView({behavior:reduced.matches?'instant':'smooth'});const module=await getViewer();await module.loadIfNeeded();module.setView(button.dataset.view)}));
const capture=new URLSearchParams(location.search).get('capture');if(capture)document.body.classList.add('capture-mode');
// Three identical runs make a continuous rail; the two decorative copies are hidden from assistive technology.
const rail=document.querySelector<HTMLElement>('#photo-rail')!;
const slides=Array.from(rail.querySelectorAll<HTMLElement>('.photo-slide'));
slides.forEach((slide,index)=>slide.dataset.photoIndex=String(index));
const before=document.createDocumentFragment(),after=document.createDocumentFragment();
for(const slide of slides){for(const fragment of [before,after]){const clone=slide.cloneNode(true) as HTMLElement;clone.dataset.clone='true';clone.setAttribute('aria-hidden','true');clone.querySelector('button')!.tabIndex=-1;fragment.append(clone);}}
rail.prepend(before);rail.append(after);
const allSlides=Array.from(rail.querySelectorAll<HTMLElement>('.photo-slide'));
const previous=document.querySelector<HTMLButtonElement>('#photo-prev')!;
const next=document.querySelector<HTMLButtonElement>('#photo-next')!;
const lightbox=document.querySelector<HTMLDialogElement>('#photo-lightbox')!;
let current=0,loopWidth=0,visible=false,pointerActive=false,hovering=false,focused=false,resumeAt=0,lastFrame=0,fractionalDrift=0;
function pauseGallery(delay=3500){resumeAt=performance.now()+delay;}
function measureGallery(){loopWidth=slides[0].getBoundingClientRect().left-allSlides[0].getBoundingClientRect().left;if(rail.scrollLeft<loopWidth*.3)rail.scrollLeft+=loopWidth;updateGallery();}
function updateGallery(){const x=rail.getBoundingClientRect().left+parseFloat(getComputedStyle(rail).paddingLeft);let distance=Infinity;allSlides.forEach(slide=>{const d=Math.abs(slide.getBoundingClientRect().left-x);if(d<distance){distance=d;current=Number(slide.dataset.photoIndex)}});document.querySelector('#gallery-count')!.textContent=`${current+1} / ${slides.length}`;previous.disabled=false;next.disabled=false;}
function moveGallery(step:number){pauseGallery(5000);const index=(current+step+slides.length)%slides.length;const padding=parseFloat(getComputedStyle(rail).paddingLeft);const x=rail.getBoundingClientRect().left+padding;const candidates=allSlides.filter(slide=>Number(slide.dataset.photoIndex)===index).map(slide=>({slide,delta:slide.getBoundingClientRect().left-x}));const destination=candidates.filter(item=>step>0?item.delta>4:item.delta< -4).sort((a,b)=>Math.abs(a.delta)-Math.abs(b.delta))[0]??candidates[0];rail.scrollTo({left:rail.scrollLeft+destination.delta,behavior:reduced.matches?'instant':'smooth'});}
previous.addEventListener('click',()=>moveGallery(-1));next.addEventListener('click',()=>moveGallery(1));rail.addEventListener('scroll',updateGallery,{passive:true});window.addEventListener('resize',measureGallery);
rail.addEventListener('keydown',event=>{if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();moveGallery(event.key==='ArrowRight'?1:-1)}});
rail.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse')hovering=true;});rail.addEventListener('pointerleave',()=>{hovering=false;pauseGallery(1500)});
rail.addEventListener('wheel',()=>pauseGallery(5000),{passive:true});rail.addEventListener('focusin',event=>{focused=(event.target as Element).matches(':focus-visible')});rail.addEventListener('focusout',event=>{focused=rail.contains(event.relatedTarget as Node|null)});
let dragStart=0,dragScroll=0,dragging=false,moved=false;
rail.addEventListener('pointerdown',event=>{pointerActive=true;focused=false;pauseGallery();if((event.target as Element).closest('[data-clone]'))event.preventDefault();if(event.pointerType!=='mouse'||event.button!==0)return;dragging=true;moved=false;dragStart=event.clientX;dragScroll=rail.scrollLeft;rail.classList.add('dragging')});
rail.addEventListener('pointermove',event=>{if(!dragging)return;const delta=event.clientX-dragStart;if(Math.abs(delta)>5&&!moved){moved=true;rail.setPointerCapture(event.pointerId)}rail.scrollLeft=dragScroll-delta;});
function endDrag(){pointerActive=false;dragging=false;pauseGallery();rail.classList.remove('dragging')}
window.addEventListener('pointerup',endDrag);rail.addEventListener('pointercancel',endDrag);
rail.addEventListener('click',event=>{if(moved){event.preventDefault();event.stopPropagation();moved=false;}},true);
const galleryVisibility=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;},{rootMargin:'100px'});galleryVisibility.observe(rail);
function drift(now:number){const delta=lastFrame?Math.min((now-lastFrame)/1000,.05):0;lastFrame=now;const running=visible&&!document.hidden&&!pointerActive&&!hovering&&!focused&&!lightbox.open&&now>resumeAt;rail.classList.toggle('is-moving',running);if(running&&loopWidth){if(rail.scrollLeft<loopWidth*.5)rail.scrollLeft+=loopWidth;if(rail.scrollLeft>loopWidth*1.5)rail.scrollLeft-=loopWidth;fractionalDrift+=delta*(reduced.matches?6:24);const pixels=Math.floor(fractionalDrift);if(pixels){rail.scrollLeft+=pixels;fractionalDrift-=pixels;}}requestAnimationFrame(drift)}
measureGallery();requestAnimationFrame(drift);
const largeImage=document.querySelector<HTMLImageElement>('#lightbox-image')!;
let selected=0,lastFocus:HTMLElement|null=null;
function showPhoto(index:number){selected=(index+slides.length)%slides.length;const image=slides[selected].querySelector('img')!;largeImage.src=image.src;largeImage.alt=image.alt;document.querySelector('#lightbox-caption')!.textContent=image.alt;document.querySelector('#lightbox-count')!.textContent=`${selected+1} / ${slides.length}`;document.querySelector<HTMLButtonElement>('#lightbox-prev')!.disabled=false;document.querySelector<HTMLButtonElement>('#lightbox-next')!.disabled=false;}
function closePhoto(){lightbox.close();document.body.classList.remove('photo-open');lastFocus?.focus();pauseGallery();}
rail.querySelectorAll<HTMLButtonElement>('[data-photo]').forEach(button=>button.addEventListener('click',()=>{lastFocus=slides[Number(button.dataset.photo)].querySelector('button');showPhoto(Number(button.dataset.photo));lightbox.showModal();document.body.classList.add('photo-open')}));
document.querySelector('#lightbox-close')!.addEventListener('click',closePhoto);
document.querySelector('#lightbox-prev')!.addEventListener('click',()=>showPhoto(selected-1));document.querySelector('#lightbox-next')!.addEventListener('click',()=>showPhoto(selected+1));lightbox.addEventListener('cancel',event=>{event.preventDefault();closePhoto()});lightbox.addEventListener('keydown',event=>{if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();showPhoto(selected+(event.key==='ArrowRight'?1:-1))}});
// Camera dependencies remain lazy; these lightweight controllers share the existing 3D scene.
void Promise.all([import('./observation'),import('./finale')]).then(([observation,finale])=>{observation.initObservation();finale.initFinale()}).catch(()=>{document.querySelectorAll<HTMLElement>('[data-observation-status],.finale-status').forEach(el=>el.textContent='La experiencia interactiva no está disponible. Puedes continuar leyendo la obra.');});
