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
// Native horizontal scrolling works with touch, trackpads, keyboard and the controls.
const rail=document.querySelector<HTMLElement>('#photo-rail')!;
const slides=Array.from(rail.querySelectorAll<HTMLElement>('.photo-slide'));
const previous=document.querySelector<HTMLButtonElement>('#photo-prev')!;
const next=document.querySelector<HTMLButtonElement>('#photo-next')!;
let current=0;
function updateGallery(){const x=rail.getBoundingClientRect().left+parseFloat(getComputedStyle(rail).paddingLeft);let distance=Infinity;slides.forEach((slide,i)=>{const d=Math.abs(slide.getBoundingClientRect().left-x);if(d<distance){distance=d;current=i}});document.querySelector('#gallery-count')!.textContent=`${current+1} / ${slides.length}`;previous.disabled=rail.scrollLeft<4;next.disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-4;}
function moveGallery(step:number){const index=Math.max(0,Math.min(slides.length-1,current+step));const target=slides[index].getBoundingClientRect().left-rail.getBoundingClientRect().left+rail.scrollLeft-parseFloat(getComputedStyle(rail).paddingLeft);rail.scrollTo({left:target,behavior:reduced.matches?'instant':'smooth'});}
previous.addEventListener('click',()=>moveGallery(-1));next.addEventListener('click',()=>moveGallery(1));rail.addEventListener('scroll',updateGallery,{passive:true});window.addEventListener('resize',updateGallery);rail.addEventListener('keydown',event=>{if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();moveGallery(event.key==='ArrowRight'?1:-1)}});updateGallery();
let dragStart=0,dragScroll=0,dragging=false,moved=false;
rail.addEventListener('pointerdown',event=>{if(event.pointerType!=='mouse'||event.button!==0)return;dragging=true;moved=false;dragStart=event.clientX;dragScroll=rail.scrollLeft;rail.classList.add('dragging')});
rail.addEventListener('pointermove',event=>{if(!dragging)return;const delta=event.clientX-dragStart;if(Math.abs(delta)>5&&!moved){moved=true;rail.setPointerCapture(event.pointerId)}rail.scrollLeft=dragScroll-delta;});
function endDrag(){dragging=false;rail.classList.remove('dragging')}
rail.addEventListener('pointerup',endDrag);rail.addEventListener('pointercancel',endDrag);
rail.addEventListener('click',event=>{if(moved){event.preventDefault();event.stopPropagation();moved=false;}},true);
const lightbox=document.querySelector<HTMLDialogElement>('#photo-lightbox')!;
const largeImage=document.querySelector<HTMLImageElement>('#lightbox-image')!;
let selected=0,lastFocus:HTMLElement|null=null;
function showPhoto(index:number){selected=Math.max(0,Math.min(slides.length-1,index));const image=slides[selected].querySelector('img')!;largeImage.src=image.src;largeImage.alt=image.alt;document.querySelector('#lightbox-caption')!.textContent=image.alt;document.querySelector('#lightbox-count')!.textContent=`${selected+1} / ${slides.length}`;document.querySelector<HTMLButtonElement>('#lightbox-prev')!.disabled=selected===0;document.querySelector<HTMLButtonElement>('#lightbox-next')!.disabled=selected===slides.length-1;}
function closePhoto(){lightbox.close();document.body.classList.remove('photo-open');lastFocus?.focus()}
rail.querySelectorAll<HTMLButtonElement>('[data-photo]').forEach(button=>button.addEventListener('click',()=>{lastFocus=button;showPhoto(Number(button.dataset.photo));lightbox.showModal();document.body.classList.add('photo-open')}));
document.querySelector('#lightbox-close')!.addEventListener('click',closePhoto);
document.querySelector('#lightbox-prev')!.addEventListener('click',()=>showPhoto(selected-1));document.querySelector('#lightbox-next')!.addEventListener('click',()=>showPhoto(selected+1));lightbox.addEventListener('cancel',event=>{event.preventDefault();closePhoto()});lightbox.addEventListener('keydown',event=>{if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();showPhoto(selected+(event.key==='ArrowRight'?1:-1))}});
